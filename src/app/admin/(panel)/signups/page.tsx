import { FilterBar } from "@/components/admin/Charts";
import { all } from "@/lib/db";
import { filterOptions, parseFilters } from "@/lib/stats";
import { deleteSignup } from "../actions";

export default async function Signups({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const f = parseFilters(await searchParams);
  const parts: string[] = [];
  const params: string[] = [];
  if (f.from) { parts.push("e.created_at >= ?"); params.push(`${f.from} 00:00:00`); }
  if (f.to) { parts.push("e.created_at <= ?"); params.push(`${f.to} 23:59:59`); }
  if (f.country) { parts.push("e.country = ?"); params.push(f.country); }
  if (f.format) { parts.push("e.format = ?"); params.push(f.format); }
  const rows = await all<{ id: number; created_at: string; first_name: string; email: string; country: string; format: string; purchase_interest: string; marketing_consent: number; referred_by: string | null; ref_code: string; refs: number }>(
    `SELECT e.*, (SELECT COUNT(*) FROM early_access x WHERE x.referred_by = e.ref_code) refs FROM early_access e ${parts.length ? `WHERE ${parts.join(" AND ")}` : ""} ORDER BY e.id DESC LIMIT 500`,
    ...params,
  );
  const { countries } = await filterOptions();
  return (
    <>
      <h1>Early access</h1>
      <p className="muted">
        {rows.length} sign-ups shown · {rows.filter((r) => r.marketing_consent).length} agreed to receive emails. Only email people with consent = yes. The CSV
        includes each person&apos;s unsubscribe token: add <code>/unsubscribe?token=…</code> to every email.
      </p>
      <FilterBar f={f} countries={countries} exportType="early_access" />
      <div className="panel" style={{ marginTop: 16 }}>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Date</th><th>Name</th><th>Email</th><th>Country</th><th>Format</th><th>Purchase interest</th><th>Email consent</th><th className="num">Referred</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{r.created_at.slice(0, 16)}</td><td>{r.first_name}</td><td>{r.email}</td><td>{r.country}</td><td>{r.format}</td><td>{r.purchase_interest}</td>
                  <td>{r.marketing_consent ? <span className="tag approved">yes</span> : <span className="tag">no</span>}</td>
                  <td className="num">{r.refs}</td>
                  <td><form action={deleteSignup}><input type="hidden" name="id" value={r.id} /><button className="pill" title="Delete (e.g. on request)">Delete</button></form></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p className="empty">No sign-ups yet.</p>}
        </div>
      </div>
    </>
  );
}
