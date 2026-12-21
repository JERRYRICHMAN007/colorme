import "server-only";
import { NextResponse } from "next/server";
import { clientInfo, looksLikeBot, rateLimit } from "./security";

export function ok(data: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: true, ...data });
}
export function fail(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

/**
 * Common guard for public form endpoints: JSON parse, rate limit, honeypot.
 * Bots get a fake success so they don't retry; nothing is stored.
 */
export async function publicForm(
  req: Request,
  name: string,
  limit = 8,
): Promise<{ body: Record<string, unknown>; info: Awaited<ReturnType<typeof clientInfo>> } | NextResponse> {
  const info = await clientInfo();
  if (!rateLimit(`${name}:${info.ip}`, limit, 10 * 60 * 1000)) return fail("Too many submissions. Please try again in a few minutes.", 429);
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return fail("Invalid request.");
  }
  if (looksLikeBot(body)) return ok({ ignored: true });
  return { body, info };
}

export function jsonOrNull(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  try {
    const s = JSON.stringify(v);
    return s.length > 4000 ? s.slice(0, 4000) : s;
  } catch {
    return null;
  }
}
