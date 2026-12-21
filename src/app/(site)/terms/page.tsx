import type { Metadata } from "next";
import Link from "next/link";
import { getContent } from "@/lib/content";

export const metadata: Metadata = { title: "Terms & Conditions", description: "Terms for using the Color Me website." };

export default async function TermsPage() {
  const site = await getContent("site");
  return (
    <section className="page-hero">
      <div className="narrow prose">
        <p className="eyebrow">Legal</p>
        <h1>Terms &amp; Conditions</h1>
        <p className="muted">Last updated: [DATE]. Working terms for the pre-launch website; to be reviewed by a qualified adviser before sales begin.</p>

        <h2>1. About this website</h2>
        <p>This website presents {site.brandName}, a personalised journal <strong>in development</strong>. It is used to share the concept and gather feedback. Nothing on this site is currently for sale.</p>

        <h2>2. Products, prices and availability</h2>
        <p>Editions, features and prices shown are concepts under consideration and may change or never be produced. Prices shown in surveys or on the Editions page are for research only and are not offers. Features are labelled &ldquo;confirmed&rdquo;, &ldquo;in development&rdquo; or &ldquo;concept&rdquo; to show their current status.</p>

        <h2>3. Future orders and pre-orders</h2>
        <p>If we open orders or paid reservations, the order page will clearly state the confirmed price, what&apos;s included, production and delivery estimates, payment terms and refund conditions before you pay. Those terms will apply to that order.</p>

        <h2>4. Your submissions</h2>
        <p>When you send feedback, ideas or survey answers, you allow us to use them to develop and improve our products. We will only display your feedback publicly if you tick the box giving permission, and we may decline to publish any submission. Please don&apos;t submit anything unlawful, abusive or that belongs to someone else.</p>

        <h2>5. Intellectual property</h2>
        <p>The journal designs, illustrations, text and branding on this site belong to {site.brandName} or are used with permission. Please don&apos;t copy or resell them. Sketches you create with the on-device preview are yours.</p>

        <h2>6. Acceptable use</h2>
        <p>Don&apos;t attempt to disrupt the site, access the admin area, submit automated or fake responses, or upload images of people without their permission.</p>

        <h2>7. Liability</h2>
        <p>We provide this website &ldquo;as is&rdquo; and do our best to keep it accurate and available, but we can&apos;t guarantee it will always be error-free.</p>

        <h2>8. Governing law</h2>
        <p>These terms are governed by the laws of the Republic of Ghana.</p>

        <h2>9. Contact</h2>
        <p>Questions? <Link href="/contact">Contact us</Link>.</p>
      </div>
    </section>
  );
}
