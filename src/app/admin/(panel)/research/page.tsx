import { BarList, FilterBar, Kpi, pct } from "@/components/admin/Charts";
import { money } from "@/content/countries";
import { editionStats, feedbackStats, filterOptions, interest, parseFilters, surveyStats, themes } from "@/lib/stats";

export default async function Research({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const f = parseFilters(await searchParams);
  const s = await surveyStats(f);
  const ed = await editionStats(f);
  const i = await interest(f);
  const fb = await feedbackStats(f);
  const { countries } = await filterOptions();
  const byId = Object.fromEntries(s.questions.map((q) => [q.q.id, q]));
  const allTexts = s.questions.filter((q) => q.q.type === "text").flatMap((q) => q.texts);

  return (
    <>
      <h1>Market research</h1>
      <p className="muted">{s.total} survey responses in this view.</p>
      <FilterBar f={f} countries={countries} exportType="survey" />

      <div className="kpis">
        <Kpi label="Survey responses" value={s.total} />
        <Kpi label="Early-access sign-ups" value={i.signups} />
        <Kpi label="Purchase intent (sign-ups)" value={i.purchase} sub={pct(i.signups ? i.purchase / i.signups : null)} />
        <Kpi label="Avg. likelihood to buy" value={fb.avgLikelihood === null ? "–" : fb.avgLikelihood.toFixed(1)} sub="from feedback, 0–10" />
      </div>

      <h2 style={{ marginTop: 28 }}>Key questions</h2>
      <div className="panels">
        {["features", "format", "portrait", "dated", "buyer", "objections", "annual_review", "monthly_trackers", "use_for", "used_before", "frequency"].map((id) => {
          const q = byId[id];
          if (!q) return null;
          return (
            <section key={id} className="panel">
              <h3>{q.q.prompt}</h3>
              <p className="small muted">{q.answered} answered{q.avg !== null ? ` · average ${q.avg.toFixed(1)} / 5` : ""}{q.q.type === "multi" ? " · multiple choice, so shares are of respondents" : ""}</p>
              <BarList data={q.dist} total={q.q.type === "multi" ? q.answered : undefined} />
            </section>
          );
        })}
      </div>

      <h2 style={{ marginTop: 28 }}>Pricing research</h2>
      <div className="panels">
        {s.questions.filter((q) => q.q.type === "price-test").map((q) => (
          <section key={q.q.id} className="panel">
            <h3>Survey price test: {q.q.edition}</h3>
            <p className="small muted">Each respondent saw one random price. &ldquo;Would buy&rdquo; = Definitely + Probably. Look for where the rate drops sharply.</p>
            {q.price.length ? (
              <table className="data"><thead><tr><th>Price shown</th><th className="num">Responses</th><th className="num">Would buy</th></tr></thead>
                <tbody>{q.price.map((p) => <tr key={`${p.cur}${p.price}`}><td>{money(p.price, p.cur as "GHS" | "USD")}</td><td className="num">{p.total}</td><td className="num">{pct(p.yes / p.total)}</td></tr>)}</tbody>
              </table>
            ) : <p className="empty">No answers yet.</p>}
          </section>
        ))}
        {byId.price_range && (
          <section className="panel"><h3>What people say they&apos;d realistically pay</h3><BarList data={byId.price_range.dist} /></section>
        )}
      </div>

      <div className="panels">
        <section className="panel">
          <h3>Most-wanted edition (votes)</h3>
          <BarList data={ed.map((e) => ({ label: e.edition.name, n: e.favourites })).sort((a, b) => b.n - a.n)} />
        </section>
        <section className="panel" style={{ gridColumn: "span 2" }}>
          <h3>Editions page: &ldquo;Would you buy it at this price?&rdquo;</h3>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Edition</th><th>Price</th><th className="num">Yes</th><th className="num">Maybe</th><th className="num">No</th><th className="num">Yes rate</th></tr></thead>
              <tbody>
                {ed.flatMap((e) => e.prices.map((p) => (
                  <tr key={`${e.edition.id}${p.currency}${p.price_shown}`}><td>{e.edition.name}</td><td>{money(p.price_shown, p.currency as "GHS" | "USD")}</td><td className="num">{p.yes}</td><td className="num">{p.maybe}</td><td className="num">{p.no}</td><td className="num">{pct(p.yes / p.total)}</td></tr>
                )))}
              </tbody>
            </table>
            {ed.every((e) => !e.prices.length) && <p className="empty">No price responses yet.</p>}
          </div>
        </section>
      </div>

      <h2 style={{ marginTop: 28 }}>Customer interest</h2>
      <div className="panels">
        <section className="panel"><h3>Sign-up purchase interest</h3><BarList data={i.interests} /></section>
        <section className="panel"><h3>Sign-up format preference</h3><BarList data={i.formats} /></section>
        <section className="panel">
          <h3>Most requested (open answers)</h3>
          <p className="small muted">Words that appear in more than one written answer.</p>
          <div className="chips">{themes(allTexts).map((t) => <span key={t.label}>{t.label}<b>{t.n}</b></span>)}</div>
          {!themes(allTexts).length && <p className="empty">Not enough written answers yet.</p>}
        </section>
      </div>

      <div className="panels">
        {s.questions.filter((q) => q.q.type === "text").map((q) => (
          <section key={q.q.id} className="panel">
            <h3>{q.q.prompt}</h3>
            <div className="answer-list">{q.texts.length ? q.texts.slice(-40).reverse().map((t, k) => <p key={k}>{t}</p>) : <p className="empty">No answers yet.</p>}</div>
          </section>
        ))}
      </div>
    </>
  );
}
