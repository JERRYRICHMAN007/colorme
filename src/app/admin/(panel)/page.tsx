import { BarList, Columns, FilterBar, Kpi, pct } from "@/components/admin/Charts";
import { audience, experimentStats, filterOptions, funnel, interest, parseFilters } from "@/lib/stats";

export default async function Overview({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const f = parseFilters(await searchParams);
  const a = await audience(f);
  const fn = await funnel(f);
  const i = await interest(f);
  const exps = await experimentStats(f);
  const { countries } = await filterOptions();
  const top = fn.steps[0].n || 1;

  return (
    <>
      <h1>Overview</h1>
      <p className="muted">Real numbers from real visitors.</p>
      <FilterBar f={f} countries={countries} exportType="events" />

      <div className="kpis">
        <Kpi label="Unique visitors" value={a.unique} sub={`${a.total.toLocaleString()} page views`} />
        <Kpi label="Returning visitors" value={a.returning} sub={`of ${a.withId} who accepted cookies`} />
        <Kpi
          label="Cookies accepted"
          value={a.cookies.accepted}
          sub={`${pct(a.cookies.accepted + a.cookies.declined ? a.cookies.accepted / (a.cookies.accepted + a.cookies.declined) : null)} of choices · ${a.cookies.declined} declined`}
        />
        <Kpi label="Survey responses" value={fn.steps[3].n} sub={`${pct(fn.completionRate)} completion rate`} />
        <Kpi label="Early-access sign-ups" value={i.signups} sub={`${pct(fn.visitorToSignup, 1)} of visitors · ${i.optedIn} opted into email`} />
        <Kpi label="Journal bookings" value={fn.bookings} sub={`${fn.bookedCopies} copies`} />
        <Kpi label="Said they'd buy" value={i.purchase} sub={`${i.gifting} gifting interest`} />
        <Kpi label="Want portrait sketches" value={i.personalised} sub="survey 'Yes' answers" />
      </div>

      <div className="panels">
        <section className="panel funnel">
          <h2>Validation funnel</h2>
          <div className="bars">
            {fn.steps.map((s) => (
              <div key={s.label} className="bar-row" title={`${s.label}: ${s.n}`}>
                <span className="name">{s.label}</span>
                <span className="track" aria-hidden="true"><span className="fill" style={{ width: `${(s.n / top) * 100}%`, display: "block" }} /></span>
                <span className="val">{s.n.toLocaleString()} · {s.note ? s.note : pct(s.n / top, 1)}</span>
              </div>
            ))}
          </div>
          <p className="small muted" style={{ marginTop: 12 }}>
            Explorers looked at sample pages. Interested visitors clicked a button or started the survey.
          </p>
        </section>
        <section className="panel">
          <h2>Visitors per day</h2>
          <Columns data={a.daily} />
        </section>
      </div>

      <div className="panels">
        <section className="panel"><h3>Traffic sources</h3><BarList data={a.sources} /></section>
        <section className="panel"><h3>Countries (from visits)</h3><BarList data={a.countries} empty="Country is only detected once the site is hosted behind a provider that supplies it (e.g. Cloudflare or Vercel)." /></section>
        <section className="panel"><h3>Countries (people told us)</h3><BarList data={a.declared} /></section>
        <section className="panel"><h3>Devices</h3><BarList data={a.devices} /></section>
        <section className="panel"><h3>Most viewed pages</h3><BarList data={a.pages} showShare={false} /></section>
        <section className="panel"><h3>Referrals</h3>
          <p className="muted small">{i.referred} sign-ups came through someone&apos;s personal share link.</p>
          <BarList data={i.topReferrers} showShare={false} empty="No referral sign-ups yet." />
        </section>
      </div>

      <section className="panel">
        <h2>A/B experiments</h2>
        <p className="small muted">Wait for about 100 visitors per version before deciding. Turn tests on or off in Edit content → Tests.</p>
        {exps.map(({ e, variants }) => (
          <div key={e.id} style={{ marginTop: 16 }}>
            <h3>{e.id} <span className={`tag ${e.active ? "approved" : ""}`}>{e.active ? "running" : "off"}</span></h3>
            <p className="small muted">{e.description}</p>
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>Variant</th><th className="num">Visitors</th><th className="num">Sign-ups</th><th className="num">Sign-up rate</th><th className="num">Surveys</th><th className="num">Survey rate</th></tr></thead>
                <tbody>
                  {variants.map((v) => (
                    <tr key={v.v.id}><td>{v.v.id}: {v.v.label}</td><td className="num">{v.exposed}</td><td className="num">{v.signups}</td><td className="num">{pct(v.rate, 1)}</td><td className="num">{v.surveys}</td><td className="num">{pct(v.surveyRate, 1)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
