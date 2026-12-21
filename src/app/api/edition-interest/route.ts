import { run } from "@/lib/db";
import { fail, jsonOrNull, ok, publicForm } from "@/lib/api";
import { getContent } from "@/lib/content";
import { str } from "@/lib/security";

const RESPONSES = new Set(["yes", "maybe", "no", "favourite"]);

export async function POST(req: Request) {
  const g = await publicForm(req, "edition", 30);
  if (g instanceof Response) return g;
  const { body, info } = g;

  const edition = (await getContent("editions")).find((e) => e.id === body.edition);
  if (!edition) return fail("Unknown edition.");
  const response = String(body.response);
  if (!RESPONSES.has(response)) return fail("Unknown response.");
  const currency = body.currency === "USD" ? "USD" : "GHS";
  const price = Number(body.price);
  if (response !== "favourite" && !edition.pricePoints[currency].includes(price)) return fail("Unknown price.");

  await run(
    "INSERT INTO edition_interest(edition, currency, price_shown, response, country, visitor, variants) VALUES(?,?,?,?,?,?,?)",
    edition.id,
    currency,
    response === "favourite" ? null : price,
    response,
    str(body.country, 60) || info.country,
    str(body.visitor, 64),
    jsonOrNull(body.variants),
  );
  return ok();
}
