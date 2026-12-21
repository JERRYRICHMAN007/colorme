import { requireAdmin } from "@/lib/security";
import { clearArtwork, generateArtwork } from "@/lib/artwork";
import { getOrder } from "@/lib/orders-server";
import { run } from "@/lib/db";

export const runtime = "nodejs";
export const maxDuration = 120;

/**
 * Admin only. One photo per request (keeps each call well inside serverless time limits):
 *   POST { photoId, note? }            → generate / regenerate that photo's artwork
 *   POST { photoId, action: "clear" }  → remove it (printing falls back to the automatic sketch)
 */
export async function POST(req: Request, ctx: { params: Promise<{ ref: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return Response.json({ ok: false, error: "Not signed in" }, { status: 401 });
  const { ref } = await ctx.params;
  const order = await getOrder(ref);
  if (!order) return Response.json({ ok: false, error: "Order not found" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as { photoId?: unknown; note?: unknown; action?: unknown; image?: unknown; quality?: unknown };
  const photoId = Number(body.photoId);
  if (!Number.isInteger(photoId) || photoId <= 0) return Response.json({ ok: false, error: "Missing photo" }, { status: 400 });

  if (body.action === "clear") {
    await clearArtwork(ref, photoId);
    return Response.json({ ok: true });
  }
  const note = typeof body.note === "string" ? body.note.trim() : "";
  // optional head-and-chest crop made in the admin's browser (JPEG data URL, max ~3 MB)
  let crop: Buffer | undefined;
  if (typeof body.image === "string") {
    const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(body.image);
    if (m && m[2].length < 4_000_000) crop = Buffer.from(m[2], "base64");
  }
  const result = await generateArtwork(ref, photoId, note, { crop, best: body.quality === "best" });
  if (result.ok) {
    await run(
      "UPDATE orders SET admin_note = trim(coalesce(admin_note, '') || char(10) || ?) WHERE id = ?",
      `${new Date().toISOString().slice(0, 16).replace("T", " ")} Artwork generated (photo id ${photoId})${note ? `: ${note.slice(0, 80)}` : ""}`,
      order.id,
    ).catch(() => undefined);
  }
  return Response.json(result, { status: result.ok ? 200 : 502 });
}
