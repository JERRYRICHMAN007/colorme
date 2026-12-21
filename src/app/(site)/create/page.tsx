import type { Metadata } from "next";
import OrderBuilder from "@/components/order/OrderBuilder";
import { getPricing } from "@/lib/pricing-store";
import { ghs } from "@/lib/orders";

export const metadata: Metadata = {
  title: "Create Your Journal",
  description:
    "Order your own personalised Color Me colouring journal. Choose an individual or couple journal, upload your photos, tell us your story, preview every page and send your order for review.",
};

export const dynamic = "force-dynamic";

export default async function CreatePage() {
  const pricing = await getPricing();
  const from = pricing.promo.active ? Math.min(pricing.promo.withoutPencils, pricing.withoutPencils.multi) : pricing.withoutPencils.multi;
  return (
    <>
      <section className="page-hero create-hero compact">
        <div className="container">
          <p className="eyebrow">Create your journal</p>
          <h1>
            Your photos. Your story. <span className="rainbow-text">Your journal.</span>
          </h1>
          <p className="lead">
            Choose an individual or couple journal, upload your photos and tell us about yourself. Preview every page, then send it to us for review. Printing from{" "}
            <b>{ghs(from)}</b>. You pay only after we accept your order.
          </p>
        </div>
      </section>
      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <OrderBuilder pricing={pricing} />
        </div>
      </section>
    </>
  );
}
