import type { Metadata } from "next";
import Image from "next/image";
import TrackedLink from "@/components/TrackedLink";
import { getContent } from "@/lib/content";

export const metadata: Metadata = {
  title: "About the Brand",
  description: "Why Colour My Story exists: a creative way to plan your life, track your growth, preserve meaningful moments and see how far you've come.",
};

export default function AboutPage() {
  const site = getContent("site");
  return (
    <>
      <section className="page-hero">
        <div className="container grid-2">
          <div>
            <p className="eyebrow">Our story</p>
            <h1>We live remarkable stories. We just rarely write them down.</h1>
          </div>
          <p className="lead" style={{ margin: 0 }}>
            People set goals, make plans, experience significant moments and dream about the future, yet the journey itself often goes undocumented.
            By December, the year is a blur.
          </p>
        </div>
      </section>

      <section className="section-tight">
        <div className="container grid-2">
          <div className="card" style={{ padding: 10, transform: "rotate(-2deg)" }}>
            <Image src="/images/twelve-months.webp" alt="Twelve monthly journal pages, each with a portrait sketch, goals and gratitude corner" width={1080} height={720} sizes="(max-width: 760px) 90vw, 45vw" />
          </div>
          <div className="stack">
            <h2>Colour My Story is here to change that.</h2>
            <p>
              It gives you a creative way to plan your life, watch your growth, preserve meaningful experiences and look back at how far you&apos;ve come.
            </p>
            <p>
              Every month opens with a portrait you can colour, often of you. Beside it is room to write what matters: your money goals and your faith,
              your career and your relationships, your plans for the week and the things you&apos;re grateful for.
            </p>
            <p>
              Then, when the year ends, you sit down with your journal and see it honestly: what you planned, what you achieved, what you learned and what
              you&apos;ll carry forward.
            </p>
            <p className="script" style={{ fontSize: "2.2rem", margin: 0 }}>{site.philosophy}</p>
          </div>
        </div>
      </section>

      <section className="section section-cream">
        <div className="container">
          <div className="section-head center">
            <p className="eyebrow">What we believe</p>
            <h2>Our values</h2>
          </div>
          <div className="grid-3">
            {[
              { t: "Built with you", d: "We're designing the first edition with our community, not for it. Your feedback directly decides what we make." },
              { t: "Beautiful and usable", d: "Decoration never steals your writing space. A journal should be lovely to look at and easy to use." },
              { t: "Honest by default", d: "No fake reviews, no invented numbers, no pressure. We tell you what's ready and what isn't." },
              { t: "Your privacy, protected", d: "Your photos and reflections are personal. We treat them that way, always." },
              { t: "Growth you can see", d: "Real goals, real percentages, real reflection. Not just pretty pages." },
              { t: "Rooted in Ghana", d: `Made in ${site.location}, for people here and around the world.` },
            ].map((v) => (
              <div key={v.t} className="card reveal"><h3>{v.t}</h3><p className="muted" style={{ margin: 0 }}>{v.d}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight">
        <div className="container">
          <div className="cta-band">
            <h2>Help us write the first chapter.</h2>
            <div className="row" style={{ marginTop: 20 }}>
              <TrackedLink href="/help-us-create" cta="about_survey" className="btn btn-primary">Take the survey</TrackedLink>
              <TrackedLink href="/early-access" cta="about_early_access" className="btn btn-ghost">Join early access</TrackedLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
