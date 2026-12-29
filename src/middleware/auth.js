const crypto = require('crypto');
const db = require('../db/database');
const env = require('../config/env');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, hashHex] = parts;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(hashHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function hashToken(rawToken) {
  return crypto.createHmac('sha256', env.SESSION_SECRET).update(String(rawToken)).digest('hex');
}

function createSession(res, userId) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_MS).toISOString();

  // Opportunistic cleanup of expired sessions
  db.run(`DELETE FROM sessions WHERE expires_at < datetime('now')`, [], { persist: false });
  db.run(
    `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)`,
    [tokenHash, userId, expiresAt]
  );

  res.cookie(env.SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.IS_PROD,
    maxAge: env.SESSION_TTL_MS,
    path: '/'
  });
}

function destroySession(req, res) {
  const rawToken = req.cookies?.[env.SESSION_COOKIE_NAME];
  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    db.run(`DELETE FROM sessions WHERE token_hash = ?`, [tokenHash]);
  }
  res.clearCookie(env.SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.IS_PROD,
    path: '/'
  });
}

function getUserFromRequest(req) {
  const rawToken = req.cookies?.[env.SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const row = db.get(
    `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active, u.created_at, s.expires_at
     FROM sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`,
    [tokenHash]
  );

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.run(`DELETE FROM sessions WHERE token_hash = ?`, [tokenHash]);
    return null;
  }
  if (!row.is_active) {
    db.run(`DELETE FROM sessions WHERE token_hash = ?`, [tokenHash]);
    return null;
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    is_active: row.is_active,
    created_at: row.created_at
  };
}

function attachUser(req, _res, next) {
  req.user = getUserFromRequest(req);
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required. Please log in to continue.' });
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Administrator privileges required.' });
  }
  return next();
}

module.exports = {
  hashPassword,
  verifyPassword,
  createSession,
  destroySession,
  attachUser,
  requireAuth,
  requireAdmin
};
