// Customer photos and the off-computer database copy, both in the private Vercel Blob store.
// Needs BACKUP_BLOB_TOKEN in .env.local (the live BLOB_READ_WRITE_TOKEN under its own name).
//   npm run restore:photos [--upload]
//       Compares backups/photos/ with the live Blob store and lists the files missing there; with --upload
//       puts them back under the same names (so the links saved in orders keep working). Never overwrites.
//
//   npm run restore:photos -- --download-latest
//       Downloads the newest off-computer database copy from Blob (backups/db/) into backups/.
//       Use it on a new computer, after setting BACKUP_BLOB_TOKEN in .env.local.
import fs from "node:fs";
import path from "node:path";
import { get as blobGet, list, put } from "@vercel/blob";

const root = process.cwd();
if (fs.existsSync(path.join(root, ".env.local"))) process.loadEnvFile(path.join(root, ".env.local"));
const args = process.argv.slice(2);
const blobToken = process.env.BACKUP_BLOB_TOKEN;
if (!blobToken) throw new Error("Add BACKUP_BLOB_TOKEN to .env.local first.");
const all = [];
let cursor;
do {
  const r = await list({ token: blobToken, cursor, limit: 1000 });
  all.push(...r.blobs);
  cursor = r.hasMore ? r.cursor : undefined;
} while (cursor);

if (args.includes("--download-latest")) await downloadLatest();
else await photos();

async function downloadLatest() {
  const latest = all.filter((b) => b.pathname.startsWith("backups/db/")).sort((a, b) => a.pathname.localeCompare(b.pathname)).pop();
  if (!latest) throw new Error("No off-computer copy found in Blob.");
  const g = await blobGet(latest.url, { access: "private", token: blobToken, useCache: false });
  const out = path.join(root, "backups", path.basename(latest.pathname));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(await new Response(g.stream).arrayBuffer()));
  console.log(`Downloaded ${out}. Restore it with: npm run restore -- "${out}" (add --live --confirm=REPLACE-LIVE for the live site)`);
}

async function photos() {
  const have = new Set(all.map((b) => b.pathname));
  const base = path.join(root, "backups", "photos");
  const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
  const missing = walk(base).filter((f) => !f.endsWith(".partial")).map((f) => path.relative(base, f).split(path.sep).join("/")).filter((p) => !have.has(p));
  console.log(`${missing.length} backed-up file(s) are missing from the live store.`);
  for (const m of missing) console.log("  " + m);
  if (missing.length && !args.includes("--upload")) console.log("Run again with --upload to put them back.");
  if (args.includes("--upload")) {
    const types = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".pdf": "application/pdf" };
    for (const m of missing) {
      await put(m, fs.readFileSync(path.join(base, ...m.split("/"))), {
        access: "private", token: blobToken, addRandomSuffix: false, contentType: types[path.extname(m).toLowerCase()] || "application/octet-stream",
      });
      console.log("  restored " + m);
    }
  }
}
