import crypto from "node:crypto";
import { run } from "@/lib/db";
import { fail, ok } from "@/lib/api";
import { emailData, getOrder, getPhotos, statusUrl } from "@/lib/orders-server";
import { newOrderAdminEmail, notifyAddress, orderReceivedEmail, sendEmail, siteUrl } from "@/lib/email";
import { whatsappTeam } from "@/lib/whatsapp";

const same = (a: string, b: string) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Final step: lock the order, then email the owner and the customer. */
export async function POST(req: Request, ctx: { params: Promise<{ ref: string }> }) {
  const { ref } = await ctx.params;
  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {}
  const order = await getOrder(ref);
  if (!order || !same(String(body.token || ""), order.access_token)) return fail("Order not found.", 404);
  if (order.status !== "uploading") return ok({ ref: order.ref, already: true, statusUrl: statusUrl(order) });

  const photos = await getPhotos(order.id);
  if (!photos.length) return fail("Your photos didn't upload. Please try again.");

  await run("UPDATE orders SET status = 'submitted', photo_count = ?, updated_at = datetime('now') WHERE id = ?", photos.length, order.id);
  const fresh = (await getOrder(ref))!;
  const data = emailData(fresh);

  const results: string[] = [];
  const to = notifyAddress();
  if (to) {
    const r = await sendEmail(to, `New journal order ${fresh.ref} from ${fresh.name}`, newOrderAdminEmail(data), fresh.email);
    results.push(`owner: ${r.status}`);
  } else results.push("owner: no ORDER_NOTIFY_EMAIL set");
  const w = await whatsappTeam(
    `New Color Me order ${fresh.ref}\n${data.kind === "couple" ? "Couple" : "Individual"} journal, ${data.quantity} ${data.quantity === 1 ? "copy" : "copies"}, ${data.photoCount} photo${data.photoCount === 1 ? "" : "s"}\n${data.priceLine}\nReview: ${siteUrl()}/admin/orders/${fresh.ref}`,
  );
  results.push(`whatsapp: ${w}`);
  const c = await sendEmail(fresh.email, `We've received your Color Me journal order (${fresh.ref})`, orderReceivedEmail(data));
  results.push(`customer: ${c.status}`);
  await run("UPDATE orders SET email_status = ? WHERE id = ?", results.join("; "), order.id);

  return ok({ ref: fresh.ref, statusUrl: statusUrl(fresh) });
}
