import { all } from "@/lib/db";
import { getContent } from "@/lib/content";
import { requireAdmin } from "@/lib/security";
import { parseFilters } from "@/lib/stats";

const TABLES: Record<string, { table: string; country: boolean; format?: string }> = {
  survey: { table: "survey_responses", country: true, format: "json_extract(answers,'$.format')" },
  early_access: { table: "early_access", country: true, format: "format" },
  feedback: { table: "feedback", country: true },
  contact: { table: "contact_messages", country: false },
  edition_interest: { table: "edition_interest", country: true },
  bookings: { table: "bookings", country: true },
  events: { table: "events", country: false },
};

function cell(v: unknown): string {
  if (v === null || v === undefined) return "";
  let s = Array.isArray(v) ? v.join("; ") : typeof v === "object" ? JSON.stringify(v) : String(v);
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET(req: Request) {
  if (!(await requireAdmin())) return new Response("Not signed in", { status: 401 });
  const url = new URL(req.url);
  const type = url.searchParams.get("type") || "";
  const cfg = TABLES[type];
  if (!cfg) return new Response("Unknown export type", { status: 400 });
  const f = parseFilters(Object.fromEntries(url.searchParams));

  const parts: string[] = [];
  const params: string[] = [];
  if (f.from) { parts.push("created_at >= ?"); params.push(`${f.from} 00:00:00`); }
  if (f.to) { parts.push("created_at <= ?"); params.push(`${f.to} 23:59:59`); }
  if (cfg.country && f.country) { parts.push("country = ?"); params.push(f.country); }
  if (cfg.format && f.format) { parts.push(`${cfg.format} = ?`); params.push(f.format); }
  const rows = await all<Record<string, unknown>>(`SELECT * FROM ${cfg.table} ${parts.length ? `WHERE ${parts.join(" AND ")}` : ""} ORDER BY id`, ...params);

  let header: string[];
  let lines: string[];
  if (type === "survey") {
    const qs = await getContent("survey");
    const cols: string[] = [];
    for (const q of qs) {
      if (q.type === "price-test") cols.push(`${q.id}_price`, `${q.id}_answer`);
      else cols.push(q.id);
      if (q.allowOther) cols.push(`${q.id}_other`);
    }
    header = ["id", "created_at", "country", "currency", ...cols, "variants", "source"];
    lines = rows.map((r) => {
      const a = JSON.parse(String(r.answers));
      const vals: unknown[] = [];
      for (const q of qs) {
        if (q.type === "price-test") vals.push(a[q.id]?.price, a[q.id]?.answer);
        else vals.push(a[q.id]);
        if (q.allowOther) vals.push(a[`${q.id}__other`]);
      }
      return [r.id, r.created_at, r.country, r.currency, ...vals, r.variants, r.source].map(cell).join(",");
    });
  } else {
    header = rows[0] ? Object.keys(rows[0]) : [];
    lines = rows.map((r) => header.map((h) => cell(r[h])).join(","));
  }

  const csv = "\uFEFF" + [header.join(","), ...lines].join("\r\n");
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="colorme-${type}-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
