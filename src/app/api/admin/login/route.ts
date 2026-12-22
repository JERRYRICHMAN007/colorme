import { cookies } from "next/headers";
import { fail, ok } from "@/lib/api";
import { clientInfo, rateLimit, verifyPassword } from "@/lib/security";
import { adminLogins, createSessionToken, SESSION_COOKIE, SESSION_TTL_SECONDS } from "@/lib/session";

export async function POST(req: Request) {
  const info = await clientInfo();
  if (!rateLimit(`login:${info.ip}`, 5, 15 * 60 * 1000)) return fail("Too many attempts. Wait 15 minutes and try again.", 429);

  const body = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  const logins = adminLogins();
  if (!logins.length) return fail("Admin login is not configured. Set ADMIN_LOGINS.", 500);

  const email = (body.email || "").toLowerCase().trim();
  const login = logins.find((a) => a.email === email);
  // check a password even for unknown emails, so timing doesn't reveal which emails are admins
  const passOk = verifyPassword(body.password || "", login?.hash || logins[0].hash);
  if (!login || !passOk) return fail("Email or password is incorrect.", 401);

  const jar = await cookies();
  jar.set(SESSION_COOKIE, await createSessionToken(login.email), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return ok();
}
