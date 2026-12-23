// Restore a backup made by scripts/backup.mjs.
//
//   npm run restore -- backups/colorme-live-<time>.db
//       Puts the backup in place of the LOCAL dev database (./data/colourmystory.db).
//       The old local file is kept as data/colourmystory.db.before-restore-<time>. Safe for checking a backup.
//
//   npm run restore -- backups/colorme-live-<time>.db --live --confirm=REPLACE-LIVE
//       Replaces the data in the LIVE Turso database with the backup's. Takes a fresh backup first,
//       then, in one transaction, empties each table that is in the backup and copies the backup rows in.
//       Tables that are only in the live database are left alone. Uses BACKUP_TURSO_URL / BACKUP_TURSO_TOKEN.
//
// Photos and the off-computer copy: see scripts/restore-photos.mjs.
import { DatabaseSync } from "node:sqlite";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

const root = process.cwd();
if (fs.existsSync(path.join(root, ".env.local"))) process.loadEnvFile(path.join(root, ".env.local"));

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const live = args.includes("--live");
if (!file || !fs.existsSync(file)) {
  console.error("Usage: npm run restore -- <backup.db> [--live --confirm=REPLACE-LIVE]");
  process.exit(1);
}
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const src = new DatabaseSync(path.resolve(file), { readOnly: true });
if (src.prepare("PRAGMA integrity_check").get().integrity_check !== "ok") {
  console.error("The backup file is damaged (integrity check failed). Nothing was changed.");
  process.exit(1);
}
const tables = src
  .prepare("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY name")
  .all();
const q = (n) => `"${String(n).replace(/"/g, '""')}"`;

if (!live) {
  const dest = process.env.DATABASE_PATH || path.join(root, "data", "colourmystory.db");
  src.close();
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (fs.existsSync(dest)) {
    fs.renameSync(dest, `${dest}.before-restore-${stamp}`);
    for (const ext of ["-wal", "-shm"]) fs.rmSync(dest + ext, { force: true });
  }
  fs.copyFileSync(file, dest);
  console.log(`Local database replaced with ${file}. Run "npm run dev" and open /admin to look at it.`);
  process.exit(0);
}

if (!args.includes("--confirm=REPLACE-LIVE")) {
  console.error("Restoring to the LIVE database replaces its data. Add --confirm=REPLACE-LIVE to go ahead.");
  process.exit(1);
}
const url = process.env.BACKUP_TURSO_URL;
const authToken = process.env.BACKUP_TURSO_TOKEN;
if (!url || !authToken) {
  console.error("Add BACKUP_TURSO_URL and BACKUP_TURSO_TOKEN to .env.local first.");
  process.exit(1);
}

console.log("Taking a fresh backup of the live database first...");
execFileSync(process.execPath, [path.join(root, "scripts", "backup.mjs")], { stdio: "inherit" });

const remote = createClient({ url, authToken });
const liveTables = new Set((await remote.execute("SELECT name FROM sqlite_master WHERE type = 'table'")).rows.map((r) => String(r.name)));
const tx = await remote.transaction("write");
try {
  for (const t of tables) {
    if (!liveTables.has(t.name)) await tx.execute(t.sql);
    const liveCols = new Set((await tx.execute(`PRAGMA table_info(${q(t.name)})`)).rows.map((r) => String(r.name)));
    const cols = src.prepare(`PRAGMA table_info(${q(t.name)})`).all().map((c) => c.name).filter((c) => liveCols.has(c));
    await tx.execute(`DELETE FROM ${q(t.name)}`);
    const rows = src.prepare(`SELECT ${cols.map(q).join(",")} FROM ${q(t.name)}`).all();
    const sql = `INSERT INTO ${q(t.name)} (${cols.map(q).join(",")}) VALUES (${cols.map(() => "?").join(",")})`;
    for (let i = 0; i < rows.length; i += 200) {
      await tx.batch(rows.slice(i, i + 200).map((r) => ({ sql, args: cols.map((c) => r[c]) })));
    }
    console.log(`  ${t.name}: ${rows.length} rows`);
  }
  await tx.commit();
  console.log("Live database restored.");
} catch (e) {
  await tx.rollback().catch(() => {});
  console.error("Restore failed, nothing was changed:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  tx.close();
  remote.close();
  src.close();
}
