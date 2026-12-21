import Link from "next/link";
import { FilterBar } from "@/components/admin/Charts";
import { all, get } from "@/lib/db";
import { getContent } from "@/lib/content";
import { filterOptions, parseFilters, filterQuery } from "@/lib/stats";
import { deleteSurvey } from "../actions";

const PAGE = 25;

function show(v: unknown): string {
  if (v === undefined || v === null) return "";
  if (Array.isArray(v)) return v.join(", ");
  if (typeof v === "object") { const o = v as { price?: number; answer?: string }; return `${o.answer} @ ${o.price}`; }
  return String(v);
}

export default async function Responses({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  const page = Math.max(1, Number(sp.page) || 1);
  const parts: string[] = [];
  const params: string[] = [];
  if (f.from) { parts.push("created_at >= ?"); params.push(`${f.from} 00:00:00`); }
  if (f.to) { parts.push("created_at <= ?"); params.push(`${f.to} 23:59:59`); }
  if (f.country) { parts.push("country = ?"); params.push(f.country); }
  if (f.format) { parts.push("json_extract(answers,'$.format') = ?"); params.push(f.format); }
  const w = parts.length ? `WHERE ${parts.join(" AND ")}` : "";
  const total = (await get<{ n: number }>(`SELECT COUNT(*) n FROM survey_responses ${w}`, ...params))!.n;
  const rows = await all<{ id: number; created_at: string; country: string; currency: string; answers: string }>(
    `SELECT id, created_at, country, currency, answers FROM survey_responses ${w} ORDER BY id DESC LIMIT ${PAGE} OFFSET ${(page - 1) * PAGE}`,
    ...params,
  );
  const qs = await getContent("survey");
  const { countries } = await filterOptions();
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <>
      <h1>Survey responses</h1>
      <p className="muted">{total} responses. Private, and never shown on the public site.</p>
      <FilterBar f={f} countries={countries} exportType="survey" />
      <div className="panel" style={{ marginTop: 16 }}>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>#</th><th>Date</th><th>Country</th>{qs.map((q) => <th key={q.id} title={q.prompt}>{q.id}</th>)}<th /></tr></thead>
            <tbody>
              {rows.map((r) => {
                const a = JSON.parse(r.answers);
                return (
                  <tr key={r.id}>
                    <td>{r.id}</td><td style={{ whiteSpace: "nowrap" }}>{r.created_at.slice(0, 16)}</td><td>{r.country}</td>
                    {qs.map((q) => <td key={q.id} style={{ minWidth: q.type === "text" ? 220 : 90 }}>{show(a[q.id])}{a[`${q.id}__other`] ? ` (other: ${a[`${q.id}__other`]})` : ""}</td>)}
                    <td><form action={deleteSurvey}><input type="hidden" name="id" value={r.id} /><button className="pill" title="Delete this response">Delete</button></form></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && <p className="empty">No responses match these filters.</p>}
        </div>
        {pages > 1 && (
          <div className="row" style={{ marginTop: 14 }}>
            {page > 1 && <Link className="btn btn-ghost btn-sm" href={`?${filterQuery(f)}&page=${page - 1}`}>← Newer</Link>}
            <span className="small muted">Page {page} of {pages}</span>
            {page < pages && <Link className="btn btn-ghost btn-sm" href={`?${filterQuery(f)}&page=${page + 1}`}>Older →</Link>}
          </div>
        )}
      </div>
    </>
  );
}
