import fs from 'fs';
import path from 'path';
import { MongoClient, type Db } from 'mongodb';
import { config } from './config.ts';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  district: string;
  state: string;
  preferredLanguage: 'en' | 'kn';
  farmSizeAcres?: number;
  createdAt: string;
  updatedAt: string;
}

export interface RefreshTokenRecord {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
}

export interface ChatMessageRecord {
  id: string;
  sessionId: string;
  userId: string;
  role: 'user' | 'assistant';
  content: string;
  language: 'en' | 'kn';
  sources?: Array<{
    title: string;
    collection: 'agri_knowledge_multilingual' | 'farmer_uploaded_documents';
    snippet: string;
    score: number;
  }>;
  documentId?: string | null;
  createdAt: string;
}

export interface ChatSessionRecord {
  id: string;
  userId: string;
  title: string;
  language: 'en' | 'kn';
  documentId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FarmerDocumentRecord {
  id: string;
  userId: string;
  originalName: string;
  storedFilename: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  sha256: string;
  category: 'soil_report' | 'crop_photo' | 'fertilizer_label' | 'subsidy_doc' | 'other';
  extractedText: string;
  extractionStatus: 'indexed' | 'metadata_only';
  extractionNote: string;
  chunkCount: number;
  createdAt: string;
}

export interface VectorRecord {
  id: string;
  collection: 'agri_knowledge_multilingual' | 'farmer_uploaded_documents';
  userId: string | null; // strictly null for public knowledge, farmer id for private documents
  documentId: string;
  title: string;
  category: string;
  language: string;
  text: string;
  embedding: number[] | null;
  createdAt: string;
}

export interface CommunityPostRecord {
  id: string;
  userId: string;
  authorName: string;
  authorDistrict: string;
  category:
    | 'Crop Diseases'
    | 'Irrigation'
    | 'Fertilizers'
    | 'Organic Farming'
    | 'Market Prices'
    | 'General Discussion';
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommunityCommentRecord {
  id: string;
  postId: string;
  userId: string;
  authorName: string;
  authorDistrict: string;
  content: string;
  createdAt: string;
}

export interface CropHistoryRecord {
  id: string;
  userId: string;
  inputs: {
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    ph: number;
    rainfall: number;
    temperature: number;
    soilType: string;
  };
  topCrop: string;
  suitabilityScore: number;
  createdAt: string;
}

export interface StoreSchema {
  users: UserRecord[];
  refreshTokens: RefreshTokenRecord[];
  chatSessions: ChatSessionRecord[];
  chatMessages: ChatMessageRecord[];
  documents: FarmerDocumentRecord[];
  vectors: VectorRecord[];
  communityPosts: CommunityPostRecord[];
  communityComments: CommunityCommentRecord[];
  cropHistory: CropHistoryRecord[];
}

const emptyStore = (): StoreSchema => ({
  users: [],
  refreshTokens: [],
  chatSessions: [],
  chatMessages: [],
  documents: [],
  vectors: [],
  communityPosts: [],
  communityComments: [],
  cropHistory: [],
});

class DatabaseService {
  private mongoClient: MongoClient | null = null;
  private mongoDb: Db | null = null;
  private mode: 'mongodb' | 'local_json' = 'local_json';
  private connectionNote: string | null = null;
  private storePath = path.join(config.dataDir, 'smartfarm_store.json');
  private cache: StoreSchema = emptyStore();
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;

    if (!fs.existsSync(config.dataDir)) {
      fs.mkdirSync(config.dataDir, { recursive: true });
    }
    if (!fs.existsSync(config.uploadsDir)) {
      fs.mkdirSync(config.uploadsDir, { recursive: true });
    }

    const uri = config.mongoUri;
    const hasValidScheme = uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://');

    if (uri && hasValidScheme) {
      let candidateClient: MongoClient | null = null;
      try {
        const isSrv = uri.startsWith('mongodb+srv://');
        candidateClient = new MongoClient(uri, {
          serverSelectionTimeoutMS: 5000,
          connectTimeoutMS: 5000,
          family: 4,
          ...(isSrv ? { tls: true } : {}),
        });
        await candidateClient.connect();
        const candidateDb = candidateClient.db();
        await candidateDb.command({ ping: 1 });

        this.mongoClient = candidateClient;
        this.mongoDb = candidateDb;
        this.mode = 'mongodb';
        this.connectionNote = null;

        // Ensure unique indexes on users email/phone
        await this.mongoDb.collection('users').createIndex({ email: 1 }, { unique: true });
        await this.mongoDb.collection('users').createIndex({ phone: 1 }, { unique: true });
        await this.mongoDb.collection('documents').createIndex({ userId: 1 });
        await this.mongoDb.collection('vectors').createIndex({ collection: 1, userId: 1 });
        console.log('[DB] Connected to MongoDB Atlas');
        this.initialized = true;
        return;
      } catch (err) {
        if (candidateClient) {
          await candidateClient.close().catch(() => {});
        }
        this.mongoClient = null;
        this.mongoDb = null;

        const rawMsg = err instanceof Error ? err.message : String(err);
        const isTlsAlert80 =
          rawMsg.includes('SSL alert number 80') ||
          rawMsg.includes('tlsv1 alert internal error') ||
          rawMsg.includes('0A000438');

        this.connectionNote = isTlsAlert80
          ? 'MongoDB Atlas rejected the TLS handshake (SSL alert 80). Verify the cluster is active and add 0.0.0.0/0 (or this server IP) under Atlas Security > Network Access.'
          : 'MongoDB Atlas is unreachable with the configured MONGO_URI. Using persistent local JSON store.';

        console.info(`[DB] ${this.connectionNote}`);
      }
    } else if (uri && !hasValidScheme) {
      this.connectionNote =
        'MONGO_URI must start with mongodb:// or mongodb+srv://. Using persistent local JSON store.';
      console.info(`[DB] ${this.connectionNote}`);
    }

    this.mode = 'local_json';
    if (fs.existsSync(this.storePath)) {
      try {
        const raw = fs.readFileSync(this.storePath, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<StoreSchema>;
        this.cache = { ...emptyStore(), ...parsed };
      } catch {
        this.cache = emptyStore();
        this.persistLocal();
      }
    } else {
      this.cache = emptyStore();
      this.persistLocal();
    }
    console.log('[DB] Using persistent local JSON store at data/smartfarm_store.json');
    this.initialized = true;
  }

  getMode(): 'mongodb' | 'local_json' {
    return this.mode;
  }

  getConnectionNote(): string | null {
    return this.connectionNote;
  }

  private persistLocal(): void {
    const tmpPath = `${this.storePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.cache, null, 2), 'utf-8');
    fs.renameSync(tmpPath, this.storePath);
  }

  async findAll<K extends keyof StoreSchema>(collection: K): Promise<StoreSchema[K]> {
    await this.init();
    if (this.mode === 'mongodb' && this.mongoDb) {
      const docs = await this.mongoDb
        .collection(collection)
        .find({}, { projection: { _id: 0 } })
        .toArray();
      return docs as unknown as StoreSchema[K];
    }
    return [...this.cache[collection]] as StoreSchema[K];
  }

  private matchesPredicate(item: unknown, predicate: Record<string, unknown>): boolean {
    const rec = item as Record<string, unknown>;
    return Object.keys(predicate).every((k) => rec[k] === predicate[k]);
  }

  async findMany<K extends keyof StoreSchema>(
    collection: K,
    predicate: Partial<StoreSchema[K][number]>
  ): Promise<StoreSchema[K]> {
    await this.init();
    const pred = predicate as Record<string, unknown>;
    if (this.mode === 'mongodb' && this.mongoDb) {
      const docs = await this.mongoDb
        .collection(collection)
        .find(pred, { projection: { _id: 0 } })
        .toArray();
      return docs as unknown as StoreSchema[K];
    }
    return this.cache[collection].filter((item) =>
      this.matchesPredicate(item, pred)
    ) as StoreSchema[K];
  }

  async findOne<K extends keyof StoreSchema>(
    collection: K,
    predicate: Partial<StoreSchema[K][number]>
  ): Promise<StoreSchema[K][number] | null> {
    await this.init();
    const pred = predicate as Record<string, unknown>;
    if (this.mode === 'mongodb' && this.mongoDb) {
      const doc = await this.mongoDb
        .collection(collection)
        .findOne(pred, { projection: { _id: 0 } });
      return (doc as unknown as StoreSchema[K][number]) || null;
    }
    const found = this.cache[collection].find((item) => this.matchesPredicate(item, pred));
    return found ? ({ ...found } as StoreSchema[K][number]) : null;
  }

  async insertOne<K extends keyof StoreSchema>(
    collection: K,
    doc: StoreSchema[K][number]
  ): Promise<StoreSchema[K][number]> {
    await this.init();
    if (this.mode === 'mongodb' && this.mongoDb) {
      await this.mongoDb
        .collection(collection)
        .insertOne({ ...(doc as unknown as Record<string, unknown>) });
      return doc;
    }
    (this.cache[collection] as Array<StoreSchema[K][number]>).push({ ...doc });
    this.persistLocal();
    return doc;
  }

  async insertMany<K extends keyof StoreSchema>(
    collection: K,
    docs: Array<StoreSchema[K][number]>
  ): Promise<void> {
    if (docs.length === 0) return;
    await this.init();
    if (this.mode === 'mongodb' && this.mongoDb) {
      await this.mongoDb
        .collection(collection)
        .insertMany(docs.map((d) => ({ ...(d as unknown as Record<string, unknown>) })));
      return;
    }
    (this.cache[collection] as Array<StoreSchema[K][number]>).push(
      ...docs.map((d) => ({ ...d }))
    );
    this.persistLocal();
  }

  async updateOne<K extends keyof StoreSchema>(
    collection: K,
    predicate: Partial<StoreSchema[K][number]>,
    updates: Partial<StoreSchema[K][number]>
  ): Promise<boolean> {
    await this.init();
    const pred = predicate as Record<string, unknown>;
    if (this.mode === 'mongodb' && this.mongoDb) {
      const res = await this.mongoDb
        .collection(collection)
        .updateOne(pred, {
          $set: updates as unknown as Record<string, unknown>,
        });
      return res.matchedCount > 0;
    }
    const idx = this.cache[collection].findIndex((item) => this.matchesPredicate(item, pred));
    if (idx === -1) return false;
    this.cache[collection][idx] = { ...this.cache[collection][idx], ...updates };
    this.persistLocal();
    return true;
  }

  async deleteMany<K extends keyof StoreSchema>(
    collection: K,
    predicate: Partial<StoreSchema[K][number]>
  ): Promise<number> {
    await this.init();
    const pred = predicate as Record<string, unknown>;
    if (this.mode === 'mongodb' && this.mongoDb) {
      const res = await this.mongoDb.collection(collection).deleteMany(pred);
      return res.deletedCount || 0;
    }
    const before = this.cache[collection].length;
    this.cache[collection] = this.cache[collection].filter(
      (item) => !this.matchesPredicate(item, pred)
    ) as StoreSchema[K];
    const deleted = before - this.cache[collection].length;
    if (deleted > 0) this.persistLocal();
    return deleted;
  }
}

export const db = new DatabaseService();
