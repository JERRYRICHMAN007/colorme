import type { Metadata } from "next";
import crypto from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrder, priceLineOf } from "@/lib/orders-server";
import { STATUS_LABEL } from "@/lib/orders";

export const metadata: Metadata = { title: "Your journal order", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const FLOW = ["submitted", "accepted", "in_production", "completed"];
const STEP_TEXT: Record<string, string> = {
  submitted: "We're reviewing your photos and story.",
  accepted: "Accepted! We've emailed you the final price and how to pay.",
  in_production: "Our designers are finishing your artwork and printing your journal.",
  completed: "Your printed journal is ready and on its way to you (or ready to pick up). Thank you for creating with Color Me!",
};

export default async function OrderStatus({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<Record<string, string>> }) {
  const { ref } = await params;
  const { t = "" } = await searchParams;
  const o = await getOrder(ref);
  // The private link token is required, so order refs can't be guessed.
  if (!o || t.length !== o.access_token.length || !crypto.timingSafeEqual(Buffer.from(t), Buffer.from(o.access_token))) notFound();
  const idx = FLOW.indexOf(o.status);
  const closed = o.status === "rejected" || o.status === "cancelled";

  return (
    <section className="section-tight">
      <div className="container" style={{ maxWidth: 760 }}>
        <div className="glass status-card">
          <p className="eyebrow">Order {o.ref}</p>
          <h1 style={{ fontSize: "clamp(1.8rem, 5vw, 2.6rem)" }}>{STATUS_LABEL[o.status] || o.status}</h1>
          <p className="lead">{closed ? "This order isn't going ahead. Check your email for details, or contact us with any questions." : STEP_TEXT[o.status] || "We're finishing your order."}</p>
          {!closed && (
            <ol className="status-steps">
              {FLOW.map((s, i) => (
                <li key={s} className={i < idx ? "done" : i === idx ? "now" : ""}>
                  <span>{i < idx ? "✓" : i + 1}</span>
                  {STATUS_LABEL[s]}
                </li>
              ))}
            </ol>
          )}
          <dl className="status-dl">
            <div><dt>Journal</dt><dd>{o.kind === "couple" ? "Personalised Couple Journal" : "Personalised Individual Journal"}, {o.pages} pages</dd></div>
            <div><dt>Printing</dt><dd>{o.quantity} × {o.pencils ? "with colour pencils" : "without colour pencils"}</dd></div>
            <div><dt>Photos</dt><dd>{o.photo_count}</dd></div>
            <div><dt>{o.status === "submitted" ? "Estimate" : "Price"}</dt><dd>{priceLineOf(o)}</dd></div>
            <div><dt>Received</dt><dd>{o.created_at.slice(0, 10)}</dd></div>
            <div><dt>You receive</dt><dd>Your printed journal, {o.delivery === "pickup" ? "ready to pick up" : "delivered to you"}. We don&apos;t send digital copies.</dd></div>
          </dl>
          <p className="small muted">Questions? <Link href="/contact">Contact us</Link> and quote {o.ref}.</p>
        </div>
      </div>
    </section>
  );
}
