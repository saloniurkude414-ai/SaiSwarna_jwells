const express = require('express');
const db = require('../db/database');
const {
  hashPassword,
  verifyPassword,
  needsRehash,
  createSession,
  destroySession,
  destroyOtherSessions,
  requireAuth
} = require('../middleware/auth');
const { cleanString, isValidEmail, createRateLimiter } = require('../middleware/validate');

const router = express.Router();
const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 25, message: 'Too many authentication attempts. Please wait a few minutes.' });
const adminLoginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 15, message: 'Too many admin sign-in attempts. Please wait 15 minutes before trying again.' });

function upgradePasswordHashIfNeeded(user, plainPassword) {
  if (needsRehash(user.password_hash)) {
    db.run(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`, [
      hashPassword(plainPassword),
      user.id
    ]);
  }
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    must_change_password: Boolean(user.must_change_password),
    created_at: user.created_at
  };
}

// Public Customer Registration — ALWAYS assigns role = 'user' (public admin registration blocked)
router.post('/register', authLimiter, (req, res) => {
  const name = cleanString(req.body?.name, 100);
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const phone = cleanString(req.body?.phone, 30);
  const password = String(req.body?.password || '');

  if (name.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  const existing = db.get(`SELECT id FROM users WHERE LOWER(email) = ?`, [email]);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists. Please log in instead.' });
  }

  const passwordHash = hashPassword(password);
  const result = db.run(
    `INSERT INTO users (name, email, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, 'user', 1)`,
    [name, email, phone, passwordHash]
  );

  const user = db.get(`SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?`, [result.lastInsertRowid]);
  createSession(res, user.id);

  return res.status(201).json({
    message: 'Welcome to SaiSwarna Jewellers. Your account has been created.',
    user
  });
});

// Standard User Login
router.post('/login', authLimiter, (req, res) => {
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const password = String(req.body?.password || '');

  if (!isValidEmail(email) || !password) {
    return res.status(400).json({ error: 'Please provide both email address and password.' });
  }

  const user = db.get(
    `SELECT id, name, email, phone, role, is_active, password_hash, created_at FROM users WHERE LOWER(email) = ?`,
    [email]
  );

  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid email address or password.' });
  }

  if (!user.is_active) {
    return res.status(403).json({ error: 'Your account has been deactivated. Please contact our showroom support.' });
  }

  upgradePasswordHashIfNeeded(user, password);
  createSession(res, user.id);

  return res.json({
    message: 'Signed in successfully.',
    user: sanitizeUser(user)
  });
});

// Dedicated Administrator Sign-In (rejects non-admin customer accounts with 403)
router.post('/admin/login', adminLoginLimiter, (req, res) => {
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const password = String(req.body?.password || '');

  if (!isValidEmail(email) || !password) {
    return res.status(400).json({ error: 'Please enter your administrator email and password.' });
  }

  const user = db.get(
    `SELECT id, name, email, phone, role, is_active, must_change_password, password_hash, created_at FROM users WHERE LOWER(email) = ?`,
    [email]
  );

  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid administrator credentials.' });
  }

  if (!user.is_active) {
    return res.status(403).json({ error: 'This administrator account is currently disabled.' });
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Access denied. Only authorized SaiSwarna administrators may sign in here.' });
  }

  upgradePasswordHashIfNeeded(user, password);
  createSession(res, user.id);

  return res.json({
    message: 'Administrator authenticated successfully.',
    user: sanitizeUser(user)
  });
});

router.post('/logout', (req, res) => {
  destroySession(req, res);
  return res.json({ message: 'You have been signed out safely.' });
});

router.get('/me', (req, res) => {
  if (!req.user) {
    return res.json({ authenticated: false, user: null });
  }
  return res.json({ authenticated: true, user: req.user });
});

router.put('/profile', requireAuth, (req, res) => {
  const name = cleanString(req.body?.name, 100);
  const phone = cleanString(req.body?.phone, 30);

  if (name.length < 2) {
    return res.status(400).json({ error: 'Name must be at least 2 characters.' });
  }

  db.run(
    `UPDATE users SET name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?`,
    [name, phone, req.user.id]
  );

  const updated = db.get(`SELECT id, name, email, phone, role, created_at FROM users WHERE id = ?`, [req.user.id]);
  return res.json({ message: 'Profile updated successfully.', user: updated });
});

// Secure Password Change (verifies current bcrypt password, re-hashes with bcrypt, clears other sessions)
router.post('/change-password', requireAuth, authLimiter, (req, res) => {
  const currentPassword = String(req.body?.current_password || '');
  const newPassword = String(req.body?.new_password || '');

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Please provide both your current password and new password.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
  }

  const user = db.get(`SELECT id, password_hash FROM users WHERE id = ?`, [req.user.id]);
  if (!user || !verifyPassword(currentPassword, user.password_hash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }

  db.run(`UPDATE users SET password_hash = ?, must_change_password = 0, updated_at = datetime('now') WHERE id = ?`, [
    hashPassword(newPassword),
    req.user.id
  ]);
  destroyOtherSessions(req, req.user.id);

  return res.json({ message: 'Password updated securely with bcrypt. All other active sessions have been signed out.' });
});

module.exports = router;
