import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { del, get, list, put } from "@vercel/blob";

/**
 * Private file storage for customer photos and generated proofs.
 * - Production: Vercel Blob in PRIVATE mode (BLOB_READ_WRITE_TOKEN). Files are never publicly reachable;
 *   they're streamed through admin-only routes.
 * - Local development: ./data/uploads (gitignored).
 */

const LOCAL_DIR = path.join(process.cwd(), "data", "uploads");
export const usingBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

function safe(pathname: string) {
  const clean = pathname.replace(/\\/g, "/").replace(/\.\.+/g, ".").replace(/^\/+/, "");
  if (!/^[\w\-./]+$/.test(clean)) throw new Error("Invalid file name.");
  return clean;
}

export async function saveFile(pathname: string, body: Buffer, contentType: string): Promise<{ url: string; pathname: string }> {
  const p = safe(pathname);
  if (usingBlob()) {
    const r = await put(p, body, { access: "private", contentType, addRandomSuffix: true });
    return { url: r.url, pathname: r.pathname };
  }
  const full = path.join(LOCAL_DIR, p);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, body);
  return { url: `local:${p}`, pathname: p };
}

export async function readFile(url: string): Promise<{ body: ReadableStream<Uint8Array> | Buffer; contentType: string } | null> {
  if (url.startsWith("local:")) {
    const p = safe(url.slice(6));
    try {
      const buf = await fs.readFile(path.join(LOCAL_DIR, p));
      const ext = path.extname(p).toLowerCase();
      const contentType = ext === ".pdf" ? "application/pdf" : ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
      return { body: buf, contentType };
    } catch {
      return null;
    }
  }
  const r = await get(url, { access: "private" });
  if (!r || r.statusCode !== 200) return null;
  return { body: r.stream, contentType: r.blob.contentType };
}

/** Delete every file stored for one order. */
export async function deleteFolder(prefix: string) {
  const p = safe(prefix);
  if (usingBlob()) {
    let cursor: string | undefined;
    do {
      const r = await list({ prefix: p, cursor });
      if (r.blobs.length) await del(r.blobs.map((b) => b.url));
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return;
  }
  await fs.rm(path.join(LOCAL_DIR, p), { recursive: true, force: true });
}
