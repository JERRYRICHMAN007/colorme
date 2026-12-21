// Usage: npm run backup
// Writes a consistent, timestamped copy of the database to ./backups (safe while the site is running).
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const src = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "colourmystory.db");
const dir = process.env.BACKUP_DIR || path.join(process.cwd(), "backups");
if (!fs.existsSync(src)) {
  console.error(`No database found at ${src}`);
  process.exit(1);
}
fs.mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const dest = path.join(dir, `colourmystory-${stamp}.db`);
const db = new DatabaseSync(src);
db.exec(`VACUUM INTO '${dest.replace(/'/g, "''")}'`);
db.close();

// keep the 30 most recent backups
const files = fs.readdirSync(dir).filter((f) => f.startsWith("colourmystory-") && f.endsWith(".db")).sort();
for (const f of files.slice(0, Math.max(0, files.length - 30))) fs.unlinkSync(path.join(dir, f));
console.log(`Backup written: ${dest}`);
