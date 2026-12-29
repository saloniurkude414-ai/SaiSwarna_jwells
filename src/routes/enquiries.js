const express = require('express');
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { cleanString, isValidEmail, createRateLimiter } = require('../middleware/validate');

const router = express.Router();
const enquiryLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20, message: 'Too many enquiries sent. Please wait a few minutes or call our showroom.' });

router.post('/', enquiryLimiter, (req, res) => {
  const name = cleanString(req.body?.name, 100);
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const phone = cleanString(req.body?.phone, 30);
  const subject = cleanString(req.body?.subject, 160) || 'Gold Jewellery Enquiry';
  const message = cleanString(req.body?.message, 2500);
  const productIdRaw = req.body?.product_id ? Number(req.body.product_id) : null;
  let productName = cleanString(req.body?.product_name, 180);

  if (name.length < 2) {
    return res.status(400).json({ error: 'Please enter your name.' });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (message.length < 10) {
    return res.status(400).json({ error: 'Please include a short message (at least 10 characters) so our gold specialists can assist you.' });
  }

  let validProductId = null;
  if (productIdRaw && Number.isInteger(productIdRaw)) {
    const prod = db.get(`SELECT id, name FROM products WHERE id = ?`, [productIdRaw]);
    if (prod) {
      validProductId = prod.id;
      productName = prod.name;
    }
  }

  const userId = req.user ? req.user.id : null;
  const result = db.run(
    `INSERT INTO enquiries (name, email, phone, subject, product_id, product_name, message, status, user_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?)`,
    [name, email, phone, subject, validProductId, productName, message, userId]
  );

  return res.status(201).json({
    message: 'Thank you for your enquiry. A SaiSwarna gold specialist will connect with you shortly.',
    enquiry_id: result.lastInsertRowid
  });
});

router.get('/my', requireAuth, (req, res) => {
  const enquiries = db.all(
    `SELECT id, subject, product_name, message, status, created_at
     FROM enquiries
     WHERE user_id = ? OR LOWER(email) = ?
     ORDER BY id DESC`,
    [req.user.id, req.user.email.toLowerCase()]
  );
  res.json({ enquiries });
});

module.exports = router;
