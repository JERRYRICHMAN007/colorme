import { get, run } from "@/lib/db";
import { fail, jsonOrNull, ok, publicForm } from "@/lib/api";
import { getContent } from "@/lib/content";
import { currencyFor } from "@/content/countries";
import { THEMES } from "@/content/themes";
import { email as cleanEmail, spammyText, str, token } from "@/lib/security";

const MARKETING_TEXT = "Also email me launch news and offers from Color Me (optional, unsubscribe any time).";

/** Allow-listed design fields. Photos are never accepted or stored. */
function cleanDesign(raw: unknown) {
  const d = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const theme = THEMES.some((t) => t.id === d.theme) ? String(d.theme) : "bloom";
  const kind = ["me", "couple", "family", "kids"].includes(String(d.kind)) ? String(d.kind) : "me";
  const year = Number(d.year);
  const startMonth = Number(d.startMonth);
  return {
    theme,
    kind,
    title: str(d.title, 40),
    ownerName: str(d.ownerName, 40),
    partnerName: str(d.partnerName, 40),
    word: str(d.word, 24),
    dedication: str(d.dedication, 240),
    dated: d.dated !== false,
    year: Number.isInteger(year) && year >= 2025 && year <= 2035 ? year : 2027,
    startMonth: Number.isInteger(startMonth) && startMonth >= 0 && startMonth <= 11 ? startMonth : 0,
    style: d.style === "pencil" ? "pencil" : "lines",
    photoCount: Math.max(0, Math.min(13, Math.round(Number(d.photoCount) || 0))),
  };
}

export async function POST(req: Request) {
  const g = await publicForm(req, "booking", 5);
  if (g instanceof Response) return g;
  const { body, info } = g;

  const name = str(body.name, 80);
  const email = cleanEmail(body.email);
  if (!name) return fail("Please tell us your name.");
  if (!email) return fail("Please enter a valid email address.");
  if (body.contactConsent !== true) return fail("Please agree that we can contact you about this booking.");

  const notes = str(body.notes, 800);
  if (spammyText(notes)) return ok({ ignored: true });

  const editions = await getContent("editions");
  const edition = editions.some((e) => e.id === body.edition) ? String(body.edition) : null;
  const country = str(body.country, 60) || info.country;
  const quantity = Math.max(1, Math.min(200, Math.round(Number(body.quantity) || 1)));
  const neededBy = /^\d{4}-\d{2}$/.test(String(body.neededBy || "")) ? String(body.neededBy) : null;
  const design = cleanDesign(body.design);

  let ref = "";
  for (let i = 0; i < 5; i++) {
    ref = `CM-${token(4).toUpperCase().replace(/[^A-Z0-9]/g, "7")}`;
    if (!await get("SELECT 1 FROM bookings WHERE ref = ?", ref)) break;
  }

  await run(
    `INSERT INTO bookings(ref, name, email, phone, country, currency, city, edition, quantity, occasion, needed_by, notes, theme, design, photo_count, contact_consent, marketing_consent, source, variants, visitor)
     VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?,?,?)`,
    ref,
    name,
    email,
    str(body.phone, 30),
    country,
    currencyFor(country),
    str(body.city, 60),
    edition,
    quantity,
    str(body.occasion, 60),
    neededBy,
    notes,
    design.theme,
    JSON.stringify(design),
    design.photoCount,
    body.marketingConsent === true ? 1 : 0,
    str(body.source, 200),
    jsonOrNull(body.variants),
    str(body.visitor, 64),
  );

  // Opted-in bookers also join the early-access list (same consent wording is recorded).
  if (body.marketingConsent === true && !await get("SELECT 1 FROM early_access WHERE email = ?", email)) {
    await run(
      `INSERT INTO early_access(first_name, email, country, format, purchase_interest, marketing_consent, consent_text, ref_code, unsubscribe_token, source)
       VALUES(?,?,?,?,?,1,?,?,?,?)`,
      name.split(" ")[0],
      email,
      country,
      edition === "digital-printable" ? "Digital" : "Printed",
      "Booked a journal",
      MARKETING_TEXT,
      token(5),
      token(18),
      "booking",
    );
  }

  return ok({ ref });
}
