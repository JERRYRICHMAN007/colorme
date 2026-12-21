import { run } from "@/lib/db";
import { fail, ok, publicForm } from "@/lib/api";
import { email, spammyText, str, token } from "@/lib/security";
import { cleanDetails, priceOf } from "@/lib/orders-server";
import { getPricing } from "@/lib/pricing-store";
import { canOrder } from "@/lib/launch";
import { currentCustomer } from "@/lib/customers";
import { MAX_PHOTOS, pageCount, type OrderKind } from "@/lib/orders";

/** Step 1 of an order: save the details. Photos follow (one request each), then /submit. */
export async function POST(req: Request) {
  const gate = await canOrder();
  if (!gate.allowed) return fail("Ordering opens soon. Join early access and we'll let you know the moment it does.", 403);
  // Every order belongs to an account (admins testing a preview are the only exception).
  const me = await currentCustomer();
  if (!me && !gate.preview) return fail("Please sign in or create your account to place an order.", 401);
  const g = await publicForm(req, "order", 6);
  if (g instanceof Response) return g;
  const { body, info } = g;

  const kind: OrderKind = body.kind === "couple" ? "couple" : "individual";
  const c = (body.contact && typeof body.contact === "object" ? body.contact : {}) as Record<string, unknown>;
  const name = str(c.name, 80);
  const mail = me ? me.email : email(c.email);
  const phone = str(c.phone, 30);
  if (!name) return fail("Please tell us your name.");
  if (!mail) return fail("Please enter a valid email address.");
  if (!phone || !/^[+\d][\d\s()-]{6,}$/.test(phone)) return fail("Please enter a phone number we can reach you on.");
  if (body.photoConsent !== true) return fail("Please confirm you have permission to use these photos.");
  if (body.termsConsent !== true) return fail("Please agree to the photo policy and terms.");
  const pickup = c.delivery === "pickup";
  const address = str(c.address, 300);
  const gps = (str(c.gps, 20) || "").toUpperCase() || null;
  if (!pickup && !address) return fail("Please add a delivery address or nearest landmark.");

  const details = cleanDetails(body.details, kind);
  if (kind === "individual" && !details.name) return fail("Please add the name for the journal.");
  if (kind === "couple" && (!details.hisName || !details.herName)) return fail("Please add both names for the couple journal.");
  if (spammyText(details.about, details.instructions, details.memories)) return fail("Please remove the links from your text.");

  const photoCount = Math.floor(Number(body.photoCount));
  if (!(photoCount >= 1 && photoCount <= MAX_PHOTOS[kind])) return fail(`Please add between 1 and ${MAX_PHOTOS[kind]} photos.`);

  const pencils = body.pencils !== false;
  const quantity = Math.min(50, Math.max(1, Math.floor(Number(body.quantity)) || 1));
  const pricing = await getPricing();
  const { q } = priceOf(pricing, { pencils, quantity, extras: details.extras });

  const ref = "CM-" + token(4).toUpperCase().replace(/[^A-Z0-9]/g, "X");
  const access = token(18);
  await run(
    `INSERT INTO orders (ref, access_token, kind, status, name, email, phone, city, delivery, theme, details, pencils, quantity, pages, unit_price, total_price, price_note, promo, photo_count, marketing_consent, visitor, source, customer_id, address, gps)
     VALUES (?, ?, ?, 'uploading', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
    ref,
    access,
    kind,
    name,
    mail,
    phone,
    str(c.city, 80),
    pickup ? "Pick up" : "Delivery",
    details.theme,
    JSON.stringify(details),
    pencils ? 1 : 0,
    quantity,
    pageCount(details.extras),
    q.unit,
    q.total,
    q.complete ? null : q.note,
    q.promo ? 1 : 0,
    body.marketingConsent === true ? 1 : 0,
    str(body.visitor, 40),
    info.country,
    me?.id ?? null,
    pickup ? null : address,
    pickup ? null : gps,
  );
  // remember the latest delivery details on the account for next time
  if (me) {
    await run(
      "UPDATE customers SET phone = ?, city = COALESCE(?, city), address = COALESCE(?, address), gps = COALESCE(?, gps), updated_at = datetime('now') WHERE id = ?",
      phone,
      str(c.city, 80),
      pickup ? null : address,
      pickup ? null : gps,
      me.id,
    ).catch(() => undefined);
  }
  return ok({ ref, token: access });
}
