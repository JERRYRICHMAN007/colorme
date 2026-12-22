import { run } from "@/lib/db";
import { jsonOrNull } from "@/lib/api";
import { clientInfo, dailyVisitorHash, rateLimit, str } from "@/lib/security";

/** Whitelisted analytics events. Anything else is dropped. */
const EVENTS = new Set([
  "pageview",
  "explore_page_view",
  "advert_play",
  "cookie_consent",
  "journal_page_flip",
  "review_calculator_used",
  "sketch_demo_used",
  "survey_start",
  "survey_complete",
  "early_access_submit",
  "edition_vote",
  "price_response",
  "contact_submit",
  "feedback_submit",
  "cta_click",
  "share_click",
  "experiment_exposure",
  "builder_start",
  "builder_theme",
  "builder_photo",
  "builder_preview",
  "builder_coloured",
  "builder_print",
  "booking_submit",
  "before_after_used",
  "order_type",
  "order_photo",
  "order_review",
  "order_submit",
]);

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;

function device(ua: string) {
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobi|android|iphone/i.test(ua)) return "mobile";
  return "desktop";
}

function sourceFrom(referrer: string | null, utm: string | null): string {
  if (utm) return utm.toLowerCase();
  if (!referrer) return "direct";
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    if (/instagram/.test(host)) return "instagram";
    if (/tiktok/.test(host)) return "tiktok";
    if (/facebook|fb\./.test(host)) return "facebook";
    if (/pinterest/.test(host)) return "pinterest";
    if (/whatsapp|wa\.me/.test(host)) return "whatsapp";
    if (/t\.co|twitter|x\.com/.test(host)) return "x";
    if (/google/.test(host)) return "google";
    if (/bing|duckduckgo|yahoo/.test(host)) return "search";
    return host;
  } catch {
    return "other";
  }
}

export async function POST(req: Request) {
  const info = await clientInfo();
  if (BOT_UA.test(info.ua)) return new Response(null, { status: 204 });
  if (!rateLimit(`event:${info.ip}`, 120, 60 * 1000)) return new Response(null, { status: 204 });

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(await req.text());
  } catch {
    return new Response(null, { status: 204 });
  }
  const name = String(body.name || "");
  if (!EVENTS.has(name)) return new Response(null, { status: 204 });

  const referrer = str(body.referrer, 300);
  // Only count external referrers as a traffic source.
  const host = new URL(req.url).host;
  const external = referrer && !referrer.includes(host) ? referrer : null;

  await run(
    "INSERT INTO events(name, path, day_hash, visitor, session, referrer, source, country, device, variants, props) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
    name,
    str(body.path, 200),
    dailyVisitorHash(info.ip, info.ua),
    str(body.visitor, 64),
    str(body.session, 64),
    external,
    name === "pageview" ? sourceFrom(external, str(body.utm, 60)) : null,
    info.country || str(body.country, 4),
    device(info.ua),
    jsonOrNull(body.variants),
    jsonOrNull(body.props),
  );
  return new Response(null, { status: 204 });
}
