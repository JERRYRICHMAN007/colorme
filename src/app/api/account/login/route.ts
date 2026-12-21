import { fail, ok } from "@/lib/api";
import { clientInfo, email, rateLimit } from "@/lib/security";
import { checkLogin, signIn } from "@/lib/customers";

export const runtime = "nodejs";

/** Customer sign in with email + password. */
export async function POST(req: Request) {
  const info = await clientInfo();
  if (!rateLimit(`customer-login:${info.ip}`, 8, 15 * 60 * 1000)) return fail("Too many attempts. Wait 15 minutes and try again.", 429);
  const body = (await req.json().catch(() => ({}))) as { email?: unknown; password?: unknown };
  const mail = email(body.email);
  const password = typeof body.password === "string" ? body.password : "";
  if (!mail || !password) return fail("Enter your email and password.");
  const c = await checkLogin(mail, password);
  if (!c) return fail("Email or password is incorrect.", 401);
  await signIn(c.id);
  return ok({ name: c.name });
}
