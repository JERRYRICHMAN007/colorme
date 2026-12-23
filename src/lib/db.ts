import "server-only";
import { createClient, type Client, type InValue } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";

/**
 * One SQLite-compatible database through libSQL.
 * - Production (Vercel): set TURSO_DATABASE_URL (libsql://...) and TURSO_AUTH_TOKEN.
 * - Local development: falls back to a file, DATABASE_PATH or ./data/colourmystory.db.
 * The schema is created on first use, so a fresh database needs no migration step.
 */

const LOCAL_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "colourmystory.db");
const REMOTE_URL = process.env.TURSO_DATABASE_URL;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS survey_responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  country TEXT,
  currency TEXT,
  answers TEXT NOT NULL,
  variants TEXT,
  source TEXT,
  visitor TEXT
);

CREATE TABLE IF NOT EXISTS early_access (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  first_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  country TEXT,
  format TEXT,
  purchase_interest TEXT,
  marketing_consent INTEGER NOT NULL DEFAULT 0,
  consent_text TEXT,
  ref_code TEXT UNIQUE,
  referred_by TEXT,
  unsubscribe_token TEXT UNIQUE,
  source TEXT,
  variants TEXT
);

CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  kind TEXT NOT NULL DEFAULT 'concept',
  display_name TEXT,
  country TEXT,
  love TEXT,
  improve TEXT,
  add_features TEXT,
  impression TEXT,
  likelihood INTEGER,
  suggestions TEXT,
  public_consent INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  order_ref TEXT
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  name TEXT,
  email TEXT NOT NULL,
  topic TEXT,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new'
);

CREATE TABLE IF NOT EXISTS edition_interest (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  edition TEXT NOT NULL,
  currency TEXT NOT NULL,
  price_shown REAL,
  response TEXT NOT NULL,
  country TEXT,
  visitor TEXT,
  variants TEXT
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  name TEXT NOT NULL,
  path TEXT,
  day_hash TEXT,
  visitor TEXT,
  session TEXT,
  referrer TEXT,
  source TEXT,
  country TEXT,
  device TEXT,
  variants TEXT,
  props TEXT
);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  ref TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  country TEXT,
  currency TEXT,
  city TEXT,
  edition TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  occasion TEXT,
  needed_by TEXT,
  notes TEXT,
  theme TEXT,
  design TEXT,
  photo_count INTEGER NOT NULL DEFAULT 0,
  contact_consent INTEGER NOT NULL DEFAULT 1,
  marketing_consent INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'new',
  source TEXT,
  variants TEXT,
  visitor TEXT
);

-- Custom journal orders: submitted for review, no payment taken online.
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  ref TEXT NOT NULL UNIQUE,
  access_token TEXT NOT NULL,                 -- lets the customer view their own order page
  kind TEXT NOT NULL,                         -- individual | couple
  status TEXT NOT NULL DEFAULT 'submitted',   -- submitted | accepted | rejected | in_production | completed | cancelled
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  city TEXT,
  delivery TEXT,
  theme TEXT,
  details TEXT NOT NULL,                      -- JSON: names, story, goals, instructions
  pencils INTEGER NOT NULL DEFAULT 1,
  quantity INTEGER NOT NULL DEFAULT 1,
  pages INTEGER NOT NULL DEFAULT 13,
  unit_price REAL,
  total_price REAL,
  price_note TEXT,
  promo INTEGER NOT NULL DEFAULT 0,
  photo_count INTEGER NOT NULL DEFAULT 0,
  marketing_consent INTEGER NOT NULL DEFAULT 0,
  admin_note TEXT,
  email_status TEXT,
  visitor TEXT,
  source TEXT
);

CREATE TABLE IF NOT EXISTS order_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  position INTEGER NOT NULL,
  person TEXT,                                -- for couples: partner1 | partner2 | both
  url TEXT NOT NULL,                          -- storage location (blob URL or local path)
  pathname TEXT NOT NULL,
  content_type TEXT,
  size INTEGER,
  art_url TEXT,                               -- AI line-art version (Gemini), used for printing
  art_pathname TEXT,
  art_status TEXT,                            -- null | done | failed
  art_error TEXT,
  art_updated_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Customer accounts: people sign up before ordering so we know who to deliver to.
CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  whatsapp INTEGER NOT NULL DEFAULT 1,        -- phone number is on WhatsApp
  city TEXT,
  address TEXT,                               -- delivery address / landmark
  gps TEXT,                                   -- GhanaPost GPS digital address (optional)
  password_hash TEXT NOT NULL,
  marketing_consent INTEGER NOT NULL DEFAULT 0,
  admin_note TEXT
);

-- AI portraits customers make while ordering. Attached to the order when it is sent, so the admin doesn't redo them.
CREATE TABLE IF NOT EXISTS art_previews (
  id TEXT PRIMARY KEY,
  customer_id INTEGER,                        -- null for an admin testing the order flow
  url TEXT NOT NULL,
  pathname TEXT NOT NULL,
  people TEXT NOT NULL DEFAULT 'one',
  used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_art_previews_created ON art_previews(created_at);

-- Failed admin sign-ins per IP / email, so the lockout survives server restarts.
CREATE TABLE IF NOT EXISTS login_attempts (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL                   -- unix ms when the window ends
);

CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_order_photos_order ON order_photos(order_id);
CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings(created_at);
CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at);
CREATE INDEX IF NOT EXISTS idx_events_name ON events(name);
CREATE INDEX IF NOT EXISTS idx_survey_created ON survey_responses(created_at);
CREATE INDEX IF NOT EXISTS idx_ea_created ON early_access(created_at);
`;

const g = globalThis as unknown as { __cmsDb?: Client; __cmsReady?: Promise<void> };

function client(): Client {
  if (!g.__cmsDb) {
    if (REMOTE_URL) {
      g.__cmsDb = createClient({ url: REMOTE_URL, authToken: process.env.TURSO_AUTH_TOKEN });
    } else {
      fs.mkdirSync(path.dirname(LOCAL_PATH), { recursive: true });
      g.__cmsDb = createClient({ url: "file:" + LOCAL_PATH.replace(/\\/g, "/") });
    }
  }
  return g.__cmsDb;
}

async function ready(): Promise<Client> {
  const c = client();
  if (!g.__cmsReady) {
    g.__cmsReady = (async () => {
      if (!REMOTE_URL) await c.execute("PRAGMA journal_mode = WAL").catch(() => undefined);
      await c.executeMultiple(SCHEMA);
      // Columns added after launch: add them to databases created earlier.
      for (const col of ["art_url TEXT", "art_pathname TEXT", "art_status TEXT", "art_error TEXT", "art_updated_at TEXT"]) {
        await c.execute(`ALTER TABLE order_photos ADD COLUMN ${col}`).catch(() => undefined);
      }
      for (const col of ["customer_id INTEGER", "address TEXT", "gps TEXT"]) {
        await c.execute(`ALTER TABLE orders ADD COLUMN ${col}`).catch(() => undefined);
      }
      await c.execute("CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id)").catch(() => undefined);
    })().catch((e) => {
      g.__cmsReady = undefined;
      throw e;
    });
  }
  await g.__cmsReady;
  return c;
}

export type Row = Record<string, unknown>;
type P = (string | number | null)[];

async function exec(sql: string, params: P) {
  const c = await ready();
  return c.execute({ sql, args: params as InValue[] });
}

function plain<T>(rs: Awaited<ReturnType<typeof exec>>): T[] {
  return rs.rows.map((r) => {
    const o: Row = {};
    rs.columns.forEach((col, i) => {
      const v = r[i];
      o[col] = typeof v === "bigint" ? Number(v) : v;
    });
    return o as T;
  });
}

export async function all<T = Row>(sql: string, ...params: P): Promise<T[]> {
  return plain<T>(await exec(sql, params));
}
export async function get<T = Row>(sql: string, ...params: P): Promise<T | undefined> {
  return plain<T>(await exec(sql, params))[0];
}
export async function run(sql: string, ...params: P) {
  const rs = await exec(sql, params);
  return { changes: rs.rowsAffected, lastInsertRowid: rs.lastInsertRowid === undefined ? undefined : Number(rs.lastInsertRowid) };
}

export const DATABASE_FILE = REMOTE_URL ? "(Turso)" : LOCAL_PATH;
