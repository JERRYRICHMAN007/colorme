import { fail, ok } from "@/lib/api";
import { str } from "@/lib/security";
import { checkLogin, currentCustomer, MIN_PASSWORD, setPassword, updateProfile, validPhone } from "@/lib/customers";

export const runtime = "nodejs";

/** Signed-in customer: update delivery details, or change password. */
export async function POST(req: Request) {
  const me = await currentCustomer();
  if (!me) return fail("Please sign in again.", 401);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  if (body.action === "password") {
    const current = typeof body.current === "string" ? body.current : "";
    const next = typeof body.next === "string" ? body.next : "";
    if (!(await checkLogin(me.email, current))) return fail("Your current password is not right.", 401);
    if (next.length < MIN_PASSWORD || next.length > 200) return fail(`Choose a new password of at least ${MIN_PASSWORD} characters.`);
    await setPassword(me.id, next);
    return ok();
  }

  const name = str(body.name, 80);
  const phone = str(body.phone, 30);
  if (!name) return fail("Please enter your full name.");
  if (!phone || !validPhone(phone)) return fail("Please enter a phone number we can reach you on.");
  await updateProfile(me.id, {
    name,
    phone,
    whatsapp: body.whatsapp !== false,
    city: str(body.city, 80) || "",
    address: str(body.address, 300) || "",
    gps: (str(body.gps, 20) || "").toUpperCase(),
  });
  return ok();
}
