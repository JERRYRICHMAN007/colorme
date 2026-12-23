import "server-only";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "./session";
import { get, run } from "./db";

/* ---------- Admin password (scrypt) ---------- */

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string | undefined): boolean {
  if (!stored || !stored.includes(":")) return false;
  const [salt, hash] = stored.split(":");
  const test = crypto.scryptSync(password, salt, 64);
  const known = Buffer.from(hash, "hex");
  return known.length === test.length && crypto.timingSafeEqual(known, test);
}

export async function requireAdmin(): Promise<{ email: string } | null> {
  const jar = await cookies();
  return await verifySessionToken(jar.get(SESSION_COOKIE)?.value);
}

/* ---------- Request helpers ---------- */

export async function clientInfo() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  const ua = h.get("user-agent") || "";
  const country =
    h.get("cf-ipcountry") || h.get("x-vercel-ip-country") || h.get("x-country-code") || null;
  return { ip, ua, country: country && country !== "XX" ? country.toUpperCase() : null };
}

/** Cookieless, daily-rotating visitor hash (cannot be reversed to an IP, changes every day). */
export function dailyVisitorHash(ip: string, ua: string): string {
  const day = new Date().toISOString().slice(0, 10);
  const salt = process.env.ANALYTICS_SALT || process.env.SESSION_SECRET || "dev-salt";
  return crypto.createHash("sha256").update(`${salt}|${day}|${ip}|${ua}`).digest("hex").slice(0, 24);
}

/* ---------- Spam protection ---------- */

const buckets = new Map<string, { count: number; reset: number }>();

/** Simple in-memory fixed-window rate limit. Returns true if allowed. */
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k);
    return true;
  }
  b.count++;
  return b.count <= limit;
}

/**
 * Lockout that is stored in the database, so it holds across server restarts and instances
 * (an in-memory limit resets whenever Vercel starts a fresh server).
 * lockedOut: is this key locked out? recordFailure: count a failed try. clearFailures: after success.
 */
export async function lockedOut(key: string, limit: number): Promise<boolean> {
  try {
    const r = await get<{ count: number; reset_at: number }>("SELECT count, reset_at FROM login_attempts WHERE key = ?", key);
    return !!r && r.reset_at > Date.now() && r.count >= limit;
  } catch {
    return !rateLimit(`lock:${key}`, limit * 3, 15 * 60 * 1000); // database down: fall back to memory
  }
}

export async function recordFailure(key: string, windowMs: number) {
  const now = Date.now();
  try {
    await run(
      `INSERT INTO login_attempts(key, count, reset_at) VALUES(?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN reset_at <= ? THEN 1 ELSE count + 1 END,
         reset_at = CASE WHEN reset_at <= ? THEN excluded.reset_at ELSE reset_at END`,
      key, now + windowMs, now, now,
    );
    if (Math.random() < 0.05) await run("DELETE FROM login_attempts WHERE reset_at < ?", now);
  } catch {
    // best effort
  }
}

export async function clearFailures(...keys: string[]) {
  for (const k of keys) await run("DELETE FROM login_attempts WHERE key = ?", k).catch(() => undefined);
}

/**
 * Every public form includes a hidden "website" honeypot and the time the form was rendered.
 * Bots fill the honeypot or submit instantly.
 */
export function looksLikeBot(body: Record<string, unknown>): boolean {
  if (typeof body.website === "string" && body.website.trim() !== "") return true;
  const started = Number(body._t);
  if (started && Date.now() - started < 2500) return true;
  return false;
}

const URL_RE = /(https?:\/\/|www\.)/gi;
export function spammyText(...texts: (string | null | undefined)[]): boolean {
  const joined = texts.filter(Boolean).join(" ");
  return (joined.match(URL_RE) || []).length > 2;
}

/* ---------- Input cleaning ---------- */

export function str(v: unknown, max = 2000): string | null {
  if (typeof v !== "string") return null;
  const s = v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim();
  return s ? s.slice(0, max) : null;
}

export function email(v: unknown): string | null {
  const s = str(v, 254)?.toLowerCase();
  return s && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? s : null;
}

export function token(bytes = 9): string {
  return crypto.randomBytes(bytes).toString("base64url");
}
