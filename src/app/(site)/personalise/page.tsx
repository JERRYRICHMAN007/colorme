import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import SketchDemo from "@/components/SketchDemo";
import TrackedLink from "@/components/TrackedLink";
import { IconCamera, IconCheck, IconLock, IconShield } from "@/components/Icons";

export const metadata: Metadata = {
  title: "Personalise Your Journal",
  description: "See how your own photographs become black-and-white colouring sketches inside your Color Me journal. Try a private, on-device preview.",
};

const PORTRAITS = ["january", "april", "july", "october"];

export default function PersonalisePage() {
  return (
    <>
      <section className="page-hero">
        <div className="container grid-2">
          <div>
            <p className="eyebrow">Personalisation <span className="badge badge-in-development" style={{ marginLeft: 8 }}>in development</span></p>
            <h1>Your photos, turned into art you colour</h1>
            <p className="lead">
              We turn your favourite photographs into clean black-and-white line art with defined outlines, white backgrounds and recognisable features, then
              place them on your monthly pages with plenty of room left to write.
            </p>
            <div className="row" style={{ marginTop: 24 }}>
              <Link href="/create" className="btn btn-primary">Create your journal</Link>
            <a href="#try" className="btn btn-ghost">Try a single photo</a>
              
            </div>
          </div>
          <div className="grid-2" style={{ gap: 14 }}>
            {PORTRAITS.map((m, i) => (
              <div key={m} className="card" style={{ padding: 8, transform: `rotate(${i % 2 ? 2 : -2}deg)` }}>
                <Image src={`/images/months/${m}-thumb.webp`} alt={`${m} page portrait sketch example`} width={420} height={543} sizes="(max-width: 760px) 45vw, 22vw" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head reveal">
            <p className="eyebrow">The process</p>
            <h2>From your camera roll to your journal</h2>
          </div>
          <div className="steps">
            {[
              { t: "Select your journal", d: "Choose your edition: standard, personalised, premium or gift." },
              { t: "Provide your photographs", d: "Up to 12 photos, shared privately once you order, never before." },
              { t: "Choose your options", d: "Name on the cover, your word for the year, which photo goes on which month." },
              { t: "Receive your journal", d: "We approve the sketches with you before printing, then deliver." },
            ].map((s) => (
              <div key={s.t} className="step reveal"><h3>{s.t}</h3><p className="muted">{s.d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-cream">
        <div className="container grid-2">
          <div className="reveal">
            <p className="eyebrow">What makes a good sketch</p>
            <h2>Designed for colouring, not just looking at</h2>
            <ul style={{ listStyle: "none", padding: 0 }} className="stack">
              {["Clean, defined outlines you can stay inside", "White background so your colours shine", "Minimal shading, with no muddy grey areas", "Recognisable facial features: it should look like you", "Composed to leave generous writing space beside it"].map((t) => (
                <li key={t} className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}><span style={{ color: "var(--sage-deep)", flex: "none" }}><IconCheck /></span>{t}</li>
              ))}
            </ul>
          </div>
          <div className="reveal card" style={{ padding: 10 }}>
            <Image src="/images/love-journal-cover.webp" alt="Example: a couple's photo turned into a line-art cover illustration with roses and hearts" width={1000} height={1000} sizes="(max-width: 760px) 90vw, 45vw" />
            <p className="small muted center" style={{ margin: "10px 0 4px" }}>Example cover concept: Love Journal edition</p>
          </div>
        </div>
      </section>

      <section className="section" id="try">
        <div className="narrow">
          <div className="section-head center reveal">
            <p className="eyebrow">Try it, privately</p>
            <h2>See yourself as a sketch</h2>
            <p className="lead">Optional. You don&apos;t need to share a photo to explore the site.</p>
          </div>
          <SketchDemo />
        </div>
      </section>

      <section className="section section-cream">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">Your trust comes first</p>
            <h2>How we&apos;ll handle your photos</h2>
          </div>
          <div className="grid-3">
            {[
              { icon: <IconLock />, t: "Never public", d: "Your photos and journal entries are never shown on the website or social media without your separate, written permission." },
              { icon: <IconCamera />, t: "Used only for your journal", d: "Photos for orders are used only to create your sketches, then deleted once your order is complete." },
              { icon: <IconShield />, t: "You stay in control", d: "Ask us at any time to see, correct or delete what we hold about you. We'll respond promptly." },
            ].map((c) => (
              <div key={c.t} className="card reveal"><div className="icon-circle">{c.icon}</div><h3>{c.t}</h3><p className="muted" style={{ margin: 0 }}>{c.d}</p></div>
            ))}
          </div>
          <p className="center" style={{ marginTop: 28 }}><Link href="/photo-policy" className="link-arrow">Read the full photo &amp; data policy →</Link></p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="cta-band">
            <h2>Would portraits make you more likely to buy?</h2>
            <p className="lead">That&apos;s exactly what we&apos;re trying to learn. Your answer helps decide whether personalisation goes into the first edition.</p>
            <div className="row" style={{ marginTop: 20 }}>
              <TrackedLink href="/help-us-create" cta="personalise_survey" className="btn btn-primary">Tell us in the survey</TrackedLink>
              <TrackedLink href="/editions" cta="personalise_editions" className="btn btn-ghost">Vote on editions</TrackedLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
