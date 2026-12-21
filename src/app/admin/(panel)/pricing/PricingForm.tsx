"use client";

import { useActionState } from "react";
import type { Pricing } from "@/lib/orders";
import { savePricingAction, type PricingResult } from "../orders/actions";

const Money = ({ name, label, value, phoneLabel }: { name: string; label: string; value: number; phoneLabel?: string }) => (
  <label className="small">
    {label}
    {phoneLabel && <span className="phone-only">{phoneLabel}</span>}
    <span className="money"><span>GH₵</span><input name={name} type="number" min={0} step="0.01" defaultValue={value} className="input" required /></span>
  </label>
);

export default function PricingForm({ p }: { p: Pricing }) {
  const [state, action, pending] = useActionState<PricingResult | null, FormData>(savePricingAction, null);
  return (
    <form action={action} className="stack" style={{ maxWidth: 760 }}>
      <section className="panel">
        <h3>Standard prices (per journal)</h3>
        <div className="price-grid">
          <span className="desk-only" />
          <b className="desk-only">1 journal</b>
          <b className="desk-only">2 or more (each)</b>
          <b>With colour pencils</b>
          <Money name="withSingle" label="" phoneLabel="1 journal" value={p.withPencils.single} />
          <Money name="withMulti" label="" phoneLabel="2 or more (each)" value={p.withPencils.multi} />
          <b>Without colour pencils</b>
          <Money name="withoutSingle" label="" phoneLabel="1 journal" value={p.withoutPencils.single} />
          <Money name="withoutMulti" label="" phoneLabel="2 or more (each)" value={p.withoutPencils.multi} />
        </div>
      </section>
      <section className="panel">
        <h3>Promotion</h3>
        <label className="switch-row">
          <input type="checkbox" name="promoActive" defaultChecked={p.promo.active} />
          <span><b>Promo is on</b><br /><span className="small muted">When on, customers pay the promo price (if it&apos;s lower) and see the standard price crossed out.</span></span>
        </label>
        <div className="price-grid two">
          <label className="small">Promo name<input name="promoLabel" className="input" defaultValue={p.promo.label} maxLength={40} /></label>
          <span />
          <Money name="promoWith" label="Promo price with pencils" value={p.promo.withPencils} />
          <Money name="promoWithout" label="Promo price without pencils" value={p.promo.withoutPencils} />
        </div>
      </section>
      <section className="panel">
        <h3>Pages</h3>
        <div className="price-grid two">
          <label className="small">Standard journal length (pages)<input name="standardPages" type="number" min={1} defaultValue={p.standardPages} className="input" /></label>
          <label className="small">
            Price per extra page, per journal
            <span className="money"><span>GH₵</span><input name="extraPagePrice" type="number" min={0} step="0.01" defaultValue={p.extraPagePrice ?? ""} className="input" placeholder="Not set" /></span>
            <span className="muted">Leave empty to price extra pages when you review each order.</span>
          </label>
        </div>
      </section>
      {state && <div className={`alert ${state.ok ? "alert-success" : "alert-error"}`} role="status">{state.message}</div>}
      <div><button className="pill primary" disabled={pending}>{pending ? "Saving…" : "Save prices"}</button></div>
    </form>
  );
}
