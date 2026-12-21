import { get } from "@/lib/db";
import { requireAdmin } from "@/lib/security";
import { readFile } from "@/lib/storage";

/** Streams one private order photo to a signed-in admin. ?download=1 saves it as a file. */
export async function GET(req: Request, ctx: { params: Promise<{ ref: string; id: string }> }) {
  if (!(await requireAdmin())) return new Response("Not signed in", { status: 401 });
  const { ref, id } = await ctx.params;
  const art = !!new URL(req.url).searchParams.get("art");
  const row = await get<{ url: string; art_url: string | null; position: number; content_type: string | null }>(
    "SELECT p.url, p.art_url, p.position, p.content_type FROM order_photos p JOIN orders o ON o.id = p.order_id WHERE o.ref = ? AND p.id = ?",
    ref,
    Number(id),
  );
  if (!row || (art && !row.art_url)) return new Response("Not found", { status: 404 });
  const file = await readFile(art ? row.art_url! : row.url);
  if (!file) return new Response("File missing", { status: 404 });
  const ext = (file.contentType.split("/")[1] || "jpg").replace("jpeg", "jpg");
  const headers: Record<string, string> = { "Content-Type": file.contentType, "Cache-Control": art ? "private, no-cache" : "private, max-age=3600", "X-Robots-Tag": "noindex" };
  if (new URL(req.url).searchParams.get("download")) headers["Content-Disposition"] = `attachment; filename="${ref}-${art ? "artwork" : "photo"}-${row.position + 1}.${ext}"`;
  return new Response(file.body as BodyInit, { headers });
}
