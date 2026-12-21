import { cookies } from "next/headers";
import { fail, ok } from "@/lib/api";
import { clientInfo, rateLimit, verifyPassword } from "@/lib/security";
import { createSessionToken, SESSION_COOKIE, SESSION_TTL_SECONDS } from "@/lib/session";

export async function POST(req: Request) {
  const info = await clientInfo();
  if (!rateLimit(`login:${info.ip}`, 5, 15 * 60 * 1000)) return fail("Too many attempts. Wait 15 minutes and try again.", 429);

  const body = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  const adminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase();
  const hash = process.env.ADMIN_PASSWORD_HASH;
  if (!adminEmail || !hash) return fail("Admin login is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD_HASH.", 500);

  const emailOk = (body.email || "").toLowerCase().trim() === adminEmail;
  const passOk = verifyPassword(body.password || "", hash);
  if (!emailOk || !passOk) return fail("Email or password is incorrect.", 401);

  const jar = await cookies();
  jar.set(SESSION_COOKIE, await createSessionToken(adminEmail), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return ok();
}
