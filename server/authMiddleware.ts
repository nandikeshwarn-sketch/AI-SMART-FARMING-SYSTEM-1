import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { config } from './config.ts';
import { db, type UserRecord } from './db.ts';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
    district: string;
    state: string;
    preferredLanguage: 'en' | 'kn';
  };
}

export interface AccessTokenPayload {
  sub: string;
  email: string;
  type: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  type: 'refresh';
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function signAccessToken(user: Pick<UserRecord, 'id' | 'email'>): string {
  return jwt.sign(
    { sub: user.id, email: user.email, type: 'access' } satisfies AccessTokenPayload,
    config.jwtSecret,
    { expiresIn: '30m' }
  );
}

export function signRefreshToken(userId: string): { token: string; jti: string; expiresAt: string } {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { sub: userId, jti, type: 'refresh' } satisfies RefreshTokenPayload,
    config.jwtRefreshSecret,
    { expiresIn: '7d' }
  );
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  return { token, jti, expiresAt };
}

export function setRefreshCookie(res: Response, token: string): void {
  const maxAgeSec = 7 * 24 * 60 * 60;
  res.setHeader(
    'Set-Cookie',
    `${config.refreshCookieName}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/api/auth; Max-Age=${maxAgeSec}`
  );
}

export function clearRefreshCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${config.refreshCookieName}=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/api/auth; Max-Age=0`
  );
}

export function sanitizeUser(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    district: user.district,
    state: user.state,
    preferredLanguage: user.preferredLanguage,
    farmSizeAcres: user.farmSizeAcres ?? null,
    createdAt: user.createdAt,
  };
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const pair of cookieHeader.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

export function verifyCookieOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  const xRequestedWith = req.headers['x-requested-with'];
  if (xRequestedWith === 'KrishiMitra') return true;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const expectedHost = (req.headers['x-forwarded-host'] as string) || req.headers.host || '';
    if (!expectedHost) return false;
    return originHost === expectedHost.split(',')[0].trim();
  } catch {
    return false;
  }
}

export async function authenticateToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: 'Authentication required. Please sign in to continue.',
    });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({
      success: false,
      error: 'Access token is missing.',
    });
    return;
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret) as AccessTokenPayload;
    if (payload.type !== 'access' || !payload.sub) {
      res.status(401).json({ success: false, error: 'Invalid token type.' });
      return;
    }

    const user = await db.findOne('users', { id: payload.sub });
    if (!user) {
      res.status(401).json({ success: false, error: 'User account not found.' });
      return;
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      district: user.district,
      state: user.state,
      preferredLanguage: user.preferredLanguage,
    };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        code: 'TOKEN_EXPIRED',
        error: 'Your session expired. Refreshing authentication.',
      });
      return;
    }
    res.status(401).json({
      success: false,
      error: 'Invalid authentication token.',
    });
  }
}
