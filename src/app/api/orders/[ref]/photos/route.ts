import crypto from "node:crypto";
import { get, run } from "@/lib/db";
import { fail, ok } from "@/lib/api";
import { clientInfo, rateLimit } from "@/lib/security";
import { getOrder, getPhotos } from "@/lib/orders-server";
import { MAX_PHOTOS, MAX_PHOTO_BYTES } from "@/lib/orders";
import { saveFile } from "@/lib/storage";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

const same = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Upload one photo for an order that is still being created. */
export async function POST(req: Request, ctx: { params: Promise<{ ref: string }> }) {
  const { ref } = await ctx.params;
  const info = await clientInfo();
  if (!rateLimit(`photo:${info.ip}`, 60, 10 * 60 * 1000)) return fail("Too many uploads. Please wait a few minutes.", 429);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail("The upload could not be read. Please try again.");
  }
  const order = await getOrder(ref);
  const t = String(form.get("token") || "");
  if (!order || !same(t, order.access_token)) return fail("Order not found.", 404);
  if (order.status !== "uploading") return fail("This order has already been submitted.", 409);

  const file = form.get("file");
  if (!(file instanceof File)) return fail("No photo was sent.");
  const ext = TYPES[file.type];
  if (!ext) return fail("Please upload JPG, PNG or WebP photos.");
  if (file.size > MAX_PHOTO_BYTES) return fail("That photo is too large.");

  const position = Math.floor(Number(form.get("position")));
  const max = MAX_PHOTOS[order.kind];
  if (!(position >= 0 && position < max)) return fail("Invalid photo position.");
  const personRaw = String(form.get("person") || "");
  const person = order.kind === "couple" ? (["him", "her", "both"].includes(personRaw) ? personRaw : "both") : "me";

  const existing = await getPhotos(order.id);
  if (existing.some((p) => p.position === position)) return ok({ duplicate: true });
  if (existing.length >= max) return fail(`You can upload up to ${max} photos.`);

  const buf = Buffer.from(await file.arrayBuffer());
  // Check the file really is an image (magic bytes), not just labelled as one.
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8;
  const isPng = buf.subarray(0, 4).toString("hex") === "89504e47";
  const isWebp = buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
  if (!(isJpg || isPng || isWebp)) return fail("That file isn't a valid photo.");

  const saved = await saveFile(`orders/${order.ref}/photo-${String(position + 1).padStart(2, "0")}.${ext}`, buf, file.type);
  // An AI portrait the customer made while ordering: only one the server created for this same account.
  const previewId = String(form.get("artPreview") || "").slice(0, 40);
  const art = previewId
    ? await get<{ url: string; pathname: string }>(
        "SELECT url, pathname FROM art_previews WHERE id = ? AND used = 0 AND (customer_id = ? OR (customer_id IS NULL AND ? IS NULL))",
        previewId,
        order.customer_id ?? null,
        order.customer_id ?? null,
      )
    : null;
  await run(
    `INSERT INTO order_photos (order_id, position, person, url, pathname, content_type, size, art_url, art_pathname, art_status, art_updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ${art ? "datetime('now')" : "NULL"})`,
    order.id,
    position,
    person,
    saved.url,
    saved.pathname,
    file.type,
    buf.length,
    art?.url ?? null,
    art?.pathname ?? null,
    art ? "done" : null,
  );
  if (art) await run("UPDATE art_previews SET used = 1 WHERE id = ?", previewId);
  return ok({ position });
}
