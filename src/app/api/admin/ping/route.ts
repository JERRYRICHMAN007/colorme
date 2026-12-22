import { NextResponse } from "next/server";

/** Keeps an active admin signed in: the middleware renews the session on this request. */
export async function POST() {
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
