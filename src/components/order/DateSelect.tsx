"use client";

import { useEffect, useState } from "react";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const daysIn = (y: number, m: number) => new Date(y || 2000, m, 0).getDate(); // m is 1-12; leap-year safe

function parse(v: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
  return m ? { y: m[1], m: String(+m[2]), d: String(+m[3]) } : { y: "", m: "", d: "" };
}

/**
 * Easy date entry: Day / Month / Year dropdowns instead of a calendar (much quicker on phones,
 * especially for birthdays years ago). Calls onChange with "YYYY-MM-DD", or "" until all three are chosen.
 */
export default function DateSelect({
  id,
  label,
  value,
  onChange,
  fromYear,
  toYear,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  fromYear: number;
  toYear: number;
  hint?: string;
}) {
  const [parts, setParts] = useState(() => parse(value));

  // keep in step when the saved draft loads
  useEffect(() => {
    if (value) setParts(parse(value));
  }, [value]);

  function update(next: { y: string; m: string; d: string }) {
    if (next.y && next.m && next.d) {
      const max = daysIn(+next.y, +next.m);
      if (+next.d > max) next = { ...next, d: String(max) };
    }
    setParts(next);
    onChange(next.y && next.m && next.d ? `${next.y}-${next.m.padStart(2, "0")}-${next.d.padStart(2, "0")}` : "");
  }

  const max = parts.m ? daysIn(+parts.y, +parts.m) : 31;
  const years: number[] = [];
  for (let y = toYear; y >= fromYear; y--) years.push(y);
  const any = parts.d || parts.m || parts.y;

  return (
    <div className="field">
      <span className="label" id={`${id}-label`}>{label}</span>
      <div className="date-select" role="group" aria-labelledby={`${id}-label`}>
        <select id={`${id}-day`} className="input" aria-label="Day" value={parts.d} onChange={(e) => update({ ...parts, d: e.target.value })}>
          <option value="">Day</option>
          {Array.from({ length: max }, (_, i) => (
            <option key={i + 1} value={String(i + 1)}>{i + 1}</option>
          ))}
        </select>
        <select id={`${id}-month`} className="input" aria-label="Month" value={parts.m} onChange={(e) => update({ ...parts, m: e.target.value })}>
          <option value="">Month</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={String(i + 1)}>{m}</option>
          ))}
        </select>
        <select id={`${id}-year`} className="input" aria-label="Year" value={parts.y} onChange={(e) => update({ ...parts, y: e.target.value })}>
          <option value="">Year</option>
          {years.map((y) => (
            <option key={y} value={String(y)}>{y}</option>
          ))}
        </select>
      </div>
      <span className="hint">
        {any && !(parts.d && parts.m && parts.y) ? "Choose the day, month and year. " : ""}
        {hint}
        {any && (
          <>
            {" "}
            <button type="button" className="link-btn" onClick={() => update({ y: "", m: "", d: "" })}>Clear</button>
          </>
        )}
      </span>
    </div>
  );
}
