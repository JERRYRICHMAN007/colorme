// Usage: npm run backup            (live Turso database -> backups/colorme-live-<time>.db)
//        npm run backup -- --local (local dev database ./data/colourmystory.db)
//
// Copies every table of the database into one timestamped SQLite file in ./backups (gitignored).
// The file opens in any SQLite tool (e.g. "DB Browser for SQLite") and can be restored with
// scripts/restore.mjs. Keeps the 60 most recent backups of each kind.
//
// The live database is read with BACKUP_TURSO_URL and BACKUP_TURSO_TOKEN from .env.local.
// (Separate names from TURSO_DATABASE_URL on purpose: `next dev` must never use live data.)
//
// With BACKUP_BLOB_TOKEN in .env.local (the live BLOB_READ_WRITE_TOKEN, again under its own name) it also:
// - downloads every customer photo and artwork file that isn't in backups/photos/ yet (files are never
//   deleted there, so a photo removed from the site stays in the backup);
// - uploads the database backup to the private Blob store under backups/db/ (newest 30 kept), so a
//   copy exists off this computer. Skip both with --no-photos / --no-upload.
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";
import { del, get, list, put } from "@vercel/blob";

const KEEP = 60;
const root = process.cwd();
if (fs.existsSync(path.join(root, ".env.local"))) process.loadEnvFile(path.join(root, ".env.local"));

const local = process.argv.includes("--local");
const dir = process.env.BACKUP_DIR || path.join(root, "backups");
fs.mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const prefix = local ? "colourmystory-" : "colorme-live-";
const dest = path.join(dir, `${prefix}${stamp}.db`);

function prune() {
  const files = fs.readdirSync(dir).filter((f) => f.startsWith(prefix) && f.endsWith(".db")).sort();
  for (const f of files.slice(0, Math.max(0, files.length - KEEP))) fs.unlinkSync(path.join(dir, f));
}

if (local) {
  const src = process.env.DATABASE_PATH || path.join(root, "data", "colourmystory.db");
  if (!fs.existsSync(src)) {
    console.error(`No database found at ${src}`);
    process.exit(1);
  }
  const db = new DatabaseSync(src);
  db.exec(`VACUUM INTO '${dest.replace(/'/g, "''")}'`);
  db.close();
  prune();
  console.log(`Backup written: ${dest}`);
  process.exit(0);
}

const url = process.env.BACKUP_TURSO_URL || process.env.TURSO_DATABASE_URL;
const authToken = process.env.BACKUP_TURSO_TOKEN || process.env.TURSO_AUTH_TOKEN;
if (!url || !authToken) {
  console.error("Live database not configured: add BACKUP_TURSO_URL and BACKUP_TURSO_TOKEN to .env.local (or use --local).");
  process.exit(1);
}

const remote = createClient({ url, authToken });
const toLocal = (v) => (v instanceof ArrayBuffer ? new Uint8Array(v) : typeof v === "bigint" ? Number(v) : v);

const tmp = `${dest}.partial`;
fs.rmSync(tmp, { force: true });
const out = new DatabaseSync(tmp);
const counts = [];
try {
  const schema = await remote.execute(
    "SELECT type, name, tbl_name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'libsql_%' AND name NOT LIKE '_litestream%' ORDER BY CASE type WHEN 'table' THEN 0 ELSE 1 END, name",
  );
  const tables = schema.rows.filter((r) => r.type === "table");
  for (const t of tables) out.exec(String(t.sql));

  out.exec("BEGIN");
  for (const t of tables) {
    const name = String(t.name);
    const q = `"${name.replace(/"/g, '""')}"`;
    let n = 0;
    let insert = null;
    const PAGE = 500;
    for (let offset = 0; ; offset += PAGE) {
      const rs = await remote.execute({ sql: `SELECT * FROM ${q} ORDER BY rowid LIMIT ? OFFSET ?`, args: [PAGE, offset] });
      if (!insert && rs.columns.length) {
        insert = out.prepare(`INSERT INTO ${q} (${rs.columns.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")}) VALUES (${rs.columns.map(() => "?").join(",")})`);
      }
      for (const row of rs.rows) insert.run(...rs.columns.map((_, i) => toLocal(row[i])));
      n += rs.rows.length;
      if (rs.rows.length < PAGE) break;
    }
    counts.push([name, n]);
  }
  out.exec("COMMIT");
  for (const r of schema.rows.filter((r) => r.type !== "table")) out.exec(String(r.sql));
  out.close();
  fs.renameSync(tmp, dest);
} catch (e) {
  try { out.close(); } catch {}
  fs.rmSync(tmp, { force: true });
  console.error("Backup failed:", e instanceof Error ? e.message : e);
  process.exit(1);
} finally {
  remote.close();
}

prune();
const w = Math.max(...counts.map(([n]) => n.length));
console.log(`Backup of the live database written: ${dest}`);
for (const [name, n] of counts) console.log(`  ${name.padEnd(w)}  ${n}`);
console.log(`  ${"total rows".padEnd(w)}  ${counts.reduce((s, [, n]) => s + n, 0)}`);

/* ---------- Customer photos and an off-computer copy (Vercel Blob) ---------- */
const blobToken = process.env.BACKUP_BLOB_TOKEN;
if (!blobToken) {
  console.log("Photos not backed up: add BACKUP_BLOB_TOKEN to .env.local.");
} else {
  if (!process.argv.includes("--no-photos")) {
    try {
      const photoDir = path.join(dir, "photos");
      let total = 0, fetched = 0, bytes = 0, cursor;
      do {
        const r = await list({ token: blobToken, cursor, limit: 1000 });
        for (const b of r.blobs) {
          if (b.pathname.startsWith("backups/")) continue;
          total++;
          const clean = b.pathname.replace(/\\/g, "/").split("/").filter((x) => x && x !== "." && x !== "..").join("/");
          const file = path.join(photoDir, ...clean.split("/"));
          if (fs.existsSync(file) && fs.statSync(file).size === b.size) continue;
          const g = await get(b.url, { access: "private", token: blobToken, useCache: false });
          if (!g || g.statusCode !== 200) throw new Error(`could not download ${b.pathname}`);
          const buf = Buffer.from(await new Response(g.stream).arrayBuffer());
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file + ".partial", buf);
          fs.renameSync(file + ".partial", file);
          fetched++;
          bytes += buf.length;
        }
        cursor = r.hasMore ? r.cursor : undefined;
      } while (cursor);
      console.log(`Photos: ${total} files in the store, ${fetched} new downloaded (${(bytes / 1048576).toFixed(1)} MB) to ${photoDir}`);
    } catch (e) {
      console.error("Photo backup failed:", e instanceof Error ? e.message : e);
      process.exitCode = 1;
    }
  }
  if (!process.argv.includes("--no-upload")) {
    try {
      await put(`backups/db/${path.basename(dest)}`, fs.readFileSync(dest), {
        access: "private", token: blobToken, addRandomSuffix: false, allowOverwrite: true, contentType: "application/vnd.sqlite3",
      });
      const old = (await list({ token: blobToken, prefix: "backups/db/", limit: 1000 })).blobs.sort((a, b) => a.pathname.localeCompare(b.pathname));
      const extra = old.slice(0, Math.max(0, old.length - 30));
      if (extra.length) await del(extra.map((b) => b.url), { token: blobToken });
      console.log(`Off-computer copy uploaded to Vercel Blob (backups/db/, ${Math.min(old.length, 30)} kept).`);
    } catch (e) {
      console.error("Upload of the off-computer copy failed:", e instanceof Error ? e.message : e);
      process.exitCode = 1;
    }
  }
}
