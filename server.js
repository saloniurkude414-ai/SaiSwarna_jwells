require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');

const env = require('./src/config/env');
const db = require('./src/db/database');
const { seedDatabase } = require('./src/db/seed');
const { attachUser } = require('./src/middleware/auth');

const authRoutes = require('./src/routes/auth');
const productRoutes = require('./src/routes/products');
const blogRoutes = require('./src/routes/blogs');
const enquiryRoutes = require('./src/routes/enquiries');
const orderRoutes = require('./src/routes/orders');
const adminRoutes = require('./src/routes/admin');
const pageRoutes = require('./src/utils/pages');

async function startServer() {
  await db.initDatabase();
  seedDatabase();

  const app = express();
  app.set('trust proxy', 1);

  // Security headers with CSP supporting Google Fonts & inline SVGs
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          scriptSrcAttr: ["'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          upgradeInsecureRequests: env.IS_PROD ? [] : null
        }
      },
      crossOriginEmbedderPolicy: false
    })
  );

  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '6mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(attachUser);

  // Health endpoint for Render zero-downtime checks
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      brand: 'SaiSwarna Jewellers',
      uptime_seconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString()
    });
  });

  // Public showroom settings & indicative gold rates
  app.get('/api/settings/public', (_req, res) => {
    const rows = db.all(`SELECT key, value FROM settings`);
    res.json({ settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
  });

  // API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/blogs', blogRoutes);
  app.use('/api/enquiries', enquiryRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/admin', adminRoutes);

  // Uploaded images stored on persistent disk
  fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });
  app.use(
    '/uploads',
    express.static(env.UPLOAD_DIR, {
      maxAge: env.IS_PROD ? '7d' : 0
    })
  );

  // SEO clean HTML page routes (must come before static .html fallback)
  app.use('/', pageRoutes);

  // Static assets (CSS, JS, images, SVG logos)
  app.use(
    express.static(path.join(env.ROOT_DIR, 'public'), {
      index: false,
      maxAge: env.IS_PROD ? '7d' : 0
    })
  );

  // API 404 handler
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Friendly 404 page
  app.use((req, res) => {
    const { renderHtmlWithSeo } = require('./src/utils/seo');
    const html = renderHtmlWithSeo('index.html', req, {
      canonicalPath: '/',
      title: 'Page Not Found | SaiSwarna Jewellers',
      robots: 'noindex, follow'
    });
    res.status(404).send(html);
  });

  // Global error handler
  app.use((err, _req, res, _next) => {
    console.error('[SaiSwarna Server Error]', err);
    if (res.headersSent) return;
    res.status(500).json({
      error: env.IS_PROD ? 'An unexpected server error occurred.' : err.message
    });
  });

  const server = app.listen(env.PORT, env.HOST, () => {
    console.log(`✦ SaiSwarna Jewellers server listening on http://${env.HOST}:${env.PORT} (${env.NODE_ENV})`);
    console.log(`✦ SQLite database: ${env.DB_PATH}`);
    console.log(`✦ Persistent uploads: ${env.UPLOAD_DIR}`);
  });

  const shutdown = () => {
    console.log('Shutting down SaiSwarna Jewellers gracefully...');
    try {
      db.persist();
    } catch (_) {
      // ignore
    }
    server.close(() => process.exit(0));
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start SaiSwarna Jewellers server:', err);
  process.exit(1);
});
