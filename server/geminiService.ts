import { GoogleGenAI } from '@google/genai';
import { config } from './config.ts';

let sharedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || config.geminiApiKey;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!sharedClient) {
    sharedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return sharedClient;
}

export function isGeminiConfigured(): boolean {
  return getGeminiClient() !== null;
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  const ai = getGeminiClient();
  if (!ai) return null;
  try {
    const trimmed = text.slice(0, 6000);
    const result = await ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: [trimmed],
    });
    const values = result.embeddings?.[0]?.values;
    if (Array.isArray(values) && values.length > 0) {
      return values;
    }
    return null;
  } catch (err) {
    console.warn(
      '[Embedding] gemini-embedding-2 unavailable, falling back to lexical retrieval:',
      err instanceof Error ? err.message : String(err)
    );
    return null;
  }
}

export async function extractDocumentTextWithGemini(params: {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
}): Promise<{ text: string; status: 'indexed' | 'metadata_only'; note: string }> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      text: `Document title: ${params.originalName}. Type: ${params.mimeType}.`,
      status: 'metadata_only',
      note: 'Gemini API key is not configured for OCR/PDF text extraction; metadata stored for reference.',
    };
  }

  try {
    const isPdf = params.mimeType === 'application/pdf';
    const base64Data = params.buffer.toString('base64');
    const prompt = isPdf
      ? 'Extract all agronomically useful text from this agricultural PDF document (soil test values such as N, P, K, pH, EC, organic carbon, crop recommendations, fertilizer notes, irrigation schedules, pesticide guidance, or scheme notices). DO NOT include personal phone numbers, Aadhaar numbers, bank account numbers, or full residential addresses. Output clear plain text.'
      : 'Analyze this agricultural image (it may be a soil test report, fertilizer label, crop leaf disease photo, pest photo, or farm notice). Extract all readable technical agricultural details or describe visible plant symptoms carefully (leaf color, lesions, spots, wilting, pest signs, nutritional deficiency indicators). DO NOT include personal identifiers, phone numbers, Aadhaar numbers, or bank details. Output clear plain text.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: [
        isPdf
          ? {
              type: 'document',
              mime_type: 'application/pdf',
              data: base64Data,
            }
          : {
              type: 'image',
              mime_type: params.mimeType,
              data: base64Data,
            },
        {
          type: 'text',
          text: prompt,
        },
      ],
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
    });

    const text = (interaction.output_text || '').trim();
    if (!text) {
      return {
        text: `Uploaded document: ${params.originalName}.`,
        status: 'metadata_only',
        note: 'No readable agricultural text was extracted from this file.',
      };
    }

    return {
      text: text.slice(0, 12000),
      status: 'indexed',
      note: 'Agricultural content extracted and indexed into your private document collection (personal identifiers omitted).',
    };
  } catch (err) {
    console.warn(
      '[Document Extract] Failed to extract content with Gemini:',
      err instanceof Error ? err.message : String(err)
    );
    return {
      text: `Uploaded document: ${params.originalName}.`,
      status: 'metadata_only',
      note: 'File saved securely, but automatic text extraction could not complete right now.',
    };
  }
}

export async function generateAgriChatReply(params: {
  question: string;
  language: 'en' | 'kn';
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  contextChunks: Array<{
    title: string;
    collection: 'agri_knowledge_multilingual' | 'farmer_uploaded_documents';
    text: string;
  }>;
  farmerDistrict: string;
  farmerState: string;
  hasSelectedDocument: boolean;
}): Promise<string> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error(
      'GEMINI_API_KEY is not configured on the server. Please add your Gemini API key in Settings > Secrets to enable the AI Farming Chatbot.'
    );
  }

  const languageDirective =
    params.language === 'kn'
      ? 'Respond clearly in natural, easy-to-understand Kannada (ಕನ್ನಡ). Keep scientific terms or chemical names in brackets in English when helpful for farmers.'
      : 'Respond clearly in practical, easy-to-understand English suitable for farmers. Use short headings or bullet points where helpful.';

  const contextBlock =
    params.contextChunks.length > 0
      ? params.contextChunks
          .map(
            (chunk, i) =>
              `[Source ${i + 1} | Collection: ${chunk.collection} | Title: ${chunk.title}]\n${chunk.text}`
          )
          .join('\n\n')
      : 'No matching retrieved documents were found.';

  const systemInstruction = `You are KrishiMitra, a specialized AI agricultural advisor for farmers in ${params.farmerDistrict}, ${params.farmerState}, India.

STRICT SCOPE RULES:
1. Answer ONLY farming and agriculture-related questions (crops, soil health, NPK/fertilizers, irrigation, pests, plant diseases, weather-linked practices, post-harvest handling, organic farming, farm schemes, and agricultural markets).
2. If the user asks an unrelated non-agricultural question (like coding, entertainment, movies, general trivia), politely decline and guide them back to farming topics.
3. Ground your response in the retrieved context provided below. When referencing information from a farmer's selected document, clearly mention that it comes from their uploaded document.
4. Do not invent pesticide dosages if uncertain—recommend checking the product label or consulting the local Raitha Samparka Kendra (RSK) / Krishi Vigyan Kendra (KVK) for high-risk chemical applications.
5. Do not ask for or repeat sensitive personal information (phone, Aadhaar, bank numbers).
6. ${languageDirective}
${params.hasSelectedDocument ? '7. The farmer has specifically selected one of their private uploaded documents. Prioritize answering from that document whenever relevant.' : ''}`;

  const historyInput = params.history.slice(-8).map((msg) =>
    msg.role === 'user'
      ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: msg.content }] }
      : { type: 'model_output' as const, content: [{ type: 'text' as const, text: msg.content }] }
  );

  const currentPrompt = `Retrieved Agricultural Context:
${contextBlock}

Farmer's Question:
${params.question}`;

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction: systemInstruction,
    input: [
      ...historyInput,
      {
        type: 'user_input',
        content: [{ type: 'text', text: currentPrompt }],
      },
    ],
    store: false,
    generation_config: {
      thinking_level: 'low',
    },
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('The AI service returned an empty response. Please rephrase your question.');
  }
  return text;
}

export async function enhanceCropExplanation(params: {
  cropName: string;
  inputs: Record<string, string | number>;
  language: 'en' | 'kn';
  baselineSummary: string;
}): Promise<string> {
  const ai = getGeminiClient();
  if (!ai) {
    return params.baselineSummary;
  }

  try {
    const langText =
      params.language === 'kn'
        ? 'Write the response in clear, practical Kannada (ಕನ್ನಡ).'
        : 'Write the response in clear, practical English.';

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `You are an agricultural extension specialist. Provide concise, grounded guidance based strictly on the provided agronomic inputs and crop match. Do not invent ML accuracy claims. ${langText}`,
      input: `Crop: ${params.cropName}\nSoil & Weather Inputs: ${JSON.stringify(params.inputs)}\nBaseline Agronomic Assessment: ${params.baselineSummary}\n\nProvide 3 concise practical field tips for sowing, water management, and soil nutrient care.`,
      store: false,
      generation_config: { thinking_level: 'minimal' },
    });

    return interaction.output_text?.trim() || params.baselineSummary;
  } catch {
    return params.baselineSummary;
  }
}
