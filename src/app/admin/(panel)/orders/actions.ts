"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { run } from "@/lib/db";
import { requireAdmin, str } from "@/lib/security";
import { decisionEmail, notifyAddress, sendEmail, statusEmail } from "@/lib/email";
import { whatsappTeam } from "@/lib/whatsapp";
import { getOrder, priceLineOf, statusUrl } from "@/lib/orders-server";
import { ORDER_STATUSES, STATUS_LABEL, type Pricing } from "@/lib/orders";
import { deleteFolder } from "@/lib/storage";
import { getPricing, savePricing } from "@/lib/pricing-store";
import { setOrdersOpen } from "@/lib/launch";

/** Admin switch: open ordering to the public, or show "coming soon". */
export async function toggleOrdersOpen(form: FormData) {
  await guard();
  await setOrdersOpen(form.get("open") === "1");
  for (const p of ["/", "/create", "/editions", "/admin/orders"]) revalidatePath(p);
}

/** Sends a test email and WhatsApp alert to the team, so you can see notifications work. */
export async function sendTestAlert() {
  await guard();
  const to = notifyAddress();
  const mail = to ? await sendEmail(to, "Color Me test alert", `<p>This is a test. New-order emails will arrive here.</p>`) : { ok: false, status: "" };
  const wa = await whatsappTeam("Color Me test alert: new-order WhatsApp messages will arrive here.");
  const e = mail.ok ? "Email sent ✓" : mail.status.startsWith("failed") ? "Email failed" : "Email not set up";
  const [sent, total] = wa.split(" ")[0].split("/");
  const w = wa === "not set up" ? "WhatsApp not set up" : sent === total ? "WhatsApp sent ✓" : `WhatsApp ${sent}/${total} sent`;
  redirect(`/admin/orders?test=${encodeURIComponent(`${e} · ${w}`)}`);
}

async function guard() {
  if (!(await requireAdmin())) throw new Error("Not authorised");
}

const back = (ref: string) => {
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${ref}`);
};

/** Accept or reject a submitted order, and email the customer the decision. */
export async function decideOrder(form: FormData) {
  await guard();
  const ref = String(form.get("ref"));
  const accepted = form.get("decision") === "accept";
  const message = str(form.get("message"), 2000) || "";
  const order = await getOrder(ref);
  if (!order) return;

  const finalTotal = Number(form.get("total"));
  if (accepted && finalTotal > 0) {
    await run("UPDATE orders SET total_price = ?, price_note = NULL WHERE id = ?", finalTotal, order.id);
  }
  await run("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?", accepted ? "accepted" : "rejected", order.id);
  const fresh = (await getOrder(ref))!;

  let emailStatus = "not sent";
  if (form.get("notify") === "on") {
    const r = await sendEmail(
      fresh.email,
      accepted ? `Your Color Me journal order ${ref} is accepted` : `About your Color Me journal order ${ref}`,
      decisionEmail({ ref, name: fresh.name, accepted, message, statusUrl: statusUrl(fresh), priceLine: priceLineOf(fresh) }),
    );
    emailStatus = r.status;
  }
  const log = `${new Date().toISOString().slice(0, 16).replace("T", " ")} ${accepted ? "Accepted" : "Rejected"} (email: ${emailStatus})${message ? `: ${message}` : ""}`;
  await run("UPDATE orders SET admin_note = trim(coalesce(admin_note, '') || char(10) || ?) WHERE id = ?", log, order.id);
  back(ref);
}

export async function setOrderStatus(form: FormData) {
  await guard();
  const ref = String(form.get("ref"));
  const status = String(form.get("status"));
  if (!(ORDER_STATUSES as readonly string[]).includes(status)) return;
  const order = await getOrder(ref);
  if (!order) return;
  await run("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?", status, order.id);
  const message = str(form.get("message"), 2000) || "";
  let emailStatus = "not sent";
  if (form.get("notify") === "on") {
    const r = await sendEmail(order.email, `Update on your Color Me journal order ${ref}`, statusEmail({ ref, name: order.name, label: STATUS_LABEL[status], message, statusUrl: statusUrl(order) }));
    emailStatus = r.status;
  }
  const log = `${new Date().toISOString().slice(0, 16).replace("T", " ")} Status: ${STATUS_LABEL[status]} (email: ${emailStatus})${message ? `: ${message}` : ""}`;
  await run("UPDATE orders SET admin_note = trim(coalesce(admin_note, '') || char(10) || ?) WHERE id = ?", log, order.id);
  back(ref);
}

export async function addOrderNote(form: FormData) {
  await guard();
  const ref = String(form.get("ref"));
  const note = str(form.get("note"), 2000);
  if (!note) return;
  await run(
    "UPDATE orders SET admin_note = trim(coalesce(admin_note, '') || char(10) || ?) WHERE ref = ?",
    `${new Date().toISOString().slice(0, 16).replace("T", " ")} Note: ${note}`,
    ref,
  );
  back(ref);
}

/** Permanently removes the order and every stored photo/proof. */
export async function deleteOrder(form: FormData) {
  await guard();
  const ref = String(form.get("ref"));
  if (form.get("confirm") !== ref) return;
  const order = await getOrder(ref);
  if (!order) return;
  await deleteFolder(`orders/${order.ref}/`);
  await run("DELETE FROM order_photos WHERE order_id = ?", order.id);
  await run("DELETE FROM orders WHERE id = ?", order.id);
  revalidatePath("/admin/orders");
  redirect("/admin/orders");
}

/** Delete only the photos (e.g. after the journal is printed), keeping the order record. */
export async function deleteOrderPhotos(form: FormData) {
  await guard();
  const ref = String(form.get("ref"));
  const order = await getOrder(ref);
  if (!order) return;
  await deleteFolder(`orders/${order.ref}/`);
  await run("DELETE FROM order_photos WHERE order_id = ?", order.id);
  await run(
    "UPDATE orders SET admin_note = trim(coalesce(admin_note, '') || char(10) || ?) WHERE id = ?",
    `${new Date().toISOString().slice(0, 16).replace("T", " ")} Photos deleted`,
    order.id,
  );
  back(ref);
}

export type PricingResult = { ok: boolean; message: string };

const num = (v: FormDataEntryValue | null) => {
  const n = Number(String(v ?? "").trim());
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
};

export async function savePricingAction(_prev: PricingResult | null, form: FormData): Promise<PricingResult> {
  await guard();
  const cur = await getPricing();
  const fields = {
    wS: num(form.get("withSingle")),
    wM: num(form.get("withMulti")),
    oS: num(form.get("withoutSingle")),
    oM: num(form.get("withoutMulti")),
    pW: num(form.get("promoWith")),
    pO: num(form.get("promoWithout")),
    pages: num(form.get("standardPages")),
  };
  if (Object.values(fields).some((v) => v === null)) return { ok: false, message: "Every price must be a number (0 or more)." };
  const extraRaw = String(form.get("extraPagePrice") ?? "").trim();
  const extra = extraRaw === "" ? null : num(extraRaw);
  if (extraRaw !== "" && extra === null) return { ok: false, message: "Extra page price must be a number, or empty." };
  const p: Pricing = {
    ...cur,
    standardPages: Math.max(1, Math.round(fields.pages!)),
    withPencils: { single: fields.wS!, multi: fields.wM! },
    withoutPencils: { single: fields.oS!, multi: fields.oM! },
    promo: { active: form.get("promoActive") === "on", label: str(form.get("promoLabel"), 40) || "Promo", withPencils: fields.pW!, withoutPencils: fields.pO! },
    extraPagePrice: extra,
  };
  await savePricing(p);
  revalidatePath("/admin/pricing");
  revalidatePath("/create");
  revalidatePath("/editions");
  revalidatePath("/");
  return { ok: true, message: "Prices saved. The website shows them now." };
}
