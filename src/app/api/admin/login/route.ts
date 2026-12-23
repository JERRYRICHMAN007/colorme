import { cookies } from "next/headers";
import { fail, ok } from "@/lib/api";
import { clearFailures, clientInfo, lockedOut, rateLimit, recordFailure, verifyPassword } from "@/lib/security";
import { adminLogins, createSessionToken, SESSION_COOKIE, SESSION_TTL_SECONDS } from "@/lib/session";

const WINDOW_MS = 15 * 60 * 1000;
const PER_IP = 5; // wrong passwords from one connection
const PER_EMAIL = 10; // wrong passwords for one admin email, from anywhere

export async function POST(req: Request) {
  const info = await clientInfo();
  // quick in-memory brake against floods, then the lockout kept in the database
  if (!rateLimit(`login:${info.ip}`, 20, WINDOW_MS)) return fail("Too many attempts. Wait 15 minutes and try again.", 429);

  const body = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  const logins = adminLogins();
  if (!logins.length) return fail("Admin login is not configured. Set ADMIN_LOGINS.", 500);

  const email = (body.email || "").toLowerCase().trim().slice(0, 254);
  const ipKey = `ip:${info.ip}`;
  const emailKey = `email:${email}`;
  if ((await lockedOut(ipKey, PER_IP)) || (await lockedOut(emailKey, PER_EMAIL))) {
    return fail("Too many attempts. Wait 15 minutes and try again.", 429);
  }

  const login = logins.find((a) => a.email === email);
  // check a password even for unknown emails, so timing doesn't reveal which emails are admins
  const passOk = verifyPassword(body.password || "", login?.hash || logins[0].hash);
  if (!login || !passOk) {
    await recordFailure(ipKey, WINDOW_MS);
    if (login) await recordFailure(emailKey, WINDOW_MS);
    return fail("Email or password is incorrect.", 401);
  }
  await clearFailures(ipKey, emailKey);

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
