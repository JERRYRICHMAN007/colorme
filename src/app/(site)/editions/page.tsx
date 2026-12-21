import type { Metadata } from "next";
import TrackedLink from "@/components/TrackedLink";
import { getPricing } from "@/lib/pricing-store";
import { EXTRA_PAGES, ghs } from "@/lib/orders";
import { ordersOpen } from "@/lib/launch";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Printing prices for personalised Color Me journals, with or without colour pencils. Individual and couple journals, 13 pages as standard.",
};

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const p = await getPricing();
  const promo = p.promo.active;
  const card = (pencils: boolean) => {
    const tier = pencils ? p.withPencils : p.withoutPencils;
    const promoPrice = pencils ? p.promo.withPencils : p.promo.withoutPencils;
    const showPromo = promo && promoPrice < tier.single;
    return (
      <div className="price-card glass">
        {showPromo && <span className="promo-ribbon">{p.promo.label}</span>}
        <h2 style={{ margin: 0, fontSize: "1.4rem" }}>{pencils ? "With colour pencils" : "Without colour pencils"}</h2>
        <div className="big">
          {showPromo && <s>{ghs(tier.single)}</s>}
          {ghs(showPromo ? promoPrice : tier.single)}
        </div>
        <p className="muted" style={{ margin: 0 }}>
          per journal{showPromo ? " while the promo lasts" : ""}. 2 or more: <b>{ghs(showPromo ? Math.min(promoPrice, tier.multi) : tier.multi)} each</b>.
        </p>
        <ul className="ticks">
          <li>{p.standardPages} pages: front cover and 12 monthly pages</li>
          <li>Your photos turned into colouring portraits</li>
          <li>Individual or couple journal</li>
          {pencils && <li>A set of colour pencils included</li>}
        </ul>
      </div>
    );
  };

  return (
    <>
      <section className="page-hero compact">
        <div className="container">
          <p className="eyebrow">Pricing</p>
          <h1>Simple printing prices</h1>
          <p className="lead">Every journal is personalised with your photos and story. Choose whether you&apos;d like colour pencils included. You pay only after we accept your order.</p>
        </div>
      </section>
      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container stack">
          <div className="price-cards">
            {card(true)}
            {card(false)}
          </div>

          <div className="glass" style={{ padding: 8, overflowX: "auto" }}>
            <table className="price-table">
              <thead>
                <tr><th>Order quantity</th><th className="num">With colour pencils</th><th className="num">Without colour pencils</th></tr>
              </thead>
              <tbody>
                <tr><td>1 journal</td><td className="num"><b>{ghs(p.withPencils.single)}</b></td><td className="num"><b>{ghs(p.withoutPencils.single)}</b></td></tr>
                <tr><td>2 or more journals (each)</td><td className="num"><b>{ghs(p.withPencils.multi)}</b></td><td className="num"><b>{ghs(p.withoutPencils.multi)}</b></td></tr>
                {promo && (
                  <tr><td>{p.promo.label} (each)</td><td className="num"><b>{ghs(p.promo.withPencils)}</b></td><td className="num"><b>{ghs(p.promo.withoutPencils)}</b></td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="callout">
            <strong>Extra pages.</strong> The standard journal has {p.standardPages} pages. You can add{" "}
            {EXTRA_PAGES.map((e) => e.individual.toLowerCase()).join(", ").replace(/, ([^,]*)$/, " or $1")} pages.{" "}
            {p.extraPagePrice !== null ? <>Each extra page adds {ghs(p.extraPagePrice)} per journal.</> : <>Prices vary with the number of pages; we confirm the cost of extra pages when we review your order.</>}{" "}
            Delivery is arranged and priced with you separately.
          </div>

          <div className="row">
            {(await ordersOpen()) ? (
              <TrackedLink href="/create" cta="pricing_create" className="btn btn-primary">Create your journal</TrackedLink>
            ) : (
              <TrackedLink href="/early-access" cta="pricing_notify" className="btn btn-primary">Ordering opens soon: get notified</TrackedLink>
            )}
            <TrackedLink href="/explore" cta="pricing_explore" className="btn btn-ghost">See the pages</TrackedLink>
          </div>
        </div>
      </section>
    </>
  );
}
