const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const db = require('../db/database');
const env = require('../config/env');
const { requireAdmin, hashPassword } = require('../middleware/auth');
const {
  ALLOWED_CATEGORIES,
  cleanString,
  isValidEmail,
  isSafeUrl,
  slugify
} = require('../middleware/validate');

const router = express.Router();

// Protect every admin API route
router.use(requireAdmin);

function ensureUniqueSlug(table, baseSlug, excludeId = null) {
  let candidate = slugify(baseSlug);
  let suffix = 1;
  while (true) {
    const existing = excludeId
      ? db.get(`SELECT id FROM ${table} WHERE slug = ? AND id != ?`, [candidate, excludeId])
      : db.get(`SELECT id FROM ${table} WHERE slug = ?`, [candidate]);
    if (!existing) return candidate;
    suffix += 1;
    candidate = `${slugify(baseSlug)}-${suffix}`;
  }
}

// Dashboard Overview Stats
router.get('/stats', (_req, res) => {
  const products = db.get(`SELECT COUNT(*) AS total FROM products`).total;
  const featuredProducts = db.get(`SELECT COUNT(*) AS total FROM products WHERE featured = 1`).total;
  const inStockProducts = db.get(`SELECT COUNT(*) AS total FROM products WHERE in_stock = 1`).total;
  const blogs = db.get(`SELECT COUNT(*) AS total FROM blogs`).total;
  const publishedBlogs = db.get(`SELECT COUNT(*) AS total FROM blogs WHERE published = 1`).total;
  const users = db.get(`SELECT COUNT(*) AS total FROM users`).total;
  const customers = db.get(`SELECT COUNT(*) AS total FROM users WHERE role = 'user'`).total;
  const enquiries = db.get(`SELECT COUNT(*) AS total FROM enquiries`).total;
  const newEnquiries = db.get(`SELECT COUNT(*) AS total FROM enquiries WHERE status = 'new'`).total;
  const orders = db.get(`SELECT COUNT(*) AS total FROM orders`).total;
  const pendingOrders = db.get(`SELECT COUNT(*) AS total FROM orders WHERE status = 'pending'`).total;
  const orderValueRow = db.get(`SELECT COALESCE(SUM(total_estimate), 0) AS total FROM orders WHERE status != 'cancelled'`);
  const orderValue = orderValueRow ? orderValueRow.total : 0;

  const recentEnquiries = db.all(
    `SELECT id, name, email, subject, product_name, status, created_at FROM enquiries ORDER BY id DESC LIMIT 5`
  );
  const recentOrders = db.all(
    `SELECT id, order_number, customer_name, product_name, quantity, total_estimate, status, created_at FROM orders ORDER BY id DESC LIMIT 5`
  );
  const categoryBreakdown = db.all(
    `SELECT category, COUNT(*) AS count FROM products GROUP BY category ORDER BY count DESC`
  );

  const settingsRows = db.all(`SELECT key, value FROM settings`);
  const settings = Object.fromEntries(settingsRows.map((r) => [r.key, r.value]));

  res.json({
    stats: {
      products,
      featuredProducts,
      inStockProducts,
      blogs,
      publishedBlogs,
      users,
      customers,
      enquiries,
      newEnquiries,
      orders,
      pendingOrders,
      orderValue
    },
    recentEnquiries,
    recentOrders,
    categoryBreakdown,
    settings
  });
});

// Upload image (base64 JSON payload saved to persistent UPLOAD_DIR)
router.post('/upload', (req, res) => {
  const dataUrl = String(req.body?.image || '');
  const match = dataUrl.match(/^data:(image\/(png|jpeg|jpg|webp));base64,(.+)$/);
  if (!match) {
    return res.status(400).json({ error: 'Invalid image payload. Please upload a PNG, JPG, or WEBP image.' });
  }
  const extMap = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/webp': '.webp' };
  const ext = extMap[match[1]] || '.jpg';
  const buffer = Buffer.from(match[3], 'base64');
  if (buffer.length > 4 * 1024 * 1024) {
    return res.status(400).json({ error: 'Image size must be under 4 MB.' });
  }
  fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });
  const filename = `ss-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  fs.writeFileSync(path.join(env.UPLOAD_DIR, filename), buffer);
  return res.status(201).json({ url: `/uploads/${filename}` });
});

// Update indicative gold rates & showroom settings
router.put('/settings', (req, res) => {
  const allowedKeys = [
    'rate_24k',
    'rate_22k',
    'rate_18k',
    'showroom_phone',
    'showroom_whatsapp',
    'showroom_email',
    'showroom_address',
    'showroom_hours'
  ];

  db.transaction(() => {
    for (const key of allowedKeys) {
      if (req.body?.[key] !== undefined) {
        const val = cleanString(req.body[key], 300);
        if (key.startsWith('rate_')) {
          const num = Number(val);
          if (!Number.isFinite(num) || num <= 0) continue;
          db.run(
            `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
            [key, String(Math.round(num))],
            { persist: false }
          );
        } else {
          db.run(
            `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
             ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
            [key, val],
            { persist: false }
          );
        }
      }
    }
    db.run(
      `INSERT INTO settings (key, value, updated_at) VALUES ('rate_updated_at', ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
      [new Date().toISOString()],
      { persist: false }
    );
  });

  const settingsRows = db.all(`SELECT key, value FROM settings`);
  res.json({
    message: 'Showroom settings and gold rates updated successfully.',
    settings: Object.fromEntries(settingsRows.map((r) => [r.key, r.value]))
  });
});

/* ---------------- PRODUCTS CRUD ---------------- */
router.get('/products', (_req, res) => {
  const products = db.all(`SELECT * FROM products ORDER BY id DESC`);
  res.json({ products });
});

router.post('/products', (req, res) => {
  const name = cleanString(req.body?.name, 140);
  const category = cleanString(req.body?.category, 40).toLowerCase();
  const purity = cleanString(req.body?.purity, 40) || '22K (916)';
  const weightGrams = Number(req.body?.weight_grams) || 0;
  const priceEstimate = Number(req.body?.price_estimate) || 0;
  const makingStyle = cleanString(req.body?.making_style, 80) || 'Antique Handcrafted';
  const sku = cleanString(req.body?.sku, 50) || `SS-${category.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`;
  const shortDescription = cleanString(req.body?.short_description, 320);
  const description = cleanString(req.body?.description, 5000);
  const imageUrl = cleanString(req.body?.image_url, 500);
  const imageAlt = cleanString(req.body?.image_alt, 200) || `${name} 22K gold jewellery by SaiSwarna Jewellers`;
  const galleryRaw = Array.isArray(req.body?.gallery_images)
    ? req.body.gallery_images.filter((u) => isSafeUrl(u)).slice(0, 8)
    : [];
  if (!galleryRaw.length && isSafeUrl(imageUrl)) galleryRaw.push(imageUrl);
  const galleryJson = JSON.stringify(galleryRaw);
  const badge = cleanString(req.body?.badge, 40);
  const featured = req.body?.featured ? 1 : 0;
  const inStock = req.body?.in_stock === false || req.body?.in_stock === 0 || req.body?.in_stock === '0' ? 0 : 1;
  const metaTitle = cleanString(req.body?.meta_title, 160) || `${name} | SaiSwarna Jewellers`;
  const metaDescription = cleanString(req.body?.meta_description, 320) || shortDescription;

  if (name.length < 3) return res.status(400).json({ error: 'Product name must be at least 3 characters.' });
  if (!ALLOWED_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Invalid category. SaiSwarna exclusively carries gold necklaces, chains, earrings, bangles, rings, mangalsutra, and bridal jewellery.' });
  }
  if (!shortDescription) return res.status(400).json({ error: 'Short description is required.' });
  if (!isSafeUrl(imageUrl)) return res.status(400).json({ error: 'Please provide a valid image URL or upload an image.' });

  const slug = ensureUniqueSlug('products', req.body?.slug || name);
  const dupSku = db.get(`SELECT id FROM products WHERE sku = ?`, [sku]);
  const finalSku = dupSku ? `${sku}-${crypto.randomBytes(2).toString('hex').toUpperCase()}` : sku;

  const result = db.run(
    `INSERT INTO products (
      name, slug, category, purity, weight_grams, price_estimate, making_style, sku,
      short_description, description, image_url, image_alt, gallery_images, badge, featured, in_stock,
      meta_title, meta_description
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      name, slug, category, purity, weightGrams, priceEstimate, makingStyle, finalSku,
      shortDescription, description || shortDescription, imageUrl, imageAlt, galleryJson, badge,
      featured, inStock, metaTitle, metaDescription
    ]
  );

  const product = db.get(`SELECT * FROM products WHERE id = ?`, [result.lastInsertRowid]);
  res.status(201).json({ message: 'Gold jewellery piece added successfully.', product });
});

router.put('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.get(`SELECT * FROM products WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Product not found.' });

  const name = cleanString(req.body?.name, 140) || existing.name;
  const category = cleanString(req.body?.category, 40).toLowerCase() || existing.category;
  if (!ALLOWED_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Invalid gold jewellery category.' });
  }

  const purity = cleanString(req.body?.purity, 40) || existing.purity;
  const weightGrams = req.body?.weight_grams !== undefined ? Number(req.body.weight_grams) : existing.weight_grams;
  const priceEstimate = req.body?.price_estimate !== undefined ? Number(req.body.price_estimate) : existing.price_estimate;
  const makingStyle = cleanString(req.body?.making_style, 80) || existing.making_style;
  const sku = cleanString(req.body?.sku, 50) || existing.sku;
  const shortDescription = cleanString(req.body?.short_description, 320) || existing.short_description;
  const description = cleanString(req.body?.description, 5000) || existing.description;
  const imageUrl = req.body?.image_url !== undefined ? cleanString(req.body.image_url, 500) : existing.image_url;
  const imageAlt = cleanString(req.body?.image_alt, 200) || existing.image_alt;
  const galleryJson = Array.isArray(req.body?.gallery_images)
    ? JSON.stringify(req.body.gallery_images.filter((u) => isSafeUrl(u)).slice(0, 8))
    : (existing.gallery_images || JSON.stringify([imageUrl]));
  const badge = req.body?.badge !== undefined ? cleanString(req.body.badge, 40) : existing.badge;
  const featured = req.body?.featured !== undefined ? (req.body.featured ? 1 : 0) : existing.featured;
  const inStock = req.body?.in_stock !== undefined ? (req.body.in_stock ? 1 : 0) : existing.in_stock;
  const metaTitle = cleanString(req.body?.meta_title, 160) || `${name} | SaiSwarna Jewellers`;
  const metaDescription = cleanString(req.body?.meta_description, 320) || shortDescription;

  if (!isSafeUrl(imageUrl)) return res.status(400).json({ error: 'Invalid image URL.' });

  const slug = req.body?.slug ? ensureUniqueSlug('products', req.body.slug, id) : existing.slug;

  db.run(
    `UPDATE products SET
      name = ?, slug = ?, category = ?, purity = ?, weight_grams = ?, price_estimate = ?,
      making_style = ?, sku = ?, short_description = ?, description = ?, image_url = ?,
      image_alt = ?, gallery_images = ?, badge = ?, featured = ?, in_stock = ?, meta_title = ?, meta_description = ?,
      updated_at = datetime('now')
     WHERE id = ?`,
    [
      name, slug, category, purity, weightGrams, priceEstimate, makingStyle, sku,
      shortDescription, description, imageUrl, imageAlt, galleryJson, badge, featured, inStock,
      metaTitle, metaDescription, id
    ]
  );

  const product = db.get(`SELECT * FROM products WHERE id = ?`, [id]);
  res.json({ message: 'Product updated successfully.', product });
});

router.delete('/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const resInfo = db.run(`DELETE FROM products WHERE id = ?`, [id]);
  if (!resInfo.changes) return res.status(404).json({ error: 'Product not found.' });
  res.json({ message: 'Product deleted successfully.' });
});

// Quick inline Price & Stock update
router.patch('/products/:id/quick', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.get(`SELECT * FROM products WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Product not found.' });

  const price = req.body?.price_estimate !== undefined ? Number(req.body.price_estimate) : existing.price_estimate;
  const inStock = req.body?.in_stock !== undefined ? (req.body.in_stock ? 1 : 0) : existing.in_stock;
  if (!Number.isFinite(price) || price <= 0) {
    return res.status(400).json({ error: 'Please enter a valid positive gold price estimate.' });
  }

  db.run(`UPDATE products SET price_estimate = ?, in_stock = ?, updated_at = datetime('now') WHERE id = ?`, [
    Math.round(price),
    inStock,
    id
  ]);

  const product = db.get(`SELECT * FROM products WHERE id = ?`, [id]);
  res.json({ message: 'Price & stock updated.', product });
});

/* ---------------- CUSTOMER ORDERS CRUD ---------------- */
const ALLOWED_ORDER_STATUSES = ['pending', 'confirmed', 'crafting', 'ready', 'delivered', 'cancelled'];

router.get('/orders', (req, res) => {
  const status = cleanString(req.query.status, 30);
  const orders = status && status !== 'all' && ALLOWED_ORDER_STATUSES.includes(status)
    ? db.all(`SELECT * FROM orders WHERE status = ? ORDER BY id DESC`, [status])
    : db.all(`SELECT * FROM orders ORDER BY id DESC`);
  res.json({ orders });
});

router.post('/orders', (req, res) => {
  const customerName = cleanString(req.body?.customer_name, 100);
  const customerEmail = cleanString(req.body?.customer_email, 160).toLowerCase();
  const customerPhone = cleanString(req.body?.customer_phone, 30);
  const productId = req.body?.product_id ? Number(req.body.product_id) : null;
  let productName = cleanString(req.body?.product_name, 180);
  let purity = cleanString(req.body?.purity, 40) || '22K (916)';
  const quantity = Math.min(Math.max(parseInt(req.body?.quantity, 10) || 1, 1), 50);
  let weightGrams = Number(req.body?.weight_grams) || 0;
  let totalEstimate = Number(req.body?.total_estimate) || 0;
  const status = ALLOWED_ORDER_STATUSES.includes(req.body?.status) ? req.body.status : 'pending';
  const shippingAddress = cleanString(req.body?.shipping_address, 400);
  const notes = cleanString(req.body?.notes, 1000);

  if (customerName.length < 2) return res.status(400).json({ error: 'Customer name is required.' });
  if (!isValidEmail(customerEmail)) return res.status(400).json({ error: 'Valid customer email is required.' });

  if (productId) {
    const prod = db.get(`SELECT * FROM products WHERE id = ?`, [productId]);
    if (prod) {
      productName = prod.name;
      purity = prod.purity;
      if (!weightGrams) weightGrams = Math.round(prod.weight_grams * quantity * 100) / 100;
      if (!totalEstimate) totalEstimate = Math.round(prod.price_estimate * quantity);
    }
  }
  if (!productName) return res.status(400).json({ error: 'Please select or enter a jewellery item name.' });

  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const orderNumber = `SS-${stamp}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

  const result = db.run(
    `INSERT INTO orders (
      order_number, customer_name, customer_email, customer_phone, product_id, product_name,
      quantity, purity, weight_grams, total_estimate, status, shipping_address, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      orderNumber, customerName, customerEmail, customerPhone, productId, productName,
      quantity, purity, weightGrams, Math.round(totalEstimate), status, shippingAddress, notes
    ]
  );

  const order = db.get(`SELECT * FROM orders WHERE id = ?`, [result.lastInsertRowid]);
  res.status(201).json({ message: 'Customer order recorded.', order });
});

router.put('/orders/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.get(`SELECT * FROM orders WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Order not found.' });

  const status = ALLOWED_ORDER_STATUSES.includes(req.body?.status) ? req.body.status : existing.status;
  const notes = req.body?.notes !== undefined ? cleanString(req.body.notes, 1000) : existing.notes;
  const shippingAddress = req.body?.shipping_address !== undefined ? cleanString(req.body.shipping_address, 400) : existing.shipping_address;
  const totalEstimate = req.body?.total_estimate !== undefined ? Math.round(Number(req.body.total_estimate) || existing.total_estimate) : existing.total_estimate;

  db.run(
    `UPDATE orders SET status = ?, notes = ?, shipping_address = ?, total_estimate = ?, updated_at = datetime('now') WHERE id = ?`,
    [status, notes, shippingAddress, totalEstimate, id]
  );

  const order = db.get(`SELECT * FROM orders WHERE id = ?`, [id]);
  res.json({ message: 'Order updated successfully.', order });
});

router.delete('/orders/:id', (req, res) => {
  const id = Number(req.params.id);
  const resInfo = db.run(`DELETE FROM orders WHERE id = ?`, [id]);
  if (!resInfo.changes) return res.status(404).json({ error: 'Order not found.' });
  res.json({ message: 'Order deleted successfully.' });
});

/* ---------------- BLOGS CRUD ---------------- */
router.get('/blogs', (_req, res) => {
  const blogs = db.all(`SELECT * FROM blogs ORDER BY id DESC`);
  res.json({ blogs });
});

router.post('/blogs', (req, res) => {
  const title = cleanString(req.body?.title, 180);
  const category = cleanString(req.body?.category, 60) || 'Gold Guide';
  const excerpt = cleanString(req.body?.excerpt, 400);
  const content = String(req.body?.content || '').trim().slice(0, 30000);
  const author = cleanString(req.body?.author, 100) || 'SaiSwarna Editorial';
  const readTime = cleanString(req.body?.read_time, 30) || '5 min read';
  const imageUrl = cleanString(req.body?.image_url, 500) || '/images/prod-lakshmi-haar.webp';
  const imageAlt = cleanString(req.body?.image_alt, 200) || title;
  const metaTitle = cleanString(req.body?.meta_title, 160) || `${title} | SaiSwarna Jewellers`;
  const metaDescription = cleanString(req.body?.meta_description, 320) || excerpt;
  const metaKeywords = cleanString(req.body?.meta_keywords, 300);
  const published = req.body?.published === false || req.body?.published === 0 || req.body?.published === '0' ? 0 : 1;

  if (title.length < 5) return res.status(400).json({ error: 'Blog title must be at least 5 characters.' });
  if (excerpt.length < 15) return res.status(400).json({ error: 'Please write a concise blog excerpt.' });
  if (content.length < 30) return res.status(400).json({ error: 'Blog content must be at least 30 characters.' });
  if (!isSafeUrl(imageUrl)) return res.status(400).json({ error: 'Invalid featured image URL.' });

  const slug = ensureUniqueSlug('blogs', req.body?.slug || title);
  const result = db.run(
    `INSERT INTO blogs (
      title, slug, category, excerpt, content, author, read_time, image_url, image_alt,
      meta_title, meta_description, meta_keywords, published
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [title, slug, category, excerpt, content, author, readTime, imageUrl, imageAlt, metaTitle, metaDescription, metaKeywords, published]
  );

  const blog = db.get(`SELECT * FROM blogs WHERE id = ?`, [result.lastInsertRowid]);
  res.status(201).json({ message: 'Blog article published successfully.', blog });
});

router.put('/blogs/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.get(`SELECT * FROM blogs WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Blog article not found.' });

  const title = cleanString(req.body?.title, 180) || existing.title;
  const category = cleanString(req.body?.category, 60) || existing.category;
  const excerpt = cleanString(req.body?.excerpt, 400) || existing.excerpt;
  const content = req.body?.content !== undefined ? String(req.body.content).trim().slice(0, 30000) : existing.content;
  const author = cleanString(req.body?.author, 100) || existing.author;
  const readTime = cleanString(req.body?.read_time, 30) || existing.read_time;
  const imageUrl = req.body?.image_url !== undefined ? cleanString(req.body.image_url, 500) : existing.image_url;
  const imageAlt = cleanString(req.body?.image_alt, 200) || existing.image_alt;
  const metaTitle = cleanString(req.body?.meta_title, 160) || `${title} | SaiSwarna Jewellers`;
  const metaDescription = cleanString(req.body?.meta_description, 320) || excerpt;
  const metaKeywords = req.body?.meta_keywords !== undefined ? cleanString(req.body.meta_keywords, 300) : existing.meta_keywords;
  const published = req.body?.published !== undefined ? (req.body.published ? 1 : 0) : existing.published;
  const slug = req.body?.slug ? ensureUniqueSlug('blogs', req.body.slug, id) : existing.slug;

  if (!isSafeUrl(imageUrl)) return res.status(400).json({ error: 'Invalid featured image URL.' });

  db.run(
    `UPDATE blogs SET
      title = ?, slug = ?, category = ?, excerpt = ?, content = ?, author = ?, read_time = ?,
      image_url = ?, image_alt = ?, meta_title = ?, meta_description = ?, meta_keywords = ?,
      published = ?, updated_at = datetime('now')
     WHERE id = ?`,
    [title, slug, category, excerpt, content, author, readTime, imageUrl, imageAlt, metaTitle, metaDescription, metaKeywords, published, id]
  );

  const blog = db.get(`SELECT * FROM blogs WHERE id = ?`, [id]);
  res.json({ message: 'Blog article updated successfully.', blog });
});

router.delete('/blogs/:id', (req, res) => {
  const id = Number(req.params.id);
  const resInfo = db.run(`DELETE FROM blogs WHERE id = ?`, [id]);
  if (!resInfo.changes) return res.status(404).json({ error: 'Blog article not found.' });
  res.json({ message: 'Blog article deleted successfully.' });
});

/* ---------------- USERS MANAGEMENT ---------------- */
router.get('/users', (_req, res) => {
  const users = db.all(
    `SELECT u.id, u.name, u.email, u.phone, u.role, u.is_active, u.created_at,
            (SELECT COUNT(*) FROM enquiries e WHERE e.user_id = u.id OR LOWER(e.email) = LOWER(u.email)) AS enquiry_count,
            (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id OR LOWER(o.customer_email) = LOWER(u.email)) AS order_count
     FROM users u
     ORDER BY u.id DESC`
  );
  res.json({ users });
});

router.put('/users/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.get(`SELECT * FROM users WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'User not found.' });

  const name = cleanString(req.body?.name, 100) || existing.name;
  const email = req.body?.email !== undefined ? cleanString(req.body.email, 160).toLowerCase() : existing.email;
  const phone = req.body?.phone !== undefined ? cleanString(req.body.phone, 30) : existing.phone;
  const role = req.body?.role === 'admin' || req.body?.role === 'user' ? req.body.role : existing.role;
  const isActive = req.body?.is_active !== undefined ? (req.body.is_active ? 1 : 0) : existing.is_active;

  if (!isValidEmail(email)) return res.status(400).json({ error: 'Please provide a valid email address.' });
  const dupEmail = db.get(`SELECT id FROM users WHERE LOWER(email) = ? AND id != ?`, [email, id]);
  if (dupEmail) return res.status(409).json({ error: 'Another user already uses that email address.' });

  // Prevent self-demotion or self-deactivation
  if (id === req.user.id && (role !== 'admin' || !isActive)) {
    return res.status(400).json({ error: 'You cannot deactivate or revoke admin role from your own active account.' });
  }

  db.run(
    `UPDATE users SET name = ?, email = ?, phone = ?, role = ?, is_active = ?, updated_at = datetime('now') WHERE id = ?`,
    [name, email, phone, role, isActive, id]
  );

  if (req.body?.password && String(req.body.password).length >= 6) {
    db.run(`UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`, [
      hashPassword(req.body.password),
      id
    ]);
  }

  if (!isActive) {
    db.run(`DELETE FROM sessions WHERE user_id = ?`, [id]);
  }

  const updated = db.get(`SELECT id, name, email, phone, role, is_active, created_at FROM users WHERE id = ?`, [id]);
  res.json({ message: 'User account updated.', user: updated });
});

router.post('/users', (req, res) => {
  const name = cleanString(req.body?.name, 100);
  const email = cleanString(req.body?.email, 160).toLowerCase();
  const phone = cleanString(req.body?.phone, 30);
  const password = String(req.body?.password || '');
  const role = req.body?.role === 'admin' ? 'admin' : 'user';

  if (name.length < 2) return res.status(400).json({ error: 'Name is required.' });
  if (!isValidEmail(email)) return res.status(400).json({ error: 'Valid email is required.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

  const exists = db.get(`SELECT id FROM users WHERE LOWER(email) = ?`, [email]);
  if (exists) return res.status(409).json({ error: 'Email already exists.' });

  const result = db.run(
    `INSERT INTO users (name, email, phone, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1)`,
    [name, email, phone, hashPassword(password), role]
  );
  const user = db.get(`SELECT id, name, email, phone, role, is_active, created_at FROM users WHERE id = ?`, [
    result.lastInsertRowid
  ]);
  res.status(201).json({ message: 'User created successfully.', user });
});

router.delete('/users/:id', (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user.id) {
    return res.status(400).json({ error: 'You cannot delete your own active admin account.' });
  }
  const resInfo = db.run(`DELETE FROM users WHERE id = ?`, [id]);
  if (!resInfo.changes) return res.status(404).json({ error: 'User not found.' });
  res.json({ message: 'User deleted successfully.' });
});

/* ---------------- ENQUIRIES MANAGEMENT ---------------- */
router.get('/enquiries', (req, res) => {
  const status = cleanString(req.query.status, 30);
  const enquiries = status && status !== 'all'
    ? db.all(`SELECT * FROM enquiries WHERE status = ? ORDER BY id DESC`, [status])
    : db.all(`SELECT * FROM enquiries ORDER BY id DESC`);
  res.json({ enquiries });
});

router.put('/enquiries/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.get(`SELECT * FROM enquiries WHERE id = ?`, [id]);
  if (!existing) return res.status(404).json({ error: 'Enquiry not found.' });

  const allowedStatuses = ['new', 'in_progress', 'resolved', 'closed'];
  const status = allowedStatuses.includes(req.body?.status) ? req.body.status : existing.status;
  const adminNotes = req.body?.admin_notes !== undefined ? cleanString(req.body.admin_notes, 1500) : existing.admin_notes;

  db.run(
    `UPDATE enquiries SET status = ?, admin_notes = ?, updated_at = datetime('now') WHERE id = ?`,
    [status, adminNotes, id]
  );

  const updated = db.get(`SELECT * FROM enquiries WHERE id = ?`, [id]);
  res.json({ message: 'Enquiry updated.', enquiry: updated });
});

router.delete('/enquiries/:id', (req, res) => {
  const id = Number(req.params.id);
  const resInfo = db.run(`DELETE FROM enquiries WHERE id = ?`, [id]);
  if (!resInfo.changes) return res.status(404).json({ error: 'Enquiry not found.' });
  res.json({ message: 'Enquiry deleted successfully.' });
});

module.exports = router;
