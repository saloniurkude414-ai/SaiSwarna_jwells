const express = require('express');
const db = require('../db/database');
const { ALLOWED_CATEGORIES, CATEGORY_LABELS, cleanString } = require('../middleware/validate');

const router = express.Router();

function formatProduct(p) {
  if (!p) return p;
  let gallery = [];
  if (p.gallery_images) {
    try {
      const parsed = typeof p.gallery_images === 'string' ? JSON.parse(p.gallery_images) : p.gallery_images;
      if (Array.isArray(parsed)) gallery = parsed.filter(Boolean);
    } catch {
      gallery = [];
    }
  }
  if (!gallery.length && p.image_url) gallery = [p.image_url];
  return { ...p, gallery_images: gallery };
}

router.get('/categories', (_req, res) => {
  const counts = db.all(`SELECT category, COUNT(*) AS count FROM products GROUP BY category`);
  const countMap = Object.fromEntries(counts.map((c) => [c.category, c.count]));
  const categories = ALLOWED_CATEGORIES.map((key) => ({
    key,
    label: CATEGORY_LABELS[key],
    count: countMap[key] || 0
  }));
  res.json({ categories });
});

router.get('/', (req, res) => {
  const category = cleanString(req.query.category, 40).toLowerCase();
  const purity = cleanString(req.query.purity, 30);
  const q = cleanString(req.query.q, 120);
  const featured = req.query.featured;
  const sort = cleanString(req.query.sort, 30);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 100);

  const where = [];
  const params = [];

  if (category && category !== 'all' && ALLOWED_CATEGORIES.includes(category)) {
    where.push(`category = ?`);
    params.push(category);
  }
  if (purity && purity !== 'all') {
    where.push(`purity = ?`);
    params.push(purity);
  }
  if (featured === '1' || featured === 'true') {
    where.push(`featured = 1`);
  }
  if (q) {
    const like = `%${q}%`;
    where.push(`(name LIKE ? OR short_description LIKE ? OR making_style LIKE ? OR category LIKE ? OR sku LIKE ?)`);
    params.push(like, like, like, like, like);
  }

  let orderBy = 'featured DESC, id DESC';
  switch (sort) {
    case 'price_asc':
      orderBy = 'price_estimate ASC';
      break;
    case 'price_desc':
      orderBy = 'price_estimate DESC';
      break;
    case 'weight_asc':
      orderBy = 'weight_grams ASC';
      break;
    case 'weight_desc':
      orderBy = 'weight_grams DESC';
      break;
    case 'newest':
      orderBy = 'id DESC';
      break;
    case 'name_asc':
      orderBy = 'name ASC';
      break;
    default:
      orderBy = 'featured DESC, id ASC';
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const products = db.all(
    `SELECT * FROM products ${whereSql} ORDER BY ${orderBy} LIMIT ?`,
    [...params, limit]
  ).map(formatProduct);

  res.json({ products, total: products.length });
});

router.get('/:identifier', (req, res) => {
  const idOrSlug = cleanString(req.params.identifier, 160);
  const isNumeric = /^\d+$/.test(idOrSlug);
  const product = isNumeric
    ? db.get(`SELECT * FROM products WHERE id = ?`, [Number(idOrSlug)])
    : db.get(`SELECT * FROM products WHERE slug = ?`, [idOrSlug]);

  if (!product) {
    return res.status(404).json({ error: 'Gold jewellery piece not found.' });
  }

  const related = db.all(
    `SELECT id, name, slug, category, purity, weight_grams, price_estimate, image_url, image_alt, badge
     FROM products
     WHERE category = ? AND id != ?
     ORDER BY featured DESC, id ASC
     LIMIT 3`,
    [product.category, product.id]
  ).map(formatProduct);

  res.json({ product: formatProduct(product), related });
});

module.exports = router;
