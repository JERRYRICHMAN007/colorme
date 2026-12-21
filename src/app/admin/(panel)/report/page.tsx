import { BarList, Kpi, pct } from "@/components/admin/Charts";
import PrintButton from "@/components/admin/PrintButton";
import { audience, editionStats, feedbackStats, funnel, interest, surveyStats } from "@/lib/stats";

const iso = (d: Date) => d.toISOString().slice(0, 10);

function delta(now: number, before: number) {
  if (!before) return now ? "new this week" : "no change";
  const d = (now - before) / before;
  return `${d >= 0 ? "▲" : "▼"} ${Math.abs(Math.round(d * 100))}% vs previous week`;
}

export default async function Report({ searchParams }: { searchParams: Promise<{ end?: string }> }) {
  const { end } = await searchParams;
  const endDate = end && /^\d{4}-\d{2}-\d{2}$/.test(end) ? new Date(end + "T00:00:00Z") : new Date();
  const start = new Date(endDate.getTime() - 6 * 864e5);
  const prevEnd = new Date(start.getTime() - 864e5);
  const prevStart = new Date(prevEnd.getTime() - 6 * 864e5);
  const cur = { from: iso(start), to: iso(endDate) };
  const prev = { from: iso(prevStart), to: iso(prevEnd) };

  const a = await audience(cur), ap = await audience(prev);
  const fn = await funnel(cur), fp = await funnel(prev);
  const i = await interest(cur), ip = await interest(prev);
  const s = await surveyStats(cur);
  const ed = await editionStats(cur);
  const fb = await feedbackStats(cur);
  const q = Object.fromEntries(s.questions.map((x) => [x.q.id, x]));
  const step = (n: number) => fn.steps[n].n;

  const topFeature = q.features?.dist[0];
  const topObjection = q.objections?.dist.filter((d) => d.label !== "Nothing, I'd buy it")[0];
  const pt = s.questions.find((x) => x.q.type === "price-test");

  const recs: string[] = [];
  if (a.unique < 100) recs.push("Traffic is still small. Focus this week on distribution (WhatsApp status, Instagram/TikTok posts, personal networks) before changing the product. Results under ~100 visitors are not reliable.");
  if (a.unique >= 100 && step(1) / Math.max(1, step(0)) < 0.25) recs.push("Fewer than 1 in 4 visitors explore the sample pages. Make the journal preview more prominent on the home page and in social posts.");
  if (fn.completionRate !== null && fn.completionRate < 0.5 && fn.surveyStarts >= 10) recs.push("Less than half of people who start the survey finish it. Consider removing or shortening a question (check which ones are most often skipped in Survey responses).");
  if (topObjection && topObjection.n > 0) recs.push(`Top objection: “${topObjection.label}”. Address it directly on the home page and FAQ, then watch whether it falls.`);
  if (pt && pt.price.length > 1) recs.push("Compare the 'would buy' rate across price points. A sharp drop between two prices suggests the upper limit of what people will pay.");
  if (!recs.length) recs.push("Keep collecting data; no strong signal yet.");

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <div>
          <h1>Weekly market validation report</h1>
          <p className="muted">{cur.from} to {cur.to} (compared with {prev.from} to {prev.to})</p>
        </div>
        <form className="row no-print" method="get">
          <label className="small">Week ending <input type="date" name="end" defaultValue={iso(endDate)} className="input" style={{ minHeight: 38, width: "auto" }} /></label>
          <button className="btn btn-ghost btn-sm">Show</button>
          <PrintButton />
        </form>
      </div>

      <div className="panels">
        <section className="panel">
          <h3>1. Are people discovering the website?</h3>
          <div className="kpis" style={{ margin: 0 }}><Kpi label="Unique visitors" value={a.unique} sub={delta(a.unique, ap.unique)} /></div>
          <BarList data={a.sources.slice(0, 5)} />
        </section>
        <section className="panel">
          <h3>2. Are they exploring the product?</h3>
          <div className="kpis" style={{ margin: 0 }}><Kpi label="Explored sample pages / demos" value={step(1)} sub={`${pct(step(1) / Math.max(1, step(0)))} of visitors · ${delta(step(1), fp.steps[1].n)}`} /></div>
        </section>
        <section className="panel">
          <h3>3. Are they completing the survey?</h3>
          <div className="kpis" style={{ margin: 0 }}>
            <Kpi label="Completed surveys" value={step(3)} sub={delta(step(3), fp.steps[3].n)} />
            <Kpi label="Completion rate" value={pct(fn.completionRate)} sub={`${fn.surveyStarts} started`} />
          </div>
        </section>
        <section className="panel">
          <h3>4. Which features generate the most interest?</h3>
          {q.features ? <BarList data={q.features.dist.slice(0, 5)} total={q.features.answered} /> : <p className="empty">No data.</p>}
          {topFeature && topFeature.n > 0 && <p className="small" style={{ marginTop: 10 }}>Leading: <strong>{topFeature.label}</strong></p>}
        </section>
        <section className="panel">
          <h3>5. Are visitors willing to pay?</h3>
          <div className="kpis" style={{ margin: 0 }}>
            <Kpi label="Sign-ups saying they'd buy" value={i.purchase} sub={delta(i.purchase, ip.purchase)} />
            <Kpi label="Early-access sign-ups" value={i.signups} sub={delta(i.signups, ip.signups)} />
          </div>
          {pt && pt.price.length > 0 && (
            <table className="data" style={{ marginTop: 10 }}><thead><tr><th>Price tested</th><th className="num">n</th><th className="num">Would buy</th></tr></thead>
              <tbody>{pt.price.map((p) => <tr key={p.cur + p.price}><td>{p.cur} {p.price}</td><td className="num">{p.total}</td><td className="num">{pct(p.yes / p.total)}</td></tr>)}</tbody></table>
          )}
          <p className="small muted" style={{ marginTop: 8 }}>Most-wanted edition: {ed.slice().sort((x, y) => y.favourites - x.favourites)[0]?.favourites ? ed.slice().sort((x, y) => y.favourites - x.favourites)[0].edition.name : "no votes yet"}</p>
        </section>
        <section className="panel">
          <h3>6. What are their biggest objections?</h3>
          {q.objections ? <BarList data={q.objections.dist.slice(0, 6)} total={q.objections.answered} /> : <p className="empty">No data.</p>}
          {fb.negativeThemes.length > 0 && <div className="chips" style={{ marginTop: 10 }}>{fb.negativeThemes.slice(0, 8).map((t) => <span key={t.label}>{t.label}<b>{t.n}</b></span>)}</div>}
        </section>
      </div>
      <section className="panel">
        <h3>7. What should we change next?</h3>
        <ul>{recs.map((r) => <li key={r} style={{ marginBottom: 6 }}>{r}</li>)}</ul>
        <p className="small muted">These suggestions are generated from simple rules on this week&apos;s data. Use your judgement and the full research view before acting.</p>
      </section>
    </>
  );
}
