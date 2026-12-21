import { all } from "@/lib/db";
import { getContent } from "@/lib/content";
import { themeById } from "@/content/themes";
import { BarList, FilterBar, Kpi } from "@/components/admin/Charts";
import { filterOptions, parseFilters } from "@/lib/stats";
import { deleteBooking, setBookingStatus } from "../actions";

type Row = {
  id: number; created_at: string; ref: string; name: string; email: string; phone: string | null; country: string | null; city: string | null;
  edition: string | null; quantity: number; occasion: string | null; needed_by: string | null; notes: string | null; theme: string | null;
  design: string | null; photo_count: number; marketing_consent: number; status: string;
};

const STATUSES = ["new", "contacted", "confirmed", "cancelled"] as const;
const tagFor = (s: string) => (s === "confirmed" ? "approved" : s === "cancelled" ? "spam" : s === "contacted" ? "pending" : "pending");

export default async function Bookings({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const f = parseFilters(await searchParams);
  const parts: string[] = [];
  const params: string[] = [];
  if (f.from) { parts.push("created_at >= ?"); params.push(`${f.from} 00:00:00`); }
  if (f.to) { parts.push("created_at <= ?"); params.push(`${f.to} 23:59:59`); }
  if (f.country) { parts.push("country = ?"); params.push(f.country); }
  const rows = await all<Row>(`SELECT * FROM bookings ${parts.length ? `WHERE ${parts.join(" AND ")}` : ""} ORDER BY id DESC LIMIT 500`, ...params);
  const editions = Object.fromEntries((await getContent("editions")).map((e) => [e.id, e.name]));
  const { countries } = await filterOptions();

  const live = rows.filter((r) => r.status !== "cancelled");
  const count = (key: (r: Row) => string | null) => {
    const m = new Map<string, number>();
    for (const r of live) { const k = key(r) || "Not given"; m.set(k, (m.get(k) || 0) + 1); }
    return [...m].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n);
  };

  return (
    <>
      <h1>Journal bookings</h1>
      <p className="muted">
        Booking requests from the Create Your Journal page. Nobody has paid. Contact each person to confirm the price, delivery and how they will send photos. Photos are never uploaded to this site.
      </p>
      <FilterBar f={f} countries={countries} exportType="bookings" />

      <div className="kpis">
        <Kpi label="Bookings (not cancelled)" value={live.length} sub={`${rows.length} in total`} />
        <Kpi label="Copies requested" value={live.reduce((a, r) => a + r.quantity, 0)} sub="sum of quantities" />
        <Kpi label="Confirmed" value={rows.filter((r) => r.status === "confirmed").length} sub={`${rows.filter((r) => r.status === "new").length} still new`} />
        <Kpi label="Opted into email" value={live.filter((r) => r.marketing_consent).length} sub="added to early access" />
      </div>

      <div className="panels">
        <section className="panel"><h3>Designs chosen</h3><BarList data={count((r) => (r.theme ? themeById(r.theme).name : null))} /></section>
        <section className="panel"><h3>Editions</h3><BarList data={count((r) => (r.edition ? editions[r.edition] || r.edition : null))} /></section>
        <section className="panel"><h3>Occasions</h3><BarList data={count((r) => r.occasion)} /></section>
        <section className="panel"><h3>Journal type</h3><BarList data={count((r) => { try { return JSON.parse(r.design || "{}").kind; } catch { return null; } })} /></section>
      </div>

      <div className="stack" style={{ marginTop: 16 }}>
        {rows.map((r) => {
          let d: Record<string, unknown> = {};
          try { d = JSON.parse(r.design || "{}"); } catch {}
          return (
            <article key={r.id} className="panel" style={{ opacity: r.status === "cancelled" ? 0.55 : 1 }}>
              <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                <div>
                  <strong>{r.ref}</strong> · {r.name} · <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Your Color Me journal booking ${r.ref}`)}`}>{r.email}</a>
                  {r.phone && <> · {r.phone}</>}
                  <div className="small muted">
                    {r.created_at.slice(0, 16)} · {[r.city, r.country].filter(Boolean).join(", ") || "No location"} · <span className={`tag ${tagFor(r.status)}`}>{r.status}</span>
                  </div>
                </div>
                <div className="row">
                  {STATUSES.filter((s) => s !== r.status).map((s) => (
                    <form key={s} action={setBookingStatus}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="status" value={s} />
                      <button className="pill">Mark {s}</button>
                    </form>
                  ))}
                  <form action={deleteBooking}><input type="hidden" name="id" value={r.id} /><button className="pill">Delete</button></form>
                </div>
              </div>
              <dl className="small" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "6px 18px", margin: "12px 0 0" }}>
                <div><dt className="muted">Edition</dt><dd style={{ margin: 0 }}>{r.edition ? editions[r.edition] || r.edition : "Not chosen"} × {r.quantity}</dd></div>
                <div><dt className="muted">Design</dt><dd style={{ margin: 0 }}>{r.theme ? themeById(r.theme).name : "–"} · {String(d.kind || "me")}</dd></div>
                <div><dt className="muted">On the cover</dt><dd style={{ margin: 0 }}>{[d.title, [d.ownerName, d.partnerName].filter(Boolean).join(" & ")].filter(Boolean).join(" · ") || "–"}</dd></div>
                <div><dt className="muted">Dates</dt><dd style={{ margin: 0 }}>{d.dated === false ? "Undated" : `${d.year}, from month ${Number(d.startMonth ?? 0) + 1}`}</dd></div>
                <div><dt className="muted">Word of the year</dt><dd style={{ margin: 0 }}>{String(d.word || "–")}</dd></div>
                <div><dt className="muted">Photos used in preview</dt><dd style={{ margin: 0 }}>{r.photo_count} (not uploaded)</dd></div>
                <div><dt className="muted">Occasion / needed by</dt><dd style={{ margin: 0 }}>{r.occasion || "–"} · {r.needed_by || "–"}</dd></div>
                <div><dt className="muted">Marketing email</dt><dd style={{ margin: 0 }}>{r.marketing_consent ? "Yes, opted in" : "No"}</dd></div>
              </dl>
              {d.dedication ? <p className="small" style={{ margin: "10px 0 0" }}><span className="muted">Dedication:</span> {String(d.dedication)}</p> : null}
              {r.notes && <p style={{ whiteSpace: "pre-wrap", margin: "10px 0 0" }}>{r.notes}</p>}
            </article>
          );
        })}
        {!rows.length && <p className="empty">No bookings yet. Share the Create Your Journal page to get the first ones.</p>}
      </div>
    </>
  );
}
