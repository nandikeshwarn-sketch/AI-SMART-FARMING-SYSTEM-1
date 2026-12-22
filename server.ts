import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { z } from 'zod';
import {
  authenticateToken,
  clearRefreshCookie,
  hashToken,
  parseCookies,
  sanitizeUser,
  setRefreshCookie,
  signAccessToken,
  signRefreshToken,
  verifyCookieOrigin,
  type AuthRequest,
  type RefreshTokenPayload,
} from './server/authMiddleware.ts';
import { config } from './server/config.ts';
import { recommendCrops, type SoilType } from './server/cropService.ts';
import { db } from './server/db.ts';
import {
  enhanceCropExplanation,
  extractDocumentTextWithGemini,
  generateAgriChatReply,
  isGeminiConfigured,
} from './server/geminiService.ts';
import {
  COMMON_COMMODITIES,
  fetchAgmarknetPrices,
  INDIAN_STATES,
  KARNATAKA_DISTRICTS,
} from './server/mandiData.ts';
import { ragService } from './server/ragService.ts';
import { GOVERNMENT_SCHEMES } from './server/schemesData.ts';
import { fetchLiveWeather } from './server/weatherService.ts';

const COMMUNITY_CATEGORIES = [
  'Crop Diseases',
  'Irrigation',
  'Fertilizers',
  'Organic Farming',
  'Market Prices',
  'General Discussion',
] as const;

const SOIL_TYPES: SoilType[] = [
  'Red Loam',
  'Black Cotton',
  'Alluvial',
  'Clay Loam',
  'Sandy Loam',
  'Laterite',
];

const DOC_CATEGORIES = [
  'soil_report',
  'crop_photo',
  'fertilizer_label',
  'subsidy_doc',
  'other',
] as const;

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg']);
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/png', 'image/jpeg']);

function detectMagicMime(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 8) return null;
  // PDF: %PDF-
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return { mime: 'application/pdf', ext: '.pdf' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  return null;
}

function resolveConfinedUploadPath(filename: string): string | null {
  const safeName = path.basename(filename);
  const resolved = path.resolve(config.uploadsDir, safeName);
  if (!resolved.startsWith(config.uploadsDir + path.sep)) {
    return null;
  }
  return resolved;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.maxUploadSizeBytes,
    files: 1,
  },
});

// Validation schemas
const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  district: z.string().trim().min(2).max(60).default('Mysuru'),
  state: z.string().trim().min(2).max(60).default('Karnataka'),
  preferredLanguage: z.enum(['en', 'kn']).default('en'),
  farmSizeAcres: z.number().min(0.1).max(1000).optional(),
});

const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'Enter your email or mobile number'),
  password: z.string().min(1, 'Password is required'),
});

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  district: z.string().trim().min(2).max(60).optional(),
  state: z.string().trim().min(2).max(60).optional(),
  preferredLanguage: z.enum(['en', 'kn']).optional(),
  farmSizeAcres: z.number().min(0.1).max(1000).nullable().optional(),
});

const chatAskSchema = z.object({
  sessionId: z.string().trim().optional(),
  message: z.string().trim().min(2, 'Enter your agricultural question').max(2000),
  language: z.enum(['en', 'kn']).default('en'),
  documentId: z.string().trim().nullable().optional(),
});

const cropSchema = z.object({
  nitrogen: z.number().min(0).max(500),
  phosphorus: z.number().min(0).max(300),
  potassium: z.number().min(0).max(400),
  ph: z.number().min(3.5).max(10.0),
  rainfall: z.number().min(50).max(5000),
  temperature: z.number().min(5).max(50),
  soilType: z.enum([
    'Red Loam',
    'Black Cotton',
    'Alluvial',
    'Clay Loam',
    'Sandy Loam',
    'Laterite',
  ]),
  language: z.enum(['en', 'kn']).default('en'),
});

const postSchema = z.object({
  category: z.enum(COMMUNITY_CATEGORIES),
  title: z.string().trim().min(4, 'Title must be at least 4 characters').max(140),
  content: z.string().trim().min(10, 'Write at least 10 characters').max(3000),
});

const commentSchema = z.object({
  content: z.string().trim().min(2, 'Comment cannot be empty').max(1200),
});

function formatZodError(err: z.ZodError): string {
  return err.issues.map((i) => i.message).join('; ');
}

async function createServer() {
  await db.init();

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (
          origin.includes('localhost') ||
          origin.includes('127.0.0.1') ||
          origin.endsWith('.run.app') ||
          (config.appUrl && origin === config.appUrl)
        ) {
          return callback(null, true);
        }
        return callback(null, false);
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    })
  );

  app.use(express.json({ limit: '2mb' }));

  // Health & capability summary (no secrets exposed)
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      success: true,
      databaseMode: db.getMode(),
      databaseNote: db.getConnectionNote(),
      geminiConfigured: isGeminiConfigured(),
      mandiApiConfigured: Boolean(config.dataGovApiKey),
      weatherProvider: 'Open-Meteo Live API',
    });
  });

  // ==========================
  // AUTH ROUTES
  // ==========================
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, error: formatZodError(parsed.error) });
        return;
      }

      const data = parsed.data;
      const existingEmail = await db.findOne('users', { email: data.email });
      if (existingEmail) {
        res.status(409).json({
          success: false,
          error: 'An account with this email address already exists.',
        });
        return;
      }

      const existingPhone = await db.findOne('users', { phone: data.phone });
      if (existingPhone) {
        res.status(409).json({
          success: false,
          error: 'An account with this mobile number already exists.',
        });
        return;
      }

      const passwordHash = await bcrypt.hash(data.password, 12);
      const now = new Date().toISOString();
      const userId = crypto.randomUUID();

      const newUser = await db.insertOne('users', {
        id: userId,
        name: data.name,
        email: data.email,
        phone: data.phone,
        passwordHash,
        district: data.district,
        state: data.state,
        preferredLanguage: data.preferredLanguage,
        farmSizeAcres: data.farmSizeAcres,
        createdAt: now,
        updatedAt: now,
      });

      const accessToken = signAccessToken(newUser);
      const refresh = signRefreshToken(newUser.id);
      await db.insertOne('refreshTokens', {
        id: refresh.jti,
        userId: newUser.id,
        tokenHash: hashToken(refresh.token),
        expiresAt: refresh.expiresAt,
        createdAt: now,
      });

      setRefreshCookie(res, refresh.token);
      res.status(201).json({
        success: true,
        message: 'Account created successfully.',
        accessToken,
        user: sanitizeUser(newUser),
      });
    } catch (err) {
      console.error('[Auth Register Error]', err);
      res.status(500).json({ success: false, error: 'Failed to create account. Please try again.' });
    }
  });

  app.post('/api/auth/login', async (req: Request, res: Response) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, error: formatZodError(parsed.error) });
        return;
      }

      const identifier = parsed.data.identifier.toLowerCase();
      const isEmail = identifier.includes('@');
      const user = isEmail
        ? await db.findOne('users', { email: identifier })
        : await db.findOne('users', { phone: parsed.data.identifier.replace(/\s+/g, '') });

      if (!user) {
        res.status(401).json({
          success: false,
          error: 'Invalid credentials. Check your email/phone and password.',
        });
        return;
      }

      const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
      if (!valid) {
        res.status(401).json({
          success: false,
          error: 'Invalid credentials. Check your email/phone and password.',
        });
        return;
      }

      const accessToken = signAccessToken(user);
      const refresh = signRefreshToken(user.id);
      await db.insertOne('refreshTokens', {
        id: refresh.jti,
        userId: user.id,
        tokenHash: hashToken(refresh.token),
        expiresAt: refresh.expiresAt,
        createdAt: new Date().toISOString(),
      });

      setRefreshCookie(res, refresh.token);
      res.json({
        success: true,
        accessToken,
        user: sanitizeUser(user),
      });
    } catch (err) {
      console.error('[Auth Login Error]', err);
      res.status(500).json({ success: false, error: 'Sign in failed. Please try again.' });
    }
  });

  app.post('/api/auth/refresh', async (req: Request, res: Response) => {
    try {
      if (!verifyCookieOrigin(req)) {
        res.status(403).json({ success: false, error: 'Cross-origin refresh denied.' });
        return;
      }

      const cookies = parseCookies(req.headers.cookie);
      const rawToken = cookies[config.refreshCookieName];
      if (!rawToken) {
        res.status(401).json({ success: false, error: 'No active session found.' });
        return;
      }

      const payload = jwt.verify(rawToken, config.jwtRefreshSecret) as RefreshTokenPayload;
      if (payload.type !== 'refresh' || !payload.sub || !payload.jti) {
        clearRefreshCookie(res);
        res.status(401).json({ success: false, error: 'Invalid refresh token.' });
        return;
      }

      const tokenRec = await db.findOne('refreshTokens', {
        id: payload.jti,
        userId: payload.sub,
      });

      if (!tokenRec || tokenRec.tokenHash !== hashToken(rawToken)) {
        clearRefreshCookie(res);
        res.status(401).json({ success: false, error: 'Session revoked. Please sign in again.' });
        return;
      }

      if (new Date(tokenRec.expiresAt).getTime() < Date.now()) {
        await db.deleteMany('refreshTokens', { id: tokenRec.id });
        clearRefreshCookie(res);
        res.status(401).json({ success: false, error: 'Session expired. Please sign in again.' });
        return;
      }

      const user = await db.findOne('users', { id: payload.sub });
      if (!user) {
        await db.deleteMany('refreshTokens', { id: tokenRec.id });
        clearRefreshCookie(res);
        res.status(401).json({ success: false, error: 'User account no longer exists.' });
        return;
      }

      // Rotate refresh token
      await db.deleteMany('refreshTokens', { id: tokenRec.id });
      const nextRefresh = signRefreshToken(user.id);
      await db.insertOne('refreshTokens', {
        id: nextRefresh.jti,
        userId: user.id,
        tokenHash: hashToken(nextRefresh.token),
        expiresAt: nextRefresh.expiresAt,
        createdAt: new Date().toISOString(),
      });

      setRefreshCookie(res, nextRefresh.token);
      const accessToken = signAccessToken(user);

      res.json({
        success: true,
        accessToken,
        user: sanitizeUser(user),
      });
    } catch {
      clearRefreshCookie(res);
      res.status(401).json({ success: false, error: 'Session expired. Please sign in again.' });
    }
  });

  app.post('/api/auth/logout', async (req: Request, res: Response) => {
    try {
      if (!verifyCookieOrigin(req)) {
        res.status(403).json({ success: false, error: 'Cross-origin logout denied.' });
        return;
      }
      const cookies = parseCookies(req.headers.cookie);
      const rawToken = cookies[config.refreshCookieName];
      if (rawToken) {
        try {
          const payload = jwt.verify(rawToken, config.jwtRefreshSecret) as RefreshTokenPayload;
          if (payload.jti) {
            await db.deleteMany('refreshTokens', { id: payload.jti });
          }
        } catch {
          // ignore expired/invalid token during logout
        }
      }
      clearRefreshCookie(res);
      res.json({ success: true, message: 'Signed out successfully.' });
    } catch {
      clearRefreshCookie(res);
      res.json({ success: true });
    }
  });

  app.get('/api/auth/me', authenticateToken, async (req: AuthRequest, res: Response) => {
    const user = await db.findOne('users', { id: req.user!.id });
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found.' });
      return;
    }
    res.json({ success: true, user: sanitizeUser(user) });
  });

  app.put('/api/auth/profile', authenticateToken, async (req: AuthRequest, res: Response) => {
    const parsed = profileUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: formatZodError(parsed.error) });
      return;
    }

    const updates: Record<string, unknown> = {
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    if (updates.farmSizeAcres === null) delete updates.farmSizeAcres;

    await db.updateOne('users', { id: req.user!.id }, updates);
    const updated = await db.findOne('users', { id: req.user!.id });
    res.json({
      success: true,
      message: 'Profile updated.',
      user: updated ? sanitizeUser(updated) : null,
    });
  });

  // ==========================
  // DASHBOARD SUMMARY ROUTE
  // ==========================
  app.get('/api/dashboard/summary', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const userId = req.user!.id;
      const [docs, sessions, posts, cropHistory, ragStats] = await Promise.all([
        db.findMany('documents', { userId }),
        db.findMany('chatSessions', { userId }),
        db.findAll('communityPosts'),
        db.findMany('cropHistory', { userId }),
        ragService.getStats(userId),
      ]);

      let weather = null;
      let weatherError: string | null = null;
      try {
        weather = await fetchLiveWeather(req.user!.district || 'Mysuru');
      } catch (err) {
        weatherError = err instanceof Error ? err.message : 'Unable to load live weather.';
      }

      const recentPosts = [...posts]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 3);

      const latestCrop = [...cropHistory].sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      )[0] || null;

      res.json({
        success: true,
        stats: {
          documentsCount: docs.length,
          chatSessionsCount: sessions.length,
          communityPostsCount: posts.length,
          schemesCount: GOVERNMENT_SCHEMES.length,
          ragStats,
        },
        weather,
        weatherError,
        latestCrop,
        recentPosts,
        geminiConfigured: isGeminiConfigured(),
        mandiApiConfigured: Boolean(config.dataGovApiKey),
      });
    } catch (err) {
      console.error('[Dashboard Error]', err);
      res.status(500).json({ success: false, error: 'Failed to load dashboard summary.' });
    }
  });

  // ==========================
  // AI CHATBOT & RAG ROUTES
  // ==========================
  app.get('/api/chatbot/sessions', authenticateToken, async (req: AuthRequest, res: Response) => {
    const sessions = await db.findMany('chatSessions', { userId: req.user!.id });
    sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ success: true, sessions });
  });

  app.post('/api/chatbot/sessions', authenticateToken, async (req: AuthRequest, res: Response) => {
    const language = req.body?.language === 'kn' ? 'kn' : 'en';
    const documentId =
      typeof req.body?.documentId === 'string' && req.body.documentId.trim()
        ? req.body.documentId.trim()
        : null;

    if (documentId) {
      const doc = await db.findOne('documents', { id: documentId, userId: req.user!.id });
      if (!doc) {
        res.status(404).json({ success: false, error: 'Selected document not found.' });
        return;
      }
    }

    const now = new Date().toISOString();
    const session = await db.insertOne('chatSessions', {
      id: crypto.randomUUID(),
      userId: req.user!.id,
      title: language === 'kn' ? 'ಹೊಸ ಕೃಷಿ ಸಂಭಾಷಣೆ' : 'New Farming Chat',
      language,
      documentId,
      createdAt: now,
      updatedAt: now,
    });
    res.status(201).json({ success: true, session });
  });

  app.get(
    '/api/chatbot/sessions/:id/messages',
    authenticateToken,
    async (req: AuthRequest, res: Response) => {
      const session = await db.findOne('chatSessions', {
        id: req.params.id,
        userId: req.user!.id,
      });
      if (!session) {
        res.status(404).json({ success: false, error: 'Conversation not found.' });
        return;
      }
      const messages = await db.findMany('chatMessages', {
        sessionId: session.id,
        userId: req.user!.id,
      });
      messages.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      res.json({ success: true, session, messages });
    }
  );

  app.delete(
    '/api/chatbot/sessions/:id',
    authenticateToken,
    async (req: AuthRequest, res: Response) => {
      const session = await db.findOne('chatSessions', {
        id: req.params.id,
        userId: req.user!.id,
      });
      if (!session) {
        res.status(404).json({ success: false, error: 'Conversation not found.' });
        return;
      }
      await db.deleteMany('chatMessages', { sessionId: session.id, userId: req.user!.id });
      await db.deleteMany('chatSessions', { id: session.id, userId: req.user!.id });
      res.json({ success: true, message: 'Conversation deleted.' });
    }
  );

  app.post('/api/chatbot/ask', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const parsed = chatAskSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, error: formatZodError(parsed.error) });
        return;
      }

      const userId = req.user!.id;
      const { message, language, documentId } = parsed.data;
      let sessionId = parsed.data.sessionId;

      if (documentId) {
        const doc = await db.findOne('documents', { id: documentId, userId });
        if (!doc) {
          res.status(403).json({
            success: false,
            error: 'You do not have access to the selected document.',
          });
          return;
        }
      }

      let session = sessionId
        ? await db.findOne('chatSessions', { id: sessionId, userId })
        : null;

      const now = new Date().toISOString();
      if (!session) {
        session = await db.insertOne('chatSessions', {
          id: crypto.randomUUID(),
          userId,
          title: message.slice(0, 48) + (message.length > 48 ? '…' : ''),
          language,
          documentId: documentId || null,
          createdAt: now,
          updatedAt: now,
        });
        sessionId = session.id;
      } else {
        await db.updateOne(
          'chatSessions',
          { id: session.id, userId },
          {
            language,
            documentId: documentId ?? session.documentId ?? null,
            updatedAt: now,
          }
        );
      }

      const priorMessages = await db.findMany('chatMessages', { sessionId: session.id, userId });
      priorMessages.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

      const activeDocId = documentId ?? session.documentId ?? null;
      const retrieval = await ragService.retrieveContext({
        query: message,
        userId,
        selectedDocumentId: activeDocId,
        topK: 4,
      });

      const assistantReply = await generateAgriChatReply({
        question: message,
        language,
        history: priorMessages.map((m) => ({ role: m.role, content: m.content })),
        contextChunks: retrieval.chunks,
        farmerDistrict: req.user!.district,
        farmerState: req.user!.state,
        hasSelectedDocument: Boolean(activeDocId),
      });

      const userMsg = await db.insertOne('chatMessages', {
        id: crypto.randomUUID(),
        sessionId: session.id,
        userId,
        role: 'user',
        content: message,
        language,
        documentId: activeDocId,
        createdAt: new Date().toISOString(),
      });

      const sources = retrieval.chunks.map((c) => ({
        title: c.title,
        collection: c.collection,
        snippet: c.snippet,
        score: c.score,
      }));

      const assistantMsg = await db.insertOne('chatMessages', {
        id: crypto.randomUUID(),
        sessionId: session.id,
        userId,
        role: 'assistant',
        content: assistantReply,
        language,
        sources,
        documentId: activeDocId,
        createdAt: new Date().toISOString(),
      });

      await db.updateOne(
        'chatSessions',
        { id: session.id, userId },
        { updatedAt: new Date().toISOString() }
      );

      res.json({
        success: true,
        sessionId: session.id,
        retrievalMethod: retrieval.method,
        userMessage: userMsg,
        assistantMessage: assistantMsg,
      });
    } catch (err) {
      console.error('[Chatbot Error]', err);
      const msg =
        err instanceof Error ? err.message : 'Unable to generate AI response right now.';
      res.status(502).json({ success: false, error: msg });
    }
  });

  // ==========================
  // FARMER DOCUMENT VAULT ROUTES
  // ==========================
  app.get('/api/documents', authenticateToken, async (req: AuthRequest, res: Response) => {
    const docs = await db.findMany('documents', { userId: req.user!.id });
    docs.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({
      success: true,
      documents: docs.map((d) => ({
        id: d.id,
        originalName: d.originalName,
        mimeType: d.mimeType,
        extension: d.extension,
        sizeBytes: d.sizeBytes,
        sha256: d.sha256,
        category: d.category,
        extractionStatus: d.extractionStatus,
        extractionNote: d.extractionNote,
        extractedPreview: d.extractedText.slice(0, 260),
        chunkCount: d.chunkCount,
        createdAt: d.createdAt,
      })),
    });
  });

  app.post(
    '/api/documents/upload',
    authenticateToken,
    (req: Request, res: Response, next: NextFunction) => {
      upload.single('file')(req, res, (err: unknown) => {
        if (err instanceof multer.MulterError) {
          if (err.code === 'LIMIT_FILE_SIZE') {
            res.status(400).json({
              success: false,
              error: 'File exceeds the 10 MB maximum upload size.',
            });
            return;
          }
          res.status(400).json({ success: false, error: err.message });
          return;
        }
        if (err) {
          res.status(400).json({ success: false, error: 'File upload failed.' });
          return;
        }
        next();
      });
    },
    async (req: AuthRequest, res: Response) => {
      try {
        const file = req.file;
        if (!file) {
          res.status(400).json({ success: false, error: 'Please select a PDF, PNG, or JPEG file.' });
          return;
        }

        const originalName = path.basename(file.originalname).replace(/[^\w.\-\s()]/g, '_').slice(0, 120);
        const ext = path.extname(originalName).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(file.mimetype)) {
          res.status(400).json({
            success: false,
            error: 'Unsupported file type. Only PDF, PNG, and JPEG files are permitted.',
          });
          return;
        }

        // Strict magic-byte signature verification
        const signature = detectMagicMime(file.buffer);
        if (!signature) {
          res.status(400).json({
            success: false,
            error: 'File signature check failed. The uploaded file content does not match a valid PDF, PNG, or JPEG.',
          });
          return;
        }

        const sha256 = crypto.createHash('sha256').update(file.buffer).digest('hex');
        const uniqueFilename = `${crypto.randomUUID()}${signature.ext}`;
        const destination = resolveConfinedUploadPath(uniqueFilename);
        if (!destination) {
          res.status(400).json({ success: false, error: 'Invalid upload destination.' });
          return;
        }

        fs.writeFileSync(destination, file.buffer);

        const rawCategory = String(req.body?.category || 'soil_report');
        const category = (DOC_CATEGORIES as readonly string[]).includes(rawCategory)
          ? (rawCategory as (typeof DOC_CATEGORIES)[number])
          : 'other';

        const extracted = await extractDocumentTextWithGemini({
          buffer: file.buffer,
          mimeType: signature.mime,
          originalName,
        });

        const docId = crypto.randomUUID();
        const chunkCount = await ragService.indexFarmerDocument({
          userId: req.user!.id,
          documentId: docId,
          title: originalName,
          category,
          text: extracted.text,
        });

        const record = await db.insertOne('documents', {
          id: docId,
          userId: req.user!.id,
          originalName,
          storedFilename: uniqueFilename,
          mimeType: signature.mime,
          extension: signature.ext,
          sizeBytes: file.size,
          sha256,
          category,
          extractedText: extracted.text,
          extractionStatus: extracted.status,
          extractionNote: extracted.note,
          chunkCount,
          createdAt: new Date().toISOString(),
        });

        res.status(201).json({
          success: true,
          message: 'Document uploaded and indexed securely.',
          document: {
            id: record.id,
            originalName: record.originalName,
            mimeType: record.mimeType,
            extension: record.extension,
            sizeBytes: record.sizeBytes,
            sha256: record.sha256,
            category: record.category,
            extractionStatus: record.extractionStatus,
            extractionNote: record.extractionNote,
            extractedPreview: record.extractedText.slice(0, 260),
            chunkCount: record.chunkCount,
            createdAt: record.createdAt,
          },
        });
      } catch (err) {
        console.error('[Document Upload Error]', err);
        res.status(500).json({ success: false, error: 'Failed to store and index document.' });
      }
    }
  );

  app.get(
    '/api/documents/:id/file',
    authenticateToken,
    async (req: AuthRequest, res: Response) => {
      const doc = await db.findOne('documents', {
        id: req.params.id,
        userId: req.user!.id,
      });
      if (!doc) {
        res.status(404).json({ success: false, error: 'Document not found or access denied.' });
        return;
      }

      const filePath = resolveConfinedUploadPath(doc.storedFilename);
      if (!filePath || !fs.existsSync(filePath)) {
        res.status(404).json({ success: false, error: 'Stored file could not be located.' });
        return;
      }

      res.setHeader('Content-Type', doc.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${encodeURIComponent(doc.originalName)}"`
      );
      fs.createReadStream(filePath).pipe(res);
    }
  );

  app.delete(
    '/api/documents/:id',
    authenticateToken,
    async (req: AuthRequest, res: Response) => {
      const doc = await db.findOne('documents', {
        id: req.params.id,
        userId: req.user!.id,
      });
      if (!doc) {
        res.status(404).json({ success: false, error: 'Document not found or access denied.' });
        return;
      }

      const filePath = resolveConfinedUploadPath(doc.storedFilename);
      if (filePath && fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch {
          // ignore unlink race
        }
      }

      const deletedVectors = await ragService.deleteFarmerDocumentVectors(req.user!.id, doc.id);
      await db.deleteMany('documents', { id: doc.id, userId: req.user!.id });

      res.json({
        success: true,
        message: 'Document and its private vector embeddings deleted.',
        deletedVectorRecords: deletedVectors,
      });
    }
  );

  // ==========================
  // CROP RECOMMENDATION ROUTES
  // ==========================
  app.get('/api/crops/meta', (_req: Request, res: Response) => {
    res.json({ success: true, soilTypes: SOIL_TYPES });
  });

  app.post('/api/crops/recommend', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const parsed = cropSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, error: formatZodError(parsed.error) });
        return;
      }

      const result = recommendCrops(parsed.data);
      const top = result.recommendations[0];
      const enhancedTips = top
        ? await enhanceCropExplanation({
            cropName: top.crop,
            inputs: {
              nitrogen: parsed.data.nitrogen,
              phosphorus: parsed.data.phosphorus,
              potassium: parsed.data.potassium,
              ph: parsed.data.ph,
              rainfallMm: parsed.data.rainfall,
              temperatureC: parsed.data.temperature,
              soilType: parsed.data.soilType,
            },
            language: parsed.data.language,
            baselineSummary: top.explanation,
          })
        : null;

      await db.insertOne('cropHistory', {
        id: crypto.randomUUID(),
        userId: req.user!.id,
        inputs: {
          nitrogen: parsed.data.nitrogen,
          phosphorus: parsed.data.phosphorus,
          potassium: parsed.data.potassium,
          ph: parsed.data.ph,
          rainfall: parsed.data.rainfall,
          temperature: parsed.data.temperature,
          soilType: parsed.data.soilType,
        },
        topCrop: top?.crop || 'Unknown',
        suitabilityScore: top?.suitabilityPercent || 0,
        createdAt: new Date().toISOString(),
      });

      res.json({
        success: true,
        ...result,
        aiFieldNotes: enhancedTips,
        aiEnhanced: isGeminiConfigured(),
      });
    } catch (err) {
      console.error('[Crop Recommendation Error]', err);
      res.status(500).json({ success: false, error: 'Failed to generate crop recommendations.' });
    }
  });

  app.get('/api/crops/history', authenticateToken, async (req: AuthRequest, res: Response) => {
    const history = await db.findMany('cropHistory', { userId: req.user!.id });
    history.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ success: true, history: history.slice(0, 10) });
  });

  // ==========================
  // WEATHER ROUTES
  // ==========================
  app.get('/api/weather', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const location = String(req.query.location || req.user!.district || 'Mysuru').trim();
      const weather = await fetchLiveWeather(location);
      res.json({ success: true, weather });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to retrieve live weather data.';
      res.status(400).json({ success: false, error: msg });
    }
  });

  // ==========================
  // FARMER COMMUNITY ROUTES
  // ==========================
  app.get('/api/community/posts', authenticateToken, async (req: AuthRequest, res: Response) => {
    const category = String(req.query.category || '').trim();
    const search = String(req.query.q || '').trim().toLowerCase();

    const [allPosts, allComments] = await Promise.all([
      db.findAll('communityPosts'),
      db.findAll('communityComments'),
    ]);

    const commentCounts = new Map<string, number>();
    for (const c of allComments) {
      commentCounts.set(c.postId, (commentCounts.get(c.postId) || 0) + 1);
    }

    let filtered = allPosts;
    if (category && category !== 'All') {
      filtered = filtered.filter((p) => p.category === category);
    }
    if (search) {
      filtered = filtered.filter(
        (p) =>
          p.title.toLowerCase().includes(search) ||
          p.content.toLowerCase().includes(search) ||
          p.authorDistrict.toLowerCase().includes(search)
      );
    }

    filtered.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    res.json({
      success: true,
      categories: COMMUNITY_CATEGORIES,
      posts: filtered.map((p) => ({
        ...p,
        commentCount: commentCounts.get(p.id) || 0,
        isOwner: p.userId === req.user!.id,
      })),
    });
  });

  app.post('/api/community/posts', authenticateToken, async (req: AuthRequest, res: Response) => {
    const parsed = postSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: formatZodError(parsed.error) });
      return;
    }

    const now = new Date().toISOString();
    const post = await db.insertOne('communityPosts', {
      id: crypto.randomUUID(),
      userId: req.user!.id,
      authorName: req.user!.name,
      authorDistrict: req.user!.district,
      category: parsed.data.category,
      title: parsed.data.title,
      content: parsed.data.content,
      createdAt: now,
      updatedAt: now,
    });

    res.status(201).json({
      success: true,
      post: { ...post, commentCount: 0, isOwner: true },
    });
  });

  app.get(
    '/api/community/posts/:id',
    authenticateToken,
    async (req: AuthRequest, res: Response) => {
      const post = await db.findOne('communityPosts', { id: req.params.id });
      if (!post) {
        res.status(404).json({ success: false, error: 'Discussion post not found.' });
        return;
      }
      const comments = await db.findMany('communityComments', { postId: post.id });
      comments.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      res.json({
        success: true,
        post: { ...post, isOwner: post.userId === req.user!.id },
        comments: comments.map((c) => ({ ...c, isOwner: c.userId === req.user!.id })),
      });
    }
  );

  app.delete(
    '/api/community/posts/:id',
    authenticateToken,
    async (req: AuthRequest, res: Response) => {
      const post = await db.findOne('communityPosts', {
        id: req.params.id,
        userId: req.user!.id,
      });
      if (!post) {
        res.status(404).json({ success: false, error: 'Post not found or permission denied.' });
        return;
      }
      await db.deleteMany('communityComments', { postId: post.id });
      await db.deleteMany('communityPosts', { id: post.id, userId: req.user!.id });
      res.json({ success: true, message: 'Post deleted.' });
    }
  );

  app.post(
    '/api/community/posts/:id/comments',
    authenticateToken,
    async (req: AuthRequest, res: Response) => {
      const parsed = commentSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ success: false, error: formatZodError(parsed.error) });
        return;
      }

      const post = await db.findOne('communityPosts', { id: req.params.id });
      if (!post) {
        res.status(404).json({ success: false, error: 'Discussion post not found.' });
        return;
      }

      const comment = await db.insertOne('communityComments', {
        id: crypto.randomUUID(),
        postId: post.id,
        userId: req.user!.id,
        authorName: req.user!.name,
        authorDistrict: req.user!.district,
        content: parsed.data.content,
        createdAt: new Date().toISOString(),
      });

      res.status(201).json({
        success: true,
        comment: { ...comment, isOwner: true },
      });
    }
  );

  // ==========================
  // GOVERNMENT SCHEMES ROUTES
  // ==========================
  app.get('/api/schemes', authenticateToken, (req: AuthRequest, res: Response) => {
    const authority = String(req.query.authority || '').trim();
    const category = String(req.query.category || '').trim();
    const search = String(req.query.q || '').trim().toLowerCase();

    let schemes = [...GOVERNMENT_SCHEMES];
    if (authority && authority !== 'All') {
      schemes = schemes.filter((s) => s.authority === authority);
    }
    if (category && category !== 'All') {
      schemes = schemes.filter((s) => s.category === category);
    }
    if (search) {
      schemes = schemes.filter(
        (s) =>
          s.name.toLowerCase().includes(search) ||
          s.description.toLowerCase().includes(search) ||
          s.eligibility.toLowerCase().includes(search)
      );
    }

    res.json({
      success: true,
      schemes,
      sourcesVerifiedNote:
        'Links point exclusively to official Government of India and Government of Karnataka portals. Always verify seasonal deadlines and eligibility circulars on the linked official portal before applying.',
    });
  });

  // ==========================
  // MANDI / MARKET PRICE ROUTES
  // ==========================
  app.get('/api/mandi/meta', authenticateToken, (_req: AuthRequest, res: Response) => {
    res.json({
      success: true,
      defaultState: 'Karnataka',
      states: INDIAN_STATES,
      karnatakaDistricts: KARNATAKA_DISTRICTS,
      commodities: COMMON_COMMODITIES,
      apiConfigured: Boolean(config.dataGovApiKey),
      officialPortals: [
        { name: 'Agmarknet (Directorate of Marketing & Inspection)', url: 'https://agmarknet.gov.in/' },
        { name: 'e-NAM National Agriculture Market', url: 'https://www.enam.gov.in/' },
        { name: 'Karnataka Krishi Marata Vahini', url: 'https://krishimaratavahini.karnataka.gov.in/' },
      ],
    });
  });

  app.get('/api/mandi/prices', authenticateToken, async (req: AuthRequest, res: Response) => {
    try {
      const state = String(req.query.state || 'Karnataka').trim();
      const district = String(req.query.district || '').trim();
      const market = String(req.query.market || '').trim();
      const commodity = String(req.query.commodity || '').trim();

      const result = await fetchAgmarknetPrices({
        state,
        district: district || undefined,
        market: market || undefined,
        commodity: commodity || undefined,
        apiKey: config.dataGovApiKey,
      });

      res.json({ success: true, ...result });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to fetch live mandi prices right now.';
      res.status(502).json({ success: false, error: msg });
    }
  });

  // Catch unknown API routes
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ success: false, error: 'API endpoint not found.' });
  });

  // Frontend serving (Vite dev middleware vs production dist)
  if (!config.isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Global error handler
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[Server Error]', err);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: 'Internal server error.' });
    }
  });

  app.listen(config.port, '0.0.0.0', () => {
    console.log(`[KrishiMitra] Running on http://0.0.0.0:${config.port}`);
  });
}

createServer().catch((err) => {
  console.error('[Fatal Startup Error]', err);
  process.exit(1);
});
