import crypto from "node:crypto";
import { all, get, run } from "@/lib/db";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/security";
import { currentCustomer } from "@/lib/customers";
import { artworkEnabled, drawLineArt } from "@/lib/artwork";
import { deleteFolder, saveFile } from "@/lib/storage";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Per account per day, and for the whole site per day, so previews never use up the allowance kept for orders. */
const PER_CUSTOMER = Number(process.env.ART_PREVIEW_PER_CUSTOMER || 6);
const SITE_DAILY = Number(process.env.ART_PREVIEW_DAILY_LIMIT || 30);

/** A customer turns one of their photos into an AI colouring portrait while ordering. */
export async function POST(req: Request) {
  const me = await currentCustomer();
  const admin = me ? null : await requireAdmin();
  if (!me && !admin) return fail("Please sign in to make AI portraits.", 401);
  // Paused for customers while bookings are designed by our team. Set CUSTOMER_AI_PORTRAITS=on to bring it back.
  if (me && !admin && process.env.CUSTOMER_AI_PORTRAITS !== "on") return fail("AI portraits aren't available yet. Our team creates your portraits after you book.", 403);
  if (!artworkEnabled()) return fail("AI portraits aren't available right now. Your sketch preview is used instead.", 503);

  const body = (await req.json().catch(() => ({}))) as { image?: unknown; people?: unknown };
  const m = typeof body.image === "string" ? /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(body.image) : null;
  if (!m) return fail("Please choose a photo first.");
  if (m[2].length > 4_000_000) return fail("That photo is too large.");
  const people = body.people === "two" ? "two" : "one";

  if (me) {
    const mine = await get<{ n: number }>("SELECT COUNT(*) n FROM art_previews WHERE customer_id = ? AND created_at >= datetime('now', '-1 day')", me.id);
    if ((mine?.n ?? 0) >= PER_CUSTOMER)
      return fail(`You've made ${PER_CUSTOMER} AI portraits today, the daily maximum. You can still send your order: we make the final artwork for every photo.`, 429);
    const site = await get<{ n: number }>("SELECT COUNT(*) n FROM art_previews WHERE customer_id IS NOT NULL AND created_at >= datetime('now', '-1 day')");
    if ((site?.n ?? 0) >= SITE_DAILY)
      return fail("AI portraits are very busy today. You can still send your order: we make the final artwork for every photo.", 429);
  }

  const out = await drawLineArt(Buffer.from(m[2], "base64"), m[1], people);
  if ("error" in out) {
    const used = /allowance/i.test(out.error);
    return fail(used ? "AI portraits are resting for today. You can still send your order: we make the final artwork for every photo." : "The AI portrait didn't work this time. Please try again.", used ? 429 : 502);
  }

  const id = crypto.randomBytes(12).toString("base64url");
  const saved = await saveFile(`previews/${id}/portrait.png`, out.data, out.mimeType);
  await run("INSERT INTO art_previews (id, customer_id, url, pathname, people) VALUES (?, ?, ?, ?, ?)", id, me?.id ?? null, saved.url, saved.pathname, people);

  // tidy: previews nobody used within a week are deleted
  const old = await all<{ id: string }>("SELECT id FROM art_previews WHERE used = 0 AND created_at < datetime('now', '-7 days') LIMIT 20").catch(() => []);
  for (const o of old) {
    await deleteFolder(`previews/${o.id}/`).catch(() => undefined);
    await run("DELETE FROM art_previews WHERE id = ?", o.id).catch(() => undefined);
  }

  return ok({ id, image: `data:${out.mimeType};base64,${out.data.toString("base64")}` });
}
