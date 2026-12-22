import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/customers";
import OrderBuilder from "@/components/order/OrderBuilder";
import TrackedLink from "@/components/TrackedLink";
import { getPricing } from "@/lib/pricing-store";
import { canOrder } from "@/lib/launch";
import { ghs } from "@/lib/orders";

export const metadata: Metadata = {
  title: "Create Your Journal",
  description:
    "Your own personalised Color Me colouring journal, made from your photos and your story. Individual and couple journals, printed and delivered to you. Ordering opens soon.",
};

export const dynamic = "force-dynamic";

const STEPS = [
  { t: "Choose your journal", d: "An individual journal for you, or a couple journal for the two of you." },
  { t: "Upload your photos", d: "Up to 12 photos of you, or 6 of you both. Our designers turn them into colouring portraits." },
  { t: "Tell your story", d: "Your name, goals, memories and the little things you love, printed on your pages." },
  { t: "Book, then we create it", d: "We confirm your booking by email, design every page, print your journal and deliver it." },
];

export default async function CreatePage() {
  const pricing = await getPricing();
  const from = pricing.promo.active ? Math.min(pricing.promo.withoutPencils, pricing.withoutPencils.multi) : pricing.withoutPencils.multi;
  const { allowed, preview } = await canOrder();
  const me = await currentCustomer();

  if (!allowed) {
    return (
      <>
        <section className="page-hero create-hero">
          <div className="container grid-2">
            <div>
              <p className="eyebrow">Coming soon</p>
              <h1>
                Your photos. Your story. <span className="rainbow-text">Your journal.</span>
              </h1>
              <p className="lead">
                Booking opens very soon. Send us your photos and your story, and our team designs, prints and delivers your journal.
              </p>
              <div className="row" style={{ marginTop: 24 }}>
                <TrackedLink href="/early-access" cta="soon_early_access" className="btn btn-primary">Tell me when it opens</TrackedLink>
                <TrackedLink href="/explore" cta="soon_explore" className="btn btn-ghost">See sample pages</TrackedLink>
              </div>
              <p className="small muted" style={{ marginTop: 12 }}>
                {me ? (
                  <>You&apos;re signed in as <b>{me.name}</b>, so you&apos;ll be ready to order the moment it opens.</>
                ) : (
                  <>Want a head start? <Link href="/account?next=/create">Create your account now</Link> and you can order the moment it opens.</>
                )}
              </p>
              <p className="small muted" style={{ marginTop: 16 }}>
                Launch prices from <b>{ghs(from)}</b> per journal. <TrackedLink href="/editions" cta="soon_pricing">See pricing</TrackedLink>
              </p>
            </div>
            <div className="soon-art" aria-hidden="true">
              <div className="soon-page one"><Image src="/images/months/june.webp" alt="" width={500} height={647} /></div>
              <div className="soon-page two"><Image src="/images/june-coloured.webp" alt="" width={500} height={647} /></div>
              <span className="soon-badge">Coming soon</span>
            </div>
          </div>
        </section>
        <section className="section-tight">
          <div className="container">
            <h2 style={{ textAlign: "center" }}>How it will work</h2>
            <div className="grid-4" style={{ marginTop: 24 }}>
              {STEPS.map((s, i) => (
                <div key={s.t} className="card">
                  <p className="eyebrow" style={{ marginBottom: 6 }}>Step {i + 1}</p>
                  <h3 style={{ fontSize: "1.15rem" }}>{s.t}</h3>
                  <p className="muted small" style={{ margin: 0 }}>{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </>
    );
  }

  // Everyone who orders has an account, so we know who the journal is for and where to deliver it.
  // (A signed-in admin can still test the flow without one.)
  if (!me && !preview) redirect("/account?next=/create");

  return (
    <>
      <section className="page-hero create-hero compact">
        <div className="container">
          {preview && (
            <div className="alert" role="status" style={{ marginBottom: 16, background: "#fff4d6", border: "1px solid #f1d27a" }}>
              <b>Admin preview.</b> Ordering is closed to the public (coming soon). You can test the full flow because you&apos;re signed in.
            </div>
          )}
          {me && (
            <div className="acct-chip">
              <span className="acct-chip-avatar" aria-hidden="true">{me.name.trim().charAt(0).toUpperCase() || "?"}</span>
              <span className="acct-chip-text">
                <span className="acct-chip-label">Booking as</span>
                <b>{me.name}</b>
                <span className="acct-chip-email">{me.email}</span>
              </span>
              <Link href="/account" className="acct-chip-link">My account</Link>
            </div>
          )}
          <p className="eyebrow">Book your journal</p>
          <h1>
            Your photos. Your story. <span className="rainbow-text">Your journal.</span>
          </h1>
          <p className="lead">
            Choose an individual or couple journal, send us your photos and tell us about yourself. Our team designs every page for you. Printing from{" "}
            <b>{ghs(from)}</b>. You pay only after we accept your order.
          </p>
        </div>
      </section>
      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <OrderBuilder
            pricing={pricing}
            account={me ? { name: me.name, email: me.email, phone: me.phone, city: me.city || "", address: me.address || "", gps: me.gps || "" } : null}
          />
        </div>
      </section>
    </>
  );
}
