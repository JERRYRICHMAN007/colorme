import "server-only";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

/**
 * Single SQLite database (Node's built-in driver, no native build step).
 * File location: DATABASE_PATH env var, default ./data/colourmystory.db
 *
 * All SQL lives in this folder (db.ts + queries in the route handlers / lib/stats.ts),
 * so moving to Postgres later means swapping this module, not the UI.
 */

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "colourmystory.db");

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
  kind TEXT NOT NULL DEFAULT 'concept',      -- concept = market feedback, verified = purchased customer
  display_name TEXT,
  country TEXT,
  love TEXT,
  improve TEXT,
  add_features TEXT,
  impression TEXT,
  likelihood INTEGER,                       -- 0..10 likelihood of purchasing
  suggestions TEXT,
  public_consent INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',   -- pending | approved | rejected | spam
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
  response TEXT NOT NULL,                   -- yes | maybe | no | favourite
  country TEXT,
  visitor TEXT,
  variants TEXT
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  name TEXT NOT NULL,
  path TEXT,
  day_hash TEXT,                            -- cookieless daily visitor hash
  visitor TEXT,                             -- anonymous random id, only with consent
  session TEXT,
  referrer TEXT,
  source TEXT,
  country TEXT,
  device TEXT,
  variants TEXT,
  props TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at);
CREATE INDEX IF NOT EXISTS idx_events_name ON events(name);
CREATE INDEX IF NOT EXISTS idx_survey_created ON survey_responses(created_at);
CREATE INDEX IF NOT EXISTS idx_ea_created ON early_access(created_at);
`;

const globalForDb = globalThis as unknown as { __cmsDb?: DatabaseSync };

export function db(): DatabaseSync {
  if (!globalForDb.__cmsDb) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    const conn = new DatabaseSync(DB_PATH);
    conn.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
    conn.exec(SCHEMA);
    globalForDb.__cmsDb = conn;
  }
  return globalForDb.__cmsDb;
}

export type Row = Record<string, unknown>;

export function all<T = Row>(sql: string, ...params: (string | number | null)[]): T[] {
  return db().prepare(sql).all(...params) as T[];
}
export function get<T = Row>(sql: string, ...params: (string | number | null)[]): T | undefined {
  return db().prepare(sql).get(...params) as T | undefined;
}
export function run(sql: string, ...params: (string | number | null)[]) {
  return db().prepare(sql).run(...params);
}

export const DATABASE_FILE = DB_PATH;
