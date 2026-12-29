const path = require('path');
const crypto = require('crypto');

const ROOT_DIR = path.resolve(__dirname, '../..');
const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PROD = NODE_ENV === 'production';

// Require SESSION_SECRET in production; warn loudly if missing instead of using a predictable fallback.
let SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET) {
  SESSION_SECRET = crypto.randomBytes(32).toString('hex');
  if (IS_PROD) {
    console.warn('[Security] SESSION_SECRET is not set. Using an ephemeral secret; sessions will reset on restart. Set SESSION_SECRET in Render Environment Variables.');
  }
}

// Persistent storage paths (support DB_PATH or DATABASE_PATH env vars)
const rawDbPath = process.env.DB_PATH || process.env.DATABASE_PATH;
const DB_PATH = rawDbPath
  ? path.resolve(rawDbPath)
  : path.join(ROOT_DIR, 'data', 'saiswarna.db');

const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(ROOT_DIR, 'data', 'uploads');

module.exports = {
  ROOT_DIR,
  NODE_ENV,
  IS_PROD,
  HOST: process.env.HOST || '0.0.0.0',
  PORT: Number(process.env.PORT) || 3000,
  SITE_URL: (process.env.SITE_URL || '').replace(/\/+$/, ''),
  SESSION_SECRET,
  SESSION_COOKIE_NAME: 'ss_session',
  SESSION_TTL_MS: 7 * 24 * 60 * 60 * 1000, // 7 days
  DB_PATH,
  UPLOAD_DIR,
  ADMIN_EMAIL: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || '',
  ADMIN_NAME: process.env.ADMIN_NAME || 'SaiSwarna Admin',
  DEFAULT_GOLD_RATES: {
    rate_24k: Number(process.env.GOLD_RATE_24K) || 8250,
    rate_22k: Number(process.env.GOLD_RATE_22K) || 7565,
    rate_18k: Number(process.env.GOLD_RATE_18K) || 6190
  }
};
