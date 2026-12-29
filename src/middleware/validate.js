const crypto = require('crypto');

const ALLOWED_CATEGORIES = [
  'necklaces',
  'chains',
  'earrings',
  'bangles',
  'rings',
  'mangalsutra',
  'bridal'
];

const CATEGORY_LABELS = {
  necklaces: 'Gold Necklaces',
  chains: 'Gold Chains',
  earrings: 'Gold Earrings',
  bangles: 'Gold Bangles',
  rings: 'Gold Rings',
  mangalsutra: 'Gold Mangalsutra',
  bridal: 'Bridal Gold Jewellery'
};

function cleanString(value, maxLength = 500) {
  if (value === null || value === undefined) return '';
  return String(value).trim().replace(/\0/g, '').slice(0, maxLength);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

function isSafeUrl(url) {
  if (!url) return false;
  const trimmed = String(url).trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || `item-${crypto.randomBytes(3).toString('hex')}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripForbiddenJewelleryCheck(text) {
  // Helper left intentionally non-destructive; catalog strictly enforces gold categories only.
  return cleanString(text, 20000);
}

// Simple in-memory rate limiter for auth & enquiry endpoints
function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 30, message = 'Too many requests. Please try again shortly.' } = {}) {
  const hits = new Map();

  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now > entry.resetAt) hits.delete(key);
    }
  }, Math.min(windowMs, 5 * 60 * 1000)).unref();

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${req.baseUrl}:${req.path}:${ip}`;
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now > record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    record.count += 1;
    if (record.count > max) {
      return res.status(429).json({ error: message });
    }
    return next();
  };
}

module.exports = {
  ALLOWED_CATEGORIES,
  CATEGORY_LABELS,
  cleanString,
  isValidEmail,
  isSafeUrl,
  slugify,
  escapeHtml,
  stripForbiddenJewelleryCheck,
  createRateLimiter
};
