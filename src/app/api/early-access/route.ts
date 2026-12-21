import { get, run } from "@/lib/db";
import { fail, jsonOrNull, ok, publicForm } from "@/lib/api";
import { email as cleanEmail, str, token } from "@/lib/security";

const CONSENT_TEXT =
  "Yes, email me launch announcements and updates about Color Me. I can unsubscribe at any time.";

export async function POST(req: Request) {
  const g = await publicForm(req, "early-access", 5);
  if (g instanceof Response) return g;
  const { body, info } = g;

  const firstName = str(body.firstName, 60);
  const email = cleanEmail(body.email);
  if (!firstName) return fail("Please tell us your first name.");
  if (!email) return fail("Please enter a valid email address.");
  if (body.privacyAccepted !== true) return fail("Please confirm you have read the privacy policy.");

  const marketing = body.marketingConsent === true ? 1 : 0;
  const existing = await get<{ ref_code: string }>("SELECT ref_code FROM early_access WHERE email = ?", email);
  if (existing) {
    // Update preferences rather than leaking whether an email exists.
    await run(
      "UPDATE early_access SET first_name=?, country=COALESCE(?,country), format=COALESCE(?,format), purchase_interest=COALESCE(?,purchase_interest), marketing_consent=MAX(marketing_consent, ?), consent_text=CASE WHEN ?=1 THEN ? ELSE consent_text END WHERE email=?",
      firstName,
      str(body.country, 60),
      str(body.format, 60),
      str(body.purchaseInterest, 80),
      marketing,
      marketing,
      CONSENT_TEXT,
      email,
    );
    return ok({ refCode: existing.ref_code });
  }

  const refCode = token(5);
  await run(
    `INSERT INTO early_access(first_name, email, country, format, purchase_interest, marketing_consent, consent_text, ref_code, referred_by, unsubscribe_token, source, variants)
     VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`,
    firstName,
    email,
    str(body.country, 60) || info.country,
    str(body.format, 60),
    str(body.purchaseInterest, 80),
    marketing,
    marketing ? CONSENT_TEXT : null,
    refCode,
    str(body.ref, 20),
    token(18),
    str(body.source, 200),
    jsonOrNull(body.variants),
  );
  return ok({ refCode });
}
