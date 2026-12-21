import { BarList, FilterBar, Kpi } from "@/components/admin/Charts";
import { all } from "@/lib/db";
import { feedbackStats, filterOptions, parseFilters } from "@/lib/stats";
import { addVerifiedReview, deleteFeedback, setFeedbackStatus } from "../actions";

type Row = { id: number; created_at: string; kind: string; display_name: string | null; country: string | null; love: string | null; improve: string | null; add_features: string | null; suggestions: string | null; impression: string | null; likelihood: number | null; public_consent: number; status: string; order_ref: string | null };

export default async function FeedbackAdmin({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  const status = ["pending", "approved", "rejected", "spam"].includes(sp.status) ? sp.status : null;
  const parts: string[] = [];
  const params: string[] = [];
  if (f.from) { parts.push("created_at >= ?"); params.push(`${f.from} 00:00:00`); }
  if (f.to) { parts.push("created_at <= ?"); params.push(`${f.to} 23:59:59`); }
  if (f.country) { parts.push("country = ?"); params.push(f.country); }
  if (status) { parts.push("status = ?"); params.push(status); }
  const rows = await all<Row>(`SELECT * FROM feedback ${parts.length ? `WHERE ${parts.join(" AND ")}` : ""} ORDER BY id DESC LIMIT 300`, ...params);
  const s = await feedbackStats(f);
  const { countries } = await filterOptions();

  return (
    <>
      <h1>Feedback &amp; reviews</h1>
      <p className="muted">
        Approve feedback to show it on the Community page. Only items where the person ticked &ldquo;you may show my feedback&rdquo; ever appear publicly.
      </p>
      <FilterBar f={f} countries={countries} showFormat={false} exportType="feedback" />
      <div className="row no-print" style={{ marginTop: 10 }}>
        {["", "pending", "approved", "rejected", "spam"].map((x) => (
          <a key={x} className={`pill`} aria-current={(status || "") === x ? "page" : undefined} href={`?status=${x}`}>{x || "all"}</a>
        ))}
      </div>

      <div className="kpis">
        <Kpi label="Feedback received" value={s.total} sub={`${s.pending} waiting for review`} />
        <Kpi label="Avg. likelihood to buy" value={s.avgLikelihood === null ? "–" : s.avgLikelihood.toFixed(1)} sub={`${s.high} said 9–10 · ${s.low} said 0–6`} />
      </div>
      <div className="panels">
        <section className="panel"><h3>Overall impression</h3><BarList data={s.impressions} /></section>
        <section className="panel"><h3>Positive themes (what they love)</h3><div className="chips">{s.positiveThemes.map((t) => <span key={t.label}>{t.label}<b>{t.n}</b></span>)}</div>{!s.positiveThemes.length && <p className="empty">Not enough feedback yet.</p>}</section>
        <section className="panel"><h3>Negative themes (what to improve)</h3><div className="chips">{s.negativeThemes.map((t) => <span key={t.label}>{t.label}<b>{t.n}</b></span>)}</div>{!s.negativeThemes.length && <p className="empty">Not enough feedback yet.</p>}</section>
        <section className="panel"><h3>Requested features &amp; ideas</h3><div className="chips">{s.requestedThemes.map((t) => <span key={t.label}>{t.label}<b>{t.n}</b></span>)}</div>{!s.requestedThemes.length && <p className="empty">Not enough feedback yet.</p>}</section>
      </div>

      <section className="panel">
        <h2>All submissions</h2>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Date</th><th>Type</th><th>From</th><th>Impression</th><th className="num">Buy 0–10</th><th>Loves</th><th>Improve</th><th>Add</th><th>Ideas</th><th>Public OK</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{r.created_at.slice(0, 10)}</td>
                  <td>{r.kind === "verified" ? <span className="tag approved">verified · {r.order_ref}</span> : "concept"}</td>
                  <td>{r.display_name || "Anonymous"}{r.country ? `, ${r.country}` : ""}</td>
                  <td>{r.impression}</td><td className="num">{r.likelihood ?? ""}</td>
                  <td style={{ minWidth: 180 }}>{r.love}</td><td style={{ minWidth: 180 }}>{r.improve}</td><td style={{ minWidth: 160 }}>{r.add_features}</td><td style={{ minWidth: 160 }}>{r.suggestions}</td>
                  <td>{r.public_consent ? "yes" : "no"}</td>
                  <td><span className={`tag ${r.status}`}>{r.status}</span></td>
                  <td>
                    <div className="row" style={{ gap: 4, flexWrap: "nowrap" }}>
                      {(["approved", "rejected", "spam"] as const).filter((x) => x !== r.status).map((x) => (
                        <form key={x} action={setFeedbackStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value={x} />
                          <button className="pill" disabled={x === "approved" && !r.public_consent} title={x === "approved" && !r.public_consent ? "The person didn't allow public display" : undefined}>{x === "approved" ? "Approve" : x === "rejected" ? "Reject" : "Spam"}</button>
                        </form>
                      ))}
                      <form action={deleteFeedback}><input type="hidden" name="id" value={r.id} /><button className="pill">Delete</button></form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p className="empty">No feedback yet.</p>}
        </div>
      </section>

      <section className="panel" style={{ marginTop: 16, maxWidth: 720 }}>
        <h2>Add a verified customer review</h2>
        <p className="small muted">Only after sales open, for a real customer with a real order. Paste their words exactly, with their permission. Never write reviews yourself.</p>
        <form action={addVerifiedReview} className="form-grid">
          <div className="field"><label htmlFor="vr-order">Order reference</label><input id="vr-order" name="order" className="input" required /></div>
          <div className="field"><label htmlFor="vr-name">Display name</label><input id="vr-name" name="name" className="input" /></div>
          <div className="field"><label htmlFor="vr-country">Country</label><input id="vr-country" name="country" className="input" /></div>
          <div className="field"><label htmlFor="vr-imp">Impression</label><select id="vr-imp" name="impression" className="select"><option>I love it</option><option>I like it</option><option>It&apos;s okay</option><option>Not for me</option></select></div>
          <div className="field full"><label htmlFor="vr-text">Their review (verbatim)</label><textarea id="vr-text" name="text" className="textarea" required /></div>
          <label className="check full"><input type="checkbox" name="consent" required /> <span>The customer gave permission to display this publicly.</span></label>
          <div className="full"><button className="btn btn-primary btn-sm">Add verified review</button></div>
        </form>
      </section>
    </>
  );
}
