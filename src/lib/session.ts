/**
 * Signed admin session cookie (HMAC-SHA256 via Web Crypto, so it works in both
 * middleware (edge) and route handlers (node)).
 */
export const SESSION_COOKIE = "cms_admin";
/** Signed out after this long with no activity. */
export const SESSION_IDLE_SECONDS = 60 * 30; // 30 minutes
/** Signed out after this long no matter what (sign in again). */
export const SESSION_MAX_SECONDS = 60 * 60 * 8; // 8 hours
/** Cookie lifetime; the token inside carries the real expiry. */
export const SESSION_TTL_SECONDS = SESSION_IDLE_SECONDS;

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

/**
 * Admin token: e = email, i = signed-in time, x = idle expiry. Each admin request
 * pushes x forward (see refreshSessionToken) but never past i + SESSION_MAX_SECONDS.
 */
export async function createSessionToken(email: string, issuedAt = Math.floor(Date.now() / 1000)): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const x = Math.min(now + SESSION_IDLE_SECONDS, issuedAt + SESSION_MAX_SECONDS);
  const payload = b64url(enc.encode(JSON.stringify({ e: email, i: issuedAt, x })));
  return `${payload}.${await hmac(payload)}`;
}

/** A fresh token for an active session, plus how many seconds it lasts. */
export async function refreshSessionToken(s: { email: string; issuedAt: number }): Promise<{ token: string; maxAge: number }> {
  const token = await createSessionToken(s.email, s.issuedAt);
  const now = Math.floor(Date.now() / 1000);
  return { token, maxAge: Math.max(1, Math.min(SESSION_IDLE_SECONDS, s.issuedAt + SESSION_MAX_SECONDS - now)) };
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

export async function verifySessionToken(token: string | undefined | null): Promise<{ email: string; issuedAt: number; expires: number } | null> {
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
    const now = Date.now() / 1000;
    if (typeof json.x !== "number" || json.x < now) return null; // idle too long
    if (json.k !== undefined || typeof json.e !== "string") return null; // only admin tokens
    if (typeof json.i !== "number" || json.i + SESSION_MAX_SECONDS < now) return null; // signed in too long ago
    // a removed admin's old session stops working straight away
    const email = String(json.e).toLowerCase();
    if (!adminLogins().some((a) => a.email === email)) return null;
    return { email, issuedAt: json.i, expires: json.x };
  } catch {
    return null;
  }
}
