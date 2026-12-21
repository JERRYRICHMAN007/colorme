import { run } from "@/lib/db";
import { fail, jsonOrNull, ok, publicForm } from "@/lib/api";
import { getContent } from "@/lib/content";
import { str } from "@/lib/security";

export async function POST(req: Request) {
  const g = await publicForm(req, "survey", 5);
  if (g instanceof Response) return g;
  const { body, info } = g;

  const questions = await getContent("survey");
  const raw = (body.answers ?? {}) as Record<string, unknown>;
  const answers: Record<string, unknown> = {};

  // Keep only known question ids, and clean values by type.
  for (const q of questions) {
    const v = raw[q.id];
    if (v === undefined || v === null || v === "") continue;
    if (q.type === "multi") {
      if (Array.isArray(v)) answers[q.id] = v.map((x) => str(x, 200)).filter(Boolean).slice(0, 20);
    } else if (q.type === "scale") {
      const n = Number(v);
      if (n >= 1 && n <= 5) answers[q.id] = n;
    } else if (q.type === "price-test") {
      const o = v as { price?: unknown; answer?: unknown };
      const price = Number(o?.price);
      const answer = str(o?.answer, 50);
      if (price > 0 && answer) answers[q.id] = { price, answer };
    } else if (q.type === "text") {
      const s = str(v, 2000);
      if (s) answers[q.id] = s;
    } else {
      const s = str(v, 200);
      if (s) answers[q.id] = s;
    }
    const other = str(raw[`${q.id}__other`], 300);
    if (other) answers[`${q.id}__other`] = other;
  }

  const missing = questions.filter((q) => q.required && answers[q.id] === undefined);
  if (missing.length) return fail(`Please answer: ${missing.map((m) => m.prompt).join(" / ")}`);

  const country = str(body.country, 60) || info.country;
  const currency = body.currency === "USD" ? "USD" : "GHS";

  await run(
    "INSERT INTO survey_responses(country, currency, answers, variants, source, visitor) VALUES(?,?,?,?,?,?)",
    country,
    currency,
    JSON.stringify(answers),
    jsonOrNull(body.variants),
    str(body.source, 200),
    str(body.visitor, 64),
  );
  return ok();
}
