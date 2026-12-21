import type { Metadata } from "next";
import Link from "next/link";
import EditionsInterest from "@/components/EditionsInterest";
import { getContent } from "@/lib/content";

export const metadata: Metadata = {
  title: "Editions & Pricing",
  description: "Explore the Colour My Story editions under consideration (standard, personalised, digital, premium and gift) and tell us which you'd buy.",
};

export default function EditionsPage() {
  const editions = getContent("editions");
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Editions &amp; pricing</p>
          <h1>Which journal would you choose?</h1>
          <p className="lead">
            These are editions we&apos;re <strong>considering</strong>. None is on sale yet and prices are not final. The price you see is one of several
            we&apos;re testing, and your honest yes, maybe or no helps us find a fair price.
          </p>
        </div>
      </section>
      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <EditionsInterest editions={editions} />
          <div className="callout" style={{ marginTop: 40 }}>
            <strong>Our promise:</strong> we won&apos;t take any payment until we can clearly show what you&apos;re buying, the confirmed price, delivery
            estimates and refund terms. If we ever open pre-orders, all of that will be on the page before you pay.
          </div>
          <p style={{ marginTop: 24 }}>
            <Link href="/early-access" className="link-arrow">Get notified when editions are confirmed →</Link>
          </p>
        </div>
      </section>
    </>
  );
}
