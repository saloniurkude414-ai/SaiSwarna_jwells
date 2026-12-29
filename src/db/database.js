const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const env = require('../config/env');

let SQL = null;
let db = null;

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function persist() {
  if (!db) return;
  ensureDir(path.dirname(env.DB_PATH));
  const buffer = Buffer.from(db.export());
  const tmpPath = `${env.DB_PATH}.tmp`;
  try {
    fs.writeFileSync(tmpPath, buffer);
    fs.renameSync(tmpPath, env.DB_PATH);
  } catch (err) {
    // Fallback for Windows / OneDrive file-watcher locks on rename
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch (_) {
      // ignore cleanup error
    }
    fs.writeFileSync(env.DB_PATH, buffer);
  }
}

function normalizeParams(params) {
  if (!params) return [];
  if (Array.isArray(params)) return params.map((v) => (v === undefined ? null : v));
  return [params];
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(normalizeParams(params));
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

function get(sql, params = []) {
  const rows = all(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function run(sql, params = [], options = { persist: true }) {
  db.run(sql, normalizeParams(params));
  const idRow = get('SELECT last_insert_rowid() AS id, changes() AS changes');
  if (options.persist !== false) {
    persist();
  }
  return {
    lastInsertRowid: idRow ? idRow.id : null,
    changes: idRow ? idRow.changes : 0
  };
}

function transaction(fn) {
  db.run('BEGIN TRANSACTION');
  try {
    const result = fn();
    db.run('COMMIT');
    persist();
    return result;
  } catch (err) {
    try {
      db.run('ROLLBACK');
    } catch (_) {
      // Ignore rollback errors if transaction already closed
    }
    throw err;
  }
}

function createSchema() {
  db.run('PRAGMA foreign_keys = ON;');

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT DEFAULT '',
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user', 'admin')),
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL CHECK(category IN ('necklaces', 'chains', 'earrings', 'bangles', 'rings', 'mangalsutra', 'bridal')),
      purity TEXT NOT NULL DEFAULT '22K (916)',
      weight_grams REAL NOT NULL DEFAULT 0,
      price_estimate REAL NOT NULL DEFAULT 0,
      making_style TEXT DEFAULT 'Antique Handcrafted',
      sku TEXT UNIQUE,
      short_description TEXT NOT NULL,
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      image_alt TEXT NOT NULL,
      gallery_images TEXT DEFAULT '[]',
      badge TEXT DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      in_stock INTEGER NOT NULL DEFAULT 1,
      meta_title TEXT DEFAULT '',
      meta_description TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS blogs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL DEFAULT 'Gold Guide',
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT 'SaiSwarna Editorial',
      read_time TEXT NOT NULL DEFAULT '5 min read',
      image_url TEXT NOT NULL,
      image_alt TEXT NOT NULL,
      meta_title TEXT DEFAULT '',
      meta_description TEXT DEFAULT '',
      meta_keywords TEXT DEFAULT '',
      published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT DEFAULT '',
      subject TEXT DEFAULT 'Gold Jewellery Enquiry',
      product_id INTEGER,
      product_name TEXT DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new', 'in_progress', 'resolved', 'closed')),
      admin_notes TEXT DEFAULT '',
      user_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT DEFAULT '',
      product_id INTEGER,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      purity TEXT DEFAULT '22K (916)',
      weight_grams REAL DEFAULT 0,
      total_estimate REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'crafting', 'ready', 'delivered', 'cancelled')),
      shipping_address TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_products_featured ON products(featured);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_blogs_published ON blogs(published);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_enquiries_status ON enquiries(status);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);`);

  // Safe migration for existing databases missing gallery_images or must_change_password columns
  try {
    const prodCols = all(`PRAGMA table_info(products)`);
    if (!prodCols.some((c) => c.name === 'gallery_images')) {
      db.run(`ALTER TABLE products ADD COLUMN gallery_images TEXT DEFAULT '[]';`);
    }
    const userCols = all(`PRAGMA table_info(users)`);
    if (!userCols.some((c) => c.name === 'must_change_password')) {
      db.run(`ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0;`);
    }
  } catch (_) {
    // Ignore if already migrated
  }
}

async function initDatabase() {
  if (db) return db;

  ensureDir(path.dirname(env.DB_PATH));
  ensureDir(env.UPLOAD_DIR);

  SQL = await initSqlJs();
  if (fs.existsSync(env.DB_PATH)) {
    const fileBuffer = fs.readFileSync(env.DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  createSchema();
  persist();
  return db;
}

module.exports = {
  initDatabase,
  all,
  get,
  run,
  transaction,
  persist,
  getRawDb: () => db
};
