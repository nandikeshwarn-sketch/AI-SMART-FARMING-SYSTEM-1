import crypto from 'crypto';
import { db, type VectorRecord } from './db.ts';
import { generateEmbedding } from './geminiService.ts';
import { PUBLIC_AGRI_KNOWLEDGE } from './knowledgeBase.ts';

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

function tokenize(text: string): Set<string> {
  const cleaned = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
  return new Set(cleaned);
}

function lexicalOverlapScore(query: string, docText: string, docTitle: string): number {
  const qTokens = tokenize(query);
  if (qTokens.size === 0) return 0;
  const dTokens = tokenize(`${docTitle} ${docText}`);
  const titleTokens = tokenize(docTitle);
  let hits = 0;
  for (const token of qTokens) {
    if (dTokens.has(token)) {
      hits += titleTokens.has(token) ? 1.5 : 1.0;
    }
  }
  return Math.min(1, hits / Math.max(1, qTokens.size));
}

export function chunkText(text: string, chunkSize = 700, overlap = 120): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  if (normalized.length <= chunkSize) return [normalized];

  const chunks: string[] = [];
  let start = 0;
  while (start < normalized.length) {
    const end = Math.min(normalized.length, start + chunkSize);
    chunks.push(normalized.slice(start, end));
    if (end === normalized.length) break;
    start = Math.max(start + 1, end - overlap);
  }
  return chunks;
}

class RagService {
  private seeded = false;

  async ensurePublicKnowledgeSeeded(): Promise<void> {
    if (this.seeded) return;
    const existing = await db.findMany('vectors', {
      collection: 'agri_knowledge_multilingual',
    });
    const existingDocIds = new Set(existing.map((v) => v.documentId));

    const missing = PUBLIC_AGRI_KNOWLEDGE.filter((doc) => !existingDocIds.has(doc.id));
    if (missing.length > 0) {
      const toInsert: VectorRecord[] = [];
      for (const doc of missing) {
        const chunks = chunkText(doc.text, 850, 120);
        for (const chunk of chunks) {
          const embedding = await generateEmbedding(`${doc.title}\n${chunk}`);
          toInsert.push({
            id: crypto.randomUUID(),
            collection: 'agri_knowledge_multilingual',
            userId: null, // Public collection strictly has userId = null
            documentId: doc.id,
            title: doc.title,
            category: doc.category,
            language: doc.language,
            text: chunk,
            embedding,
            createdAt: new Date().toISOString(),
          });
        }
      }
      await db.insertMany('vectors', toInsert);
    }
    this.seeded = true;
  }

  async indexFarmerDocument(params: {
    userId: string;
    documentId: string;
    title: string;
    category: string;
    text: string;
  }): Promise<number> {
    // Delete any stale vectors for this document scoped to the owner
    await db.deleteMany('vectors', {
      collection: 'farmer_uploaded_documents',
      userId: params.userId,
      documentId: params.documentId,
    });

    const chunks = chunkText(params.text, 700, 100);
    if (chunks.length === 0) return 0;

    const records: VectorRecord[] = [];
    for (const chunk of chunks) {
      const embedding = await generateEmbedding(`${params.title}\n${chunk}`);
      records.push({
        id: crypto.randomUUID(),
        collection: 'farmer_uploaded_documents',
        userId: params.userId, // Strict tenant isolation
        documentId: params.documentId,
        title: params.title,
        category: params.category,
        language: 'auto',
        text: chunk,
        embedding,
        createdAt: new Date().toISOString(),
      });
    }

    await db.insertMany('vectors', records);
    return records.length;
  }

  async deleteFarmerDocumentVectors(userId: string, documentId: string): Promise<number> {
    return db.deleteMany('vectors', {
      collection: 'farmer_uploaded_documents',
      userId,
      documentId,
    });
  }

  async retrieveContext(params: {
    query: string;
    userId: string;
    selectedDocumentId?: string | null;
    topK?: number;
  }): Promise<{
    chunks: Array<{
      title: string;
      collection: 'agri_knowledge_multilingual' | 'farmer_uploaded_documents';
      text: string;
      snippet: string;
      score: number;
    }>;
    method: 'embedding_hybrid' | 'lexical';
  }> {
    await this.ensurePublicKnowledgeSeeded();
    const topK = params.topK ?? 4;
    const queryEmbedding = await generateEmbedding(params.query);
    let usedEmbedding = false;

    const scoreRecords = (records: VectorRecord[]) =>
      records
        .map((rec) => {
          const lexScore = lexicalOverlapScore(params.query, rec.text, rec.title);
          let vecScore = 0;
          if (queryEmbedding && rec.embedding && rec.embedding.length === queryEmbedding.length) {
            vecScore = Math.max(0, cosineSimilarity(queryEmbedding, rec.embedding));
            usedEmbedding = true;
          }
          const combined =
            queryEmbedding && rec.embedding && rec.embedding.length === queryEmbedding.length
              ? vecScore * 0.72 + lexScore * 0.28
              : lexScore;
          return {
            title: rec.title,
            collection: rec.collection,
            text: rec.text,
            snippet: rec.text.slice(0, 220) + (rec.text.length > 220 ? '…' : ''),
            score: Number(combined.toFixed(3)),
          };
        })
        .sort((a, b) => b.score - a.score);

    const results: Array<{
      title: string;
      collection: 'agri_knowledge_multilingual' | 'farmer_uploaded_documents';
      text: string;
      snippet: string;
      score: number;
    }> = [];

    // 1. If a private document is selected, retrieve STRICTLY from that farmer's document collection first
    if (params.selectedDocumentId) {
      const privateVecs = await db.findMany('vectors', {
        collection: 'farmer_uploaded_documents',
        userId: params.userId,
        documentId: params.selectedDocumentId,
      });
      const scoredPrivate = scoreRecords(privateVecs).slice(0, 3);
      results.push(...scoredPrivate);
    }

    // 2. Always keep public knowledge strictly separate (collection = agri_knowledge_multilingual, userId = null)
    const publicVecs = await db.findMany('vectors', {
      collection: 'agri_knowledge_multilingual',
      userId: null,
    });
    const scoredPublic = scoreRecords(publicVecs)
      .filter((r) => r.score >= 0.08)
      .slice(0, params.selectedDocumentId ? 2 : topK);

    results.push(...scoredPublic);

    // If strict query yielded no public matches and no selected doc, include top 2 general docs so context stays agricultural
    if (results.length === 0 && publicVecs.length > 0) {
      results.push(
        ...scoreRecords(publicVecs)
          .slice(0, 2)
      );
    }

    return {
      chunks: results.slice(0, topK + 1),
      method: usedEmbedding ? 'embedding_hybrid' : 'lexical',
    };
  }

  async getStats(userId: string) {
    await this.ensurePublicKnowledgeSeeded();
    const publicVecs = await db.findMany('vectors', {
      collection: 'agri_knowledge_multilingual',
      userId: null,
    });
    const userVecs = await db.findMany('vectors', {
      collection: 'farmer_uploaded_documents',
      userId,
    });
    return {
      publicKnowledgeChunks: publicVecs.length,
      privateDocumentChunks: userVecs.length,
      collections: ['agri_knowledge_multilingual', 'farmer_uploaded_documents'],
    };
  }
}

export const ragService = new RagService();
