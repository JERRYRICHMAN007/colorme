import { fail, ok, publicForm } from "@/lib/api";
import { email, str } from "@/lib/security";
import { createCustomer, findByEmail, MIN_PASSWORD, signIn, validPhone } from "@/lib/customers";

export const runtime = "nodejs";

/** Create a customer account and sign in. */
export async function POST(req: Request) {
  const g = await publicForm(req, "signup", 6);
  if (g instanceof Response) return g;
  const { body } = g;

  const name = str(body.name, 80);
  const mail = email(body.email);
  const phone = str(body.phone, 30);
  const password = typeof body.password === "string" ? body.password : "";
  if (!name) return fail("Please enter your full name.");
  if (!mail) return fail("Please enter a valid email address.");
  if (!phone || !validPhone(phone)) return fail("Please enter a phone number we can reach you on.");
  if (password.length < MIN_PASSWORD) return fail(`Choose a password of at least ${MIN_PASSWORD} characters.`);
  if (password.length > 200) return fail("That password is too long.");
  if (body.privacy !== true) return fail("Please agree to how we use your details.");
  if (await findByEmail(mail)) return fail("An account with this email already exists. Sign in instead.", 409);

  const c = await createCustomer({
    name,
    email: mail,
    phone,
    whatsapp: body.whatsapp !== false,
    city: str(body.city, 80) || "",
    password,
    marketing: body.marketing === true,
  });
  await signIn(c.id);
  return ok({ name: c.name });
}
