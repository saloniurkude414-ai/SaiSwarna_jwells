const crypto = require('crypto');
const express = require('express');
const db = require('../db/database');
const { requireAuth } = require('../middleware/auth');
const { cleanString, isValidEmail, createRateLimiter } = require('../middleware/validate');

const router = express.Router();
const orderLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 15, message: 'Too many order requests. Please wait a few minutes.' });

function makeOrderNumber() {
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SS-${stamp}-${rand}`;
}

// Create a gold jewellery order / showroom reservation
router.post('/', orderLimiter, (req, res) => {
  const productId = Number(req.body?.product_id);
  const quantity = Math.min(Math.max(parseInt(req.body?.quantity, 10) || 1, 1), 20);
  const customerName = cleanString(req.body?.customer_name || req.user?.name, 100);
  const customerEmail = cleanString(req.body?.customer_email || req.user?.email, 160).toLowerCase();
  const customerPhone = cleanString(req.body?.customer_phone || req.user?.phone, 30);
  const shippingAddress = cleanString(req.body?.shipping_address, 400);
  const notes = cleanString(req.body?.notes, 1000);

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: 'Please select a valid gold jewellery item.' });
  }
  const product = db.get(`SELECT * FROM products WHERE id = ?`, [productId]);
  if (!product) {
    return res.status(404).json({ error: 'Selected gold jewellery piece was not found.' });
  }
  if (customerName.length < 2) {
    return res.status(400).json({ error: 'Please enter your full name.' });
  }
  if (!isValidEmail(customerEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  // Server-authoritative total estimate so clients cannot manipulate prices
  const totalEstimate = Math.round(Number(product.price_estimate || 0) * quantity);
  const weightTotal = Math.round(Number(product.weight_grams || 0) * quantity * 100) / 100;
  const orderNumber = makeOrderNumber();
  const userId = req.user ? req.user.id : null;

  const result = db.run(
    `INSERT INTO orders (
      order_number, user_id, customer_name, customer_email, customer_phone,
      product_id, product_name, quantity, purity, weight_grams, total_estimate,
      status, shipping_address, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
    [
      orderNumber, userId, customerName, customerEmail, customerPhone,
      product.id, product.name, quantity, product.purity, weightTotal, totalEstimate,
      shippingAddress, notes
    ]
  );

  const order = db.get(`SELECT * FROM orders WHERE id = ?`, [result.lastInsertRowid]);
  return res.status(201).json({
    message: `Order request ${orderNumber} received. Our showroom concierge will confirm final live gold rate billing shortly.`,
    order
  });
});

// Logged-in customer's own orders
router.get('/my', requireAuth, (req, res) => {
  const orders = db.all(
    `SELECT id, order_number, product_name, quantity, purity, weight_grams, total_estimate, status, created_at
     FROM orders
     WHERE user_id = ? OR LOWER(customer_email) = ?
     ORDER BY id DESC`,
    [req.user.id, req.user.email.toLowerCase()]
  );
  res.json({ orders });
});

module.exports = router;
