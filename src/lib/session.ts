/**
 * Signed admin session cookie (HMAC-SHA256 via Web Crypto, so it works in both
 * middleware (edge) and route handlers (node)).
 */
export const SESSION_COOKIE = "cms_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 8; // 8 hours

const enc = new TextEncoder();

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET must be set (32+ chars) in production.");
    return "dev-only-insecure-session-secret-change-me-please";
  }
  return s;
}

function b64url(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

export async function createSessionToken(email: string): Promise<string> {
  const payload = b64url(enc.encode(JSON.stringify({ e: email, x: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS })));
  return `${payload}.${await hmac(payload)}`;
}

/* ---------- Customer accounts (separate cookie; a customer token is never accepted as an admin one) ---------- */
export const CUSTOMER_COOKIE = "cm_customer";
export const CUSTOMER_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export async function createCustomerToken(id: number): Promise<string> {
  const payload = b64url(enc.encode(JSON.stringify({ k: "c", c: id, x: Math.floor(Date.now() / 1000) + CUSTOMER_TTL_SECONDS })));
  return `${payload}.${await hmac(payload)}`;
}

async function readToken(token: string | undefined | null): Promise<Record<string, unknown> | null> {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = await hmac(payload);
  if (expected.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof json.x !== "number" || json.x < Date.now() / 1000) return null;
    return json;
  } catch {
    return null;
  }
}

export async function verifyCustomerToken(token: string | undefined | null): Promise<{ id: number } | null> {
  const json = await readToken(token);
  if (!json || json.k !== "c" || !Number.isInteger(json.c)) return null;
  return { id: Number(json.c) };
}

/**
 * Admin logins. ADMIN_LOGINS holds one or more "email=salt:hash" entries separated by ";".
 * Falls back to the single ADMIN_EMAIL / ADMIN_PASSWORD_HASH pair if ADMIN_LOGINS isn't set.
 */
export function adminLogins(): { email: string; hash: string }[] {
  const list = (process.env.ADMIN_LOGINS || "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const i = s.indexOf("=");
      return { email: s.slice(0, i).trim().toLowerCase(), hash: s.slice(i + 1).trim() };
    })
    .filter((x) => x.email && x.hash);
  if (list.length) return list;
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const hash = process.env.ADMIN_PASSWORD_HASH || "";
  return email && hash ? [{ email, hash }] : [];
}

export async function verifySessionToken(token: string | undefined | null): Promise<{ email: string } | null> {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = await hmac(payload);
  if (expected.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof json.x !== "number" || json.x < Date.now() / 1000) return null;
    if (json.k !== undefined || typeof json.e !== "string") return null; // only admin tokens
    // a removed admin's old session stops working straight away
    const email = String(json.e).toLowerCase();
    if (!adminLogins().some((a) => a.email === email)) return null;
    return { email };
  } catch {
    return null;
  }
}
