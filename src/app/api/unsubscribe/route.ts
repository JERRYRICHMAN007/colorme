import { run } from "@/lib/db";
import { fail, ok } from "@/lib/api";
import { str } from "@/lib/security";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const t = str(body.token, 64);
  if (!t) return fail("Missing link token.");
  const res = await run("UPDATE early_access SET marketing_consent = 0 WHERE unsubscribe_token = ?", t);
  if (!res.changes) return fail("This unsubscribe link is not valid.");
  if (body.deleteAll === true) await run("DELETE FROM early_access WHERE unsubscribe_token = ?", t);
  return ok();
}
