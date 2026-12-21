import type { Metadata } from "next";
import Link from "next/link";
import ContactForm from "@/components/ContactForm";
import { getContent } from "@/lib/content";

export const metadata: Metadata = {
  title: "Contact & FAQ",
  description: "Get in touch with Color Me, and find answers to common questions about the personalised journal.",
};

export default async function ContactPage() {
  const site = await getContent("site");
  const faq = await getContent("faq");
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Contact &amp; FAQ</p>
          <h1>We&apos;d love to hear from you</h1>
          <p className="lead">Questions, ideas, partnerships or privacy requests. Every message reaches the founder.</p>
        </div>
      </section>
      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container grid-2" style={{ alignItems: "start" }}>
          <ContactForm />
          <div className="stack">
            <div className="card">
              <h3>Other ways to reach us</h3>
              <p style={{ margin: "0 0 6px" }}><strong>Email:</strong> <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a></p>
              <p style={{ margin: "0 0 6px" }}><strong>WhatsApp:</strong> {site.whatsapp}</p>
              <p style={{ margin: 0 }}><strong>Based in:</strong> {site.location}</p>
              <div className="row" style={{ marginTop: 16 }}>
                {site.socials.map((s) => (
                  <a key={s.label} href={s.url} className="btn btn-ghost btn-sm" target="_blank" rel="noopener noreferrer">{s.label}</a>
                ))}
              </div>
            </div>
            <div className="card">
              <h3>Policies</h3>
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                <li><Link href="/privacy">Privacy policy</Link></li>
                <li><Link href="/photo-policy">Photo &amp; data-handling policy</Link></li>
                <li><Link href="/terms">Terms &amp; conditions</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="narrow">
          <div className="section-head center"><p className="eyebrow">FAQ</p><h2>Frequently asked questions</h2></div>
          <div className="faq">
            {faq.map((f) => (<details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>))}
          </div>
        </div>
      </section>
    </>
  );
}
