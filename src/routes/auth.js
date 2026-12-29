const express = require('express');
const db = require('../db/database');
const { hashPassword, verifyPassword, createSession, destroySession, requireAuth } = require('../middleware/auth');
const { cleanString, isValidEmail, createRateLimiter } = require('../middleware/validate');

const router = express.Router();
const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 25, message: 'Too many authentication attempts. Please wait a few minutes.' });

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

  createSession(res, user.id);

  return res.json({
    message: 'Signed in successfully.',
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      created_at: user.created_at
    }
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

module.exports = router;
