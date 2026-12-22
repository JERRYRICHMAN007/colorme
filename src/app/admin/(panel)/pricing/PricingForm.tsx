"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { ghs, quote, type Pricing } from "@/lib/orders";
import { savePricingAction, type PricingResult } from "../orders/actions";

type Draft = {
  withSingle: string;
  withMulti: string;
  withoutSingle: string;
  withoutMulti: string;
  promoActive: boolean;
  promoLabel: string;
  promoWith: string;
  promoWithout: string;
  standardPages: string;
  extraMode: "review" | "fixed";
  extraPagePrice: string;
};

const fromPricing = (p: Pricing): Draft => ({
  withSingle: String(p.withPencils.single),
  withMulti: String(p.withPencils.multi),
  withoutSingle: String(p.withoutPencils.single),
  withoutMulti: String(p.withoutPencils.multi),
  promoActive: p.promo.active,
  promoLabel: p.promo.label,
  promoWith: String(p.promo.withPencils),
  promoWithout: String(p.promo.withoutPencils),
  standardPages: String(p.standardPages),
  extraMode: p.extraPagePrice === null ? "review" : "fixed",
  extraPagePrice: p.extraPagePrice === null ? "" : String(p.extraPagePrice),
});

const n = (v: string) => {
  const x = Number(v);
  return v.trim() !== "" && Number.isFinite(x) && x >= 0 ? x : null;
};

/** What the draft would charge, so the preview updates as you type. */
const toPricing = (d: Draft, base: Pricing): Pricing => ({
  ...base,
  standardPages: Math.max(1, Math.round(n(d.standardPages) ?? base.standardPages)),
  withPencils: { single: n(d.withSingle) ?? 0, multi: n(d.withMulti) ?? 0 },
  withoutPencils: { single: n(d.withoutSingle) ?? 0, multi: n(d.withoutMulti) ?? 0 },
  promo: { active: d.promoActive, label: d.promoLabel || "Promo", withPencils: n(d.promoWith) ?? 0, withoutPencils: n(d.promoWithout) ?? 0 },
  extraPagePrice: d.extraMode === "review" ? null : n(d.extraPagePrice),
});

function Price({ name, label, hint, value, onChange }: { name: keyof Draft; label: string; hint?: string; value: string; onChange: (v: string) => void }) {
  const bad = n(value) === null;
  return (
    <label className={`price-box${bad ? " bad" : ""}`}>
      <span className="price-box-label">{label}</span>
      {hint && <span className="price-box-hint">{hint}</span>}
      <span className="money big">
        <span>GH₵</span>
        <input name={name} type="number" inputMode="decimal" min={0} step="0.01" value={value} onChange={(e) => onChange(e.target.value)} className="input" required />
      </span>
      {bad && <span className="price-box-err">Enter a price</span>}
    </label>
  );
}

export default function PricingForm({ p }: { p: Pricing }) {
  const [state, action, pending] = useActionState<PricingResult | null, FormData>(savePricingAction, null);
  const [saved, setSaved] = useState(() => fromPricing(p));
  const [d, setD] = useState(saved);
  const set = <K extends keyof Draft>(k: K) => (v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));

  // when a save succeeds, the current draft becomes the saved version
  useEffect(() => {
    if (state?.ok) setSaved(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const changed = JSON.stringify(d) !== JSON.stringify(saved);
  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  const live = useMemo(() => toPricing(d, p), [d, p]);
  const examples = [1, 3].flatMap((qty) =>
    [true, false].map((pencils) => ({
      qty,
      t: `${qty} journal${qty > 1 ? "s" : ""} ${pencils ? "with" : "without"} pencils`,
      q: quote(live, { pencils, quantity: qty, pages: live.standardPages }),
    })),
  );
  const minWith = Math.min(n(d.withSingle) ?? 0, n(d.withMulti) ?? 0);
  const minWithout = Math.min(n(d.withoutSingle) ?? 0, n(d.withoutMulti) ?? 0);
  const promoNotCheaper = d.promoActive && (n(d.promoWith) ?? 0) >= minWith && (n(d.promoWithout) ?? 0) >= minWithout;

  return (
    <form action={action} className="pricing-form">
      <section className="panel price-preview">
        <h3>What customers pay</h3>
        <p className="small muted">Live preview. The website changes only when you save.</p>
        <ul>
          {examples.map((e) => (
            <li key={e.t}>
              <span>{e.t}</span>
              <span className="price-preview-amt">
                {e.q.promo && <s>{ghs(e.q.standardUnit * e.qty)}</s>} <b>{ghs(e.q.total)}</b>
                {e.qty > 1 && <span className="small muted"> · {ghs(e.q.unit)} each</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel">
        <h3>1. Normal prices</h3>
        <p className="small muted">Price per journal. Set a lower price for 2 or more if you like.</p>
        <div className="price-cards">
          <div className="price-card">
            <h4>With colour pencils</h4>
            <Price name="withSingle" label="Buying 1" value={d.withSingle} onChange={set("withSingle")} />
            <Price name="withMulti" label="Buying 2 or more" hint="each" value={d.withMulti} onChange={set("withMulti")} />
          </div>
          <div className="price-card">
            <h4>Without pencils</h4>
            <Price name="withoutSingle" label="Buying 1" value={d.withoutSingle} onChange={set("withoutSingle")} />
            <Price name="withoutMulti" label="Buying 2 or more" hint="each" value={d.withoutMulti} onChange={set("withoutMulti")} />
          </div>
        </div>
      </section>

      <section className="panel">
        <h3>2. Special offer</h3>
        <p className="small muted">While on, customers pay the offer price and see the normal price crossed out.</p>
        <div className="segmented big-toggle" role="group" aria-label="Special offer">
          <button type="button" aria-pressed={d.promoActive} onClick={() => set("promoActive")(true)}>Offer ON</button>
          <button type="button" aria-pressed={!d.promoActive} onClick={() => set("promoActive")(false)}>Offer OFF</button>
        </div>
        {d.promoActive && <input type="hidden" name="promoActive" value="on" />}
        <div className={`offer-fields${d.promoActive ? "" : " off"}`}>
          <label className="price-box">
            <span className="price-box-label">Offer name</span>
            <input name="promoLabel" className="input" value={d.promoLabel} onChange={(e) => set("promoLabel")(e.target.value)} maxLength={40} placeholder="Launch promo" />
          </label>
          <div className="price-cards">
            <Price name="promoWith" label="With pencils" hint="each, any quantity" value={d.promoWith} onChange={set("promoWith")} />
            <Price name="promoWithout" label="Without pencils" hint="each, any quantity" value={d.promoWithout} onChange={set("promoWithout")} />
          </div>
          {promoNotCheaper && <div className="alert alert-error small" role="status">These aren&apos;t lower than your normal prices, so no discount will show.</div>}
          {!d.promoActive && <p className="small muted" style={{ margin: 0 }}>Off. These prices are kept for next time.</p>}
        </div>
      </section>

      <section className="panel">
        <h3>3. Pages</h3>
        <label className="price-box" style={{ maxWidth: 240 }}>
          <span className="price-box-label">Pages in a journal</span>
          <input name="standardPages" type="number" inputMode="numeric" min={1} className="input" value={d.standardPages} onChange={(e) => set("standardPages")(e.target.value)} />
        </label>
        <p className="price-box-label" style={{ margin: "16px 0 6px" }}>Extra pages</p>
        <div className="choice-list">
          <label className={`choice${d.extraMode === "review" ? " on" : ""}`}>
            <input type="radio" name="extraMode" checked={d.extraMode === "review"} onChange={() => set("extraMode")("review")} />
            <span><b>I&apos;ll price them per order</b><br /><span className="small muted">You set the cost when reviewing.</span></span>
          </label>
          <label className={`choice${d.extraMode === "fixed" ? " on" : ""}`}>
            <input type="radio" name="extraMode" checked={d.extraMode === "fixed"} onChange={() => set("extraMode")("fixed")} />
            <span><b>Fixed price per page</b><br /><span className="small muted">Added automatically.</span></span>
          </label>
        </div>
        {d.extraMode === "fixed" ? (
          <div style={{ maxWidth: 240, marginTop: 12 }}>
            <Price name="extraPagePrice" label="Per extra page" value={d.extraPagePrice} onChange={set("extraPagePrice")} />
          </div>
        ) : (
          <input type="hidden" name="extraPagePrice" value="" />
        )}
      </section>

      {state && !state.ok && <div className="alert alert-error" role="alert">{state.message}</div>}
      <div className={`save-bar${changed ? " dirty" : ""}`}>
        <span className="small">{pending ? "Saving…" : changed ? <b>Unsaved changes</b> : state?.ok ? "✓ Saved and live" : "All saved"}</span>
        <span className="row" style={{ gap: 8 }}>
          {changed && !pending && <button type="button" className="pill" onClick={() => setD(saved)}>Undo</button>}
          <button className="pill primary" disabled={pending || !changed}>{pending ? "Saving…" : "Save prices"}</button>
        </span>
      </div>
    </form>
  );
}
