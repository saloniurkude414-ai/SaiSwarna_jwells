const express = require('express');
const db = require('../db/database');
const { cleanString } = require('../middleware/validate');

const router = express.Router();

router.get('/', (req, res) => {
  const category = cleanString(req.query.category, 60);
  const q = cleanString(req.query.q, 120);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);

  const where = [`published = 1`];
  const params = [];

  if (category && category !== 'all') {
    where.push(`category = ?`);
    params.push(category);
  }
  if (q) {
    const like = `%${q}%`;
    where.push(`(title LIKE ? OR excerpt LIKE ? OR content LIKE ? OR meta_keywords LIKE ?)`);
    params.push(like, like, like, like);
  }

  const blogs = db.all(
    `SELECT id, title, slug, category, excerpt, author, read_time, image_url, image_alt,
            meta_title, meta_description, meta_keywords, published, created_at, updated_at
     FROM blogs
     WHERE ${where.join(' AND ')}
     ORDER BY id DESC
     LIMIT ?`,
    [...params, limit]
  );

  const categories = db
    .all(`SELECT DISTINCT category FROM blogs WHERE published = 1 ORDER BY category ASC`)
    .map((r) => r.category);

  res.json({ blogs, categories, total: blogs.length });
});

router.get('/:slug', (req, res) => {
  const slug = cleanString(req.params.slug, 200);
  const blog = db.get(`SELECT * FROM blogs WHERE slug = ? AND published = 1`, [slug]);
  if (!blog) {
    return res.status(404).json({ error: 'Article not found.' });
  }

  const recent = db.all(
    `SELECT id, title, slug, category, excerpt, read_time, image_url, image_alt, created_at
     FROM blogs
     WHERE published = 1 AND id != ?
     ORDER BY id DESC
     LIMIT 3`,
    [blog.id]
  );

  res.json({ blog, recent });
});

module.exports = router;
