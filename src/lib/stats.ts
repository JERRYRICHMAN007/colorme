import "server-only";
import { all, get } from "./db";
import { getContent } from "./content";

export type Filters = { from?: string; to?: string; country?: string; format?: string };

/** Build a WHERE clause for a table with created_at + country columns. */
function where(f: Filters, opts: { country?: boolean; formatOn?: "survey" | "ea" } = { country: true }) {
  const parts: string[] = [];
  const params: (string | number)[] = [];
  if (f.from) { parts.push("created_at >= ?"); params.push(`${f.from} 00:00:00`); }
  if (f.to) { parts.push("created_at <= ?"); params.push(`${f.to} 23:59:59`); }
  if (opts.country !== false && f.country) { parts.push("country = ?"); params.push(f.country); }
  if (f.format && opts.formatOn === "survey") { parts.push("json_extract(answers, '$.format') = ?"); params.push(f.format); }
  if (f.format && opts.formatOn === "ea") { parts.push("format = ?"); params.push(f.format); }
  return { sql: parts.length ? `WHERE ${parts.join(" AND ")}` : "", params };
}
const and = (w: { sql: string } | string, extra: string) => { const s = typeof w === "string" ? w : w.sql; return s ? `${s} AND ${extra}` : `WHERE ${extra}`; };

const COUNTRY_NAMES: Record<string, string> = { GH: "Ghana", NG: "Nigeria", GB: "United Kingdom", US: "United States", CA: "Canada", KE: "Kenya", ZA: "South Africa", DE: "Germany" };
export const countryName = (c: string | null) => (c ? COUNTRY_NAMES[c] || c : "Unknown");

/* ---------------- Audience ---------------- */

export async function audience(f: Filters) {
  const w = where(f, { country: false });
  const pv = and(w, "name = 'pageview'");
  const total = (await get<{ n: number }>(`SELECT COUNT(*) n FROM events ${pv}`, ...w.params))!.n;
  // unique visitors = distinct (day, daily hash) pairs, a cookieless approximation
  const unique = (await get<{ n: number }>(`SELECT COUNT(DISTINCT substr(created_at,1,10) || day_hash) n FROM events ${pv}`, ...w.params))!.n;
  const withId = (await get<{ n: number }>(`SELECT COUNT(DISTINCT visitor) n FROM events ${and(pv, "visitor IS NOT NULL")}`, ...w.params))!.n;
  const returning = (await get<{ n: number }>(
    `SELECT COUNT(*) n FROM (SELECT visitor FROM events ${and(pv, "visitor IS NOT NULL")} GROUP BY visitor HAVING COUNT(DISTINCT substr(created_at,1,10)) > 1)`,
    ...w.params,
  ))!.n;
  const daily = (await all<{ d: string; views: number; visitors: number }>(
    `SELECT substr(created_at,1,10) d, COUNT(*) views, COUNT(DISTINCT day_hash) visitors FROM events ${pv} GROUP BY d ORDER BY d DESC LIMIT 30`,
    ...w.params,
  )).reverse();
  const sources = await all<{ label: string; n: number }>(`SELECT COALESCE(source,'direct') label, COUNT(DISTINCT substr(created_at,1,10)||day_hash) n FROM events ${pv} GROUP BY label ORDER BY n DESC LIMIT 12`, ...w.params);
  const countriesEv = await all<{ label: string; n: number }>(`SELECT COALESCE(country,'Unknown') label, COUNT(DISTINCT substr(created_at,1,10)||day_hash) n FROM events ${pv} GROUP BY label ORDER BY n DESC LIMIT 12`, ...w.params);
  const devices = await all<{ label: string; n: number }>(`SELECT COALESCE(device,'unknown') label, COUNT(DISTINCT substr(created_at,1,10)||day_hash) n FROM events ${pv} GROUP BY label ORDER BY n DESC`, ...w.params);
  const pages = await all<{ label: string; n: number }>(`SELECT COALESCE(path,'/') label, COUNT(*) n FROM events ${pv} GROUP BY label ORDER BY n DESC LIMIT 12`, ...w.params);
  // Countries people told us (survey + early access) — useful when hosting doesn't supply geo headers.
  const declared = await all<{ label: string; n: number }>(
    `SELECT country label, COUNT(*) n FROM (SELECT country, created_at FROM survey_responses UNION ALL SELECT country, created_at FROM early_access) ${where(f, { country: false }).sql ? where(f, { country: false }).sql + " AND country IS NOT NULL" : "WHERE country IS NOT NULL"} GROUP BY country ORDER BY n DESC LIMIT 12`,
    ...where(f, { country: false }).params,
  );
  // cookie banner choices (latest choice per browser session)
  const cookieRows = await all<{ choice: string; n: number }>(
    `SELECT json_extract(props,'$.choice') choice, COUNT(DISTINCT COALESCE(session, id)) n FROM events ${and(w, "name = 'cookie_consent'")} GROUP BY choice`,
    ...w.params,
  );
  const cookies = {
    accepted: cookieRows.find((r) => r.choice === "accepted")?.n ?? 0,
    declined: cookieRows.find((r) => r.choice === "declined")?.n ?? 0,
  };
  return { total, unique, withId, returning, cookies, daily, sources, countries: countriesEv.map((c) => ({ ...c, label: countryName(c.label) })), declared, devices, pages };
}

/* ---------------- Funnel ---------------- */

async function uniqueFor(names: string[], f: Filters) {
  const w = where(f, { country: false });
  return (await get<{ n: number }>(
    `SELECT COUNT(DISTINCT substr(created_at,1,10)||day_hash) n FROM events ${and(w, `name IN (${names.map(() => "?").join(",")})`)}`,
    ...w.params,
    ...names,
  ))!.n;
}

export async function funnel(f: Filters) {
  const ea = where(f, { formatOn: "ea" });
  const sv = where(f, { formatOn: "survey" });
  const visitors = await uniqueFor(["pageview"], f);
  const explorers = await uniqueFor(["explore_page_view", "journal_page_flip", "sketch_demo_used", "review_calculator_used", "builder_start", "builder_preview"], f);
  const builders = await uniqueFor(["builder_preview"], f);
  const bw = where(f);
  const bookingRow = (await get<{ n: number; q: number | null }>(`SELECT COUNT(*) n, SUM(quantity) q FROM bookings ${and(bw, "status != 'cancelled'")}`, ...bw.params))!;
  const interested = await uniqueFor(["cta_click", "price_response", "edition_vote", "survey_start", "share_click"], f);
  const surveyStarts = await uniqueFor(["survey_start"], f);
  const respondents = (await get<{ n: number }>(`SELECT COUNT(*) n FROM survey_responses ${sv.sql}`, ...sv.params))!.n;
  const subscribers = (await get<{ n: number }>(`SELECT COUNT(*) n FROM early_access ${ea.sql}`, ...ea.params))!.n;
  const buyers = (await get<{ n: number }>(`SELECT COUNT(*) n FROM early_access ${and(ea, "purchase_interest LIKE 'Yes%'")}`, ...ea.params))!.n;
  return {
    steps: [
      { label: "Website visitors", n: visitors },
      { label: "Product explorers", n: explorers },
      { label: "Interested visitors", n: interested },
      { label: "Survey respondents", n: respondents },
      { label: "Early-access subscribers", n: subscribers },
      { label: "Potential buyers (said yes)", n: buyers },
      { label: "Built a journal preview", n: builders },
      { label: "Booked a journal", n: bookingRow.n },
      { label: "Paying customers", n: 0, note: "Sales not open yet" },
    ],
    surveyStarts,
    builders,
    bookings: bookingRow.n,
    bookedCopies: bookingRow.q || 0,
    completionRate: surveyStarts ? respondents / surveyStarts : null,
    visitorToSignup: visitors ? subscribers / visitors : null,
  };
}

/* ---------------- Survey ---------------- */

export type Dist = { label: string; n: number }[];

export async function surveyStats(f: Filters) {
  const w = where(f, { formatOn: "survey" });
  const rows = await all<{ answers: string; currency: string }>(`SELECT answers, currency FROM survey_responses ${w.sql}`, ...w.params);
  const questions = await getContent("survey");
  const parsed = rows.map((r) => ({ a: JSON.parse(r.answers) as Record<string, unknown>, cur: r.currency as "GHS" | "USD" }));

  const out = questions.map((q) => {
    const counts = new Map<string, number>();
    let answered = 0;
    let sum = 0;
    const priceRows = new Map<string, { price: number; cur: string; total: number; yes: number; dist: Record<string, number> }>();
    const texts: string[] = [];
    for (const { a, cur } of parsed) {
      const v = a[q.id];
      if (v === undefined) continue;
      answered++;
      if (q.type === "multi" && Array.isArray(v)) v.forEach((x) => counts.set(String(x), (counts.get(String(x)) || 0) + 1));
      else if (q.type === "scale") { sum += Number(v); counts.set(String(v), (counts.get(String(v)) || 0) + 1); }
      else if (q.type === "price-test") {
        const o = v as { price: number; answer: string };
        const key = `${cur}:${o.price}`;
        const r = priceRows.get(key) || { price: o.price, cur, total: 0, yes: 0, dist: {} };
        r.total++;
        if (o.answer === "Definitely" || o.answer === "Probably") r.yes++;
        r.dist[o.answer] = (r.dist[o.answer] || 0) + 1;
        priceRows.set(key, r);
      } else if (q.type === "text") texts.push(String(v));
      else counts.set(`${q.type === "price-range" ? `${cur} · ` : ""}${v}`, (counts.get(`${q.type === "price-range" ? `${cur} · ` : ""}${v}`) || 0) + 1);
      const other = a[`${q.id}__other`];
      if (other) texts.push(String(other));
    }
    const order = q.type === "price-range" ? [...(q.ranges?.GHS || []).map((x) => `GHS · ${x}`), ...(q.ranges?.USD || []).map((x) => `USD · ${x}`)] : q.type === "scale" ? ["1", "2", "3", "4", "5"] : q.options || [];
    const dist: Dist = [...counts.entries()].map(([label, n]) => ({ label, n }));
    dist.sort((x, y) => (q.type === "multi" ? y.n - x.n : order.indexOf(x.label) - order.indexOf(y.label)));
    if (q.type === "single" || q.type === "scale" || q.type === "price-range") {
      for (const o of order) if (!counts.has(o) && !(q.type === "price-range" && o.startsWith("USD") && !parsed.some((p) => p.cur === "USD"))) dist.push({ label: o, n: 0 });
      dist.sort((x, y) => order.indexOf(x.label) - order.indexOf(y.label));
    }
    return {
      q,
      answered,
      dist,
      avg: q.type === "scale" && answered ? sum / answered : null,
      price: [...priceRows.values()].sort((x, y) => (x.cur === y.cur ? x.price - y.price : x.cur.localeCompare(y.cur))),
      texts,
    };
  });
  return { total: rows.length, questions: out };
}

/* ---------------- Editions & pricing ---------------- */

export async function editionStats(f: Filters) {
  const w = where(f);
  const editions = await getContent("editions");
  const favs = await all<{ edition: string; n: number }>(`SELECT edition, COUNT(*) n FROM edition_interest ${and(w, "response='favourite'")} GROUP BY edition`, ...w.params);
  const prices = await all<{ edition: string; currency: string; price_shown: number; yes: number; maybe: number; no: number; total: number }>(
    `SELECT edition, currency, price_shown, SUM(response='yes') yes, SUM(response='maybe') maybe, SUM(response='no') no, COUNT(*) total
     FROM edition_interest ${and(w, "response IN ('yes','maybe','no')")} GROUP BY edition, currency, price_shown ORDER BY edition, currency, price_shown`,
    ...w.params,
  );
  return editions.map((e) => ({
    edition: e,
    favourites: favs.find((x) => x.edition === e.id)?.n || 0,
    prices: prices.filter((p) => p.edition === e.id),
  }));
}

/* ---------------- Customer interest ---------------- */

export async function interest(f: Filters) {
  const ea = where(f, { formatOn: "ea" });
  const sv = where(f, { formatOn: "survey" });
  const q = async (sql: string, w: ReturnType<typeof where>) => (await get<{ n: number }>(sql, ...w.params))!.n;
  return {
    signups: await q(`SELECT COUNT(*) n FROM early_access ${ea.sql}`, ea),
    optedIn: await q(`SELECT COUNT(*) n FROM early_access ${and(ea, "marketing_consent=1")}`, ea),
    purchase: await q(`SELECT COUNT(*) n FROM early_access ${and(ea, "purchase_interest LIKE 'Yes%'")}`, ea),
    gifting: await q(`SELECT COUNT(*) n FROM early_access ${and(ea, "purchase_interest LIKE '%gift%'")}`, ea) + await q(`SELECT COUNT(*) n FROM survey_responses ${and(sv, "json_extract(answers,'$.buyer') IN ('As a gift','Both')")}`, sv),
    personalised: await q(`SELECT COUNT(*) n FROM survey_responses ${and(sv, "json_extract(answers,'$.portrait') LIKE 'Yes%'")}`, sv),
    referred: await q(`SELECT COUNT(*) n FROM early_access ${and(ea, "referred_by IS NOT NULL")}`, ea),
    formats: await all<{ label: string; n: number }>(`SELECT COALESCE(format,'Not sure') label, COUNT(*) n FROM early_access ${ea.sql} GROUP BY label ORDER BY n DESC`, ...ea.params),
    interests: await all<{ label: string; n: number }>(`SELECT COALESCE(purchase_interest,'Just curious') label, COUNT(*) n FROM early_access ${ea.sql} GROUP BY label ORDER BY n DESC`, ...ea.params),
    topReferrers: await all<{ label: string; n: number }>(
      `SELECT r.first_name || ' (' || r.ref_code || ')' label, COUNT(*) n FROM early_access e JOIN early_access r ON r.ref_code = e.referred_by ${ea.sql.replace(/created_at/g, "e.created_at").replace(/country/g, "e.country").replace(/format/g, "e.format")} GROUP BY r.id ORDER BY n DESC LIMIT 5`,
      ...ea.params,
    ),
  };
}

/* ---------------- Feedback ---------------- */

const STOP = new Set("the a an and or but to of in on for with is it its this that i im i'm my me we you your be would could should will can more less very really just so like love have has had not no yes do does did are was were if as at by from about what which who how when there their they them our us also some any all one get make much many want need would it's dont don't than then too only".split(" "));

export function themes(texts: string[], top = 15): Dist {
  const counts = new Map<string, number>();
  for (const t of texts) {
    const words = new Set(t.toLowerCase().replace(/[^a-z\s'-]/g, " ").split(/\s+/).filter((w) => w.length > 3 && !STOP.has(w)));
    for (const w of words) counts.set(w, (counts.get(w) || 0) + 1);
  }
  return [...counts.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, top).map(([label, n]) => ({ label, n }));
}

export async function feedbackStats(f: Filters) {
  const w = where(f);
  const rows = await all<{ love: string | null; improve: string | null; add_features: string | null; suggestions: string | null; impression: string | null; likelihood: number | null; status: string }>(
    `SELECT love, improve, add_features, suggestions, impression, likelihood, status FROM feedback ${and(w, "status != 'spam'")}`,
    ...w.params,
  );
  const lik = rows.filter((r) => r.likelihood !== null).map((r) => r.likelihood!);
  const impressions = new Map<string, number>();
  rows.forEach((r) => r.impression && impressions.set(r.impression, (impressions.get(r.impression) || 0) + 1));
  return {
    total: rows.length,
    pending: rows.filter((r) => r.status === "pending").length,
    avgLikelihood: lik.length ? lik.reduce((a, b) => a + b, 0) / lik.length : null,
    // Net Promoter-style split on purchase likelihood
    high: lik.filter((x) => x >= 9).length,
    low: lik.filter((x) => x <= 6).length,
    impressions: ["I love it", "I like it", "It's okay", "Not for me"].map((label) => ({ label, n: impressions.get(label) || 0 })),
    positiveThemes: themes(rows.map((r) => r.love || "")),
    negativeThemes: themes(rows.map((r) => r.improve || "")),
    requestedThemes: themes(rows.flatMap((r) => [r.add_features || "", r.suggestions || ""])),
  };
}

/* ---------------- Experiments ---------------- */

export async function experimentStats(f: Filters) {
  const exps = await getContent("experiments");
  const w = where(f, { country: false });
  return Promise.all(exps.map(async (e) => ({
    e,
    variants: await Promise.all(e.variants.map(async (v) => {
      const path = `$.${e.id}`;
      const exposed = (await get<{ n: number }>(
        `SELECT COUNT(DISTINCT substr(created_at,1,10)||day_hash) n FROM events ${and(w, "name='pageview' AND json_extract(variants, ?) = ?")}`,
        ...w.params, path, v.id,
      ))!.n;
      const signups = (await get<{ n: number }>(`SELECT COUNT(*) n FROM early_access ${and(where(f, { country: false }), "json_extract(variants, ?) = ?")}`, ...where(f, { country: false }).params, path, v.id))!.n;
      const surveys = (await get<{ n: number }>(`SELECT COUNT(*) n FROM survey_responses ${and(where(f, { country: false }), "json_extract(variants, ?) = ?")}`, ...where(f, { country: false }).params, path, v.id))!.n;
      return { v, exposed, signups, surveys, rate: exposed ? signups / exposed : null, surveyRate: exposed ? surveys / exposed : null };
    })),
  })));
}

/* ---------------- Filters helpers ---------------- */

export async function filterOptions() {
  const countries = (await all<{ c: string }>(
    "SELECT DISTINCT country c FROM (SELECT country FROM survey_responses UNION SELECT country FROM early_access UNION SELECT country FROM feedback) WHERE country IS NOT NULL ORDER BY c",
  )).map((r) => r.c);
  return { countries, formats: ["Printed", "Digital", "Both"] };
}

export function parseFilters(sp: Record<string, string | string[] | undefined>): Filters {
  const s = (k: string) => (typeof sp[k] === "string" && sp[k] ? (sp[k] as string) : undefined);
  const date = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
  return { from: date(s("from")), to: date(s("to")), country: s("country"), format: s("format") };
}

export function filterQuery(f: Filters) {
  const p = new URLSearchParams();
  Object.entries(f).forEach(([k, v]) => v && p.set(k, v));
  return p.toString();
}
