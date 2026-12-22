import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');
const ephemeralRefreshSecret = crypto.randomBytes(32).toString('hex');

export const config = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  mongoUri: (process.env.MONGO_URI || '').trim(),
  geminiApiKey: (process.env.GEMINI_API_KEY || '').trim(),
  weatherApiKey: (process.env.WEATHER_API_KEY || '').trim(),
  dataGovApiKey: (process.env.DATA_GOV_API_KEY || '').trim(),
  jwtSecret: (process.env.JWT_SECRET_KEY || '').trim() || ephemeralJwtSecret,
  jwtRefreshSecret:
    (process.env.JWT_REFRESH_SECRET_KEY || '').trim() ||
    ((process.env.JWT_SECRET_KEY || '').trim()
      ? crypto
          .createHmac('sha256', process.env.JWT_SECRET_KEY!.trim())
          .update('refresh-token-salt')
          .digest('hex')
      : ephemeralRefreshSecret),
  accessTokenExpiresIn: '30m',
  refreshTokenExpiresIn: '7d',
  refreshCookieName: 'krishimitra_refresh',
  uploadsDir: path.resolve(process.cwd(), 'uploads'),
  dataDir: path.resolve(process.cwd(), 'data'),
  maxUploadSizeBytes: 10 * 1024 * 1024, // 10 MB
  appUrl: (process.env.APP_URL || '').trim(),
};
