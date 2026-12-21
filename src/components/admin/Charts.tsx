import Link from "next/link";
import type { Filters } from "@/lib/stats";
import { filterQuery } from "@/lib/stats";

const fmt = (n: number) => n.toLocaleString("en-GB");
export const pct = (x: number | null, digits = 0) => (x === null || !isFinite(x) ? "–" : `${(x * 100).toFixed(digits)}%`);

export function Kpi({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="kpi">
      <div className="v">{typeof value === "number" ? fmt(value) : value}</div>
      <div className="l">{label}</div>
      {sub && <div className="s">{sub}</div>}
    </div>
  );
}

/** Horizontal single-series bar list. Each row shows its value in text, with a hover tooltip. */
export function BarList({ data, total, empty = "No data yet.", showShare = true }: { data: { label: string; n: number }[]; total?: number; empty?: string; showShare?: boolean }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  const sum = total ?? data.reduce((a, b) => a + b.n, 0);
  if (!data.length || data.every((d) => d.n === 0)) return <p className="empty">{empty}</p>;
  return (
    <div className="bars" role="table">
      {data.map((d) => {
        const share = sum ? d.n / sum : 0;
        return (
          <div key={d.label} className="bar-row" role="row" title={`${d.label}: ${fmt(d.n)}${showShare ? ` (${pct(share)})` : ""}`}>
            <span className="name" role="cell">{d.label}</span>
            <span className="track" role="cell" aria-hidden="true"><span className="fill" style={{ width: `${(d.n / max) * 100}%`, display: "block" }} /></span>
            <span className="val" role="cell">{fmt(d.n)}{showShare && sum ? ` · ${pct(share)}` : ""}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Daily columns (one series). */
export function Columns({ data }: { data: { d: string; visitors: number; views: number }[] }) {
  if (!data.length) return <p className="empty">No visits recorded yet.</p>;
  const max = Math.max(1, ...data.map((x) => x.visitors));
  return (
    <>
      <div className="cols" role="img" aria-label="Unique visitors per day">
        {data.map((x) => (
          <div key={x.d} className="c" style={{ height: `${(x.visitors / max) * 100}%` }} title={`${x.d}: ${x.visitors} visitors, ${x.views} page views`} />
        ))}
      </div>
      <div className="cols-x"><span>{data[0].d}</span><span>peak {max}/day</span><span>{data[data.length - 1].d}</span></div>
    </>
  );
}

export function FilterBar({ f, countries, showFormat = true, exportType }: { f: Filters; countries: string[]; showFormat?: boolean; exportType?: string }) {
  return (
    <form className="filters no-print" method="get">
      <label>From<input type="date" name="from" defaultValue={f.from} /></label>
      <label>To<input type="date" name="to" defaultValue={f.to} /></label>
      <label>Country
        <select name="country" defaultValue={f.country || ""}>
          <option value="">All</option>
          {countries.map((c) => <option key={c}>{c}</option>)}
        </select>
      </label>
      {showFormat && (
        <label>Format preference
          <select name="format" defaultValue={f.format || ""}>
            <option value="">All</option>
            <option>Printed</option><option>Digital</option><option>Both</option>
          </select>
        </label>
      )}
      <button className="btn btn-primary btn-sm">Apply</button>
      <Link href="?" className="btn btn-ghost btn-sm">Reset</Link>
      {exportType && (
        <a className="btn btn-soft btn-sm" href={`/api/admin/export?type=${exportType}&${filterQuery(f)}`} style={{ marginLeft: "auto" }}>Download CSV</a>
      )}
    </form>
  );
}
