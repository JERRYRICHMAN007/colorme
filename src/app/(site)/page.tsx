import Image from "next/image";
import Link from "next/link";
import HeroHeadline from "@/components/HeroHeadline";
import HeroMockup from "@/components/HeroMockup";
import EarlyAccessForm from "@/components/EarlyAccessForm";
import ReviewCalculator from "@/components/ReviewCalculator";
import TrackedLink from "@/components/TrackedLink";
import { IconArrow, IconBook, IconCamera, IconChart, IconHeart, IconPencil, IconShield, IconTarget, IconUsers } from "@/components/Icons";
import { getContent } from "@/lib/content";

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

export default function Home() {
  const faq = getContent("faq").slice(0, 5);
  const features = getContent("features");
  const site = getContent("site");

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">The {site.journalYear} personalised journal</p>
            <HeroHeadline />
            <p className="lead">
              Meet <strong>Colour My Story</strong>, a personalised journal that helps you plan your goals, capture your memories, colour your
              experiences and celebrate your growth.
            </p>
            <div className="hero-actions">
              <TrackedLink href="/explore" cta="hero_discover" className="btn btn-primary">
                Discover your journal <IconArrow />
              </TrackedLink>
              <TrackedLink href="/help-us-create" cta="hero_help" className="btn btn-ghost">
                Help us create it
              </TrackedLink>
            </div>
            <p className="hero-note">
              <span className="badge badge-in-development">In development</span> Shaped with our community. Not on sale yet.
            </p>
          </div>
          <HeroMockup />
        </div>
      </section>

      {/* PHILOSOPHY */}
      <section className="section-tight section-cream">
        <div className="container reveal">
          <p className="philosophy">&ldquo;{site.philosophy}&rdquo;</p>
          <div className="verbs" aria-hidden="true">
            <span>plan it</span><span>live it</span><span>colour it</span><span>remember it</span>
          </div>
        </div>
      </section>

      {/* WHAT IT IS */}
      <section className="section">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">Four books in one</p>
            <h2>More than a planner. A record of your becoming.</h2>
            <p className="lead">Colour My Story brings together everything people usually scatter across notebooks, phone notes and photo albums.</p>
          </div>
          <div className="grid-4">
            {[
              { icon: <IconTarget />, t: "A planner", d: "Monthly goals across finances, career, business, academics, relationships and faith, with weekly steps." },
              { icon: <IconBook />, t: "A vision journal", d: "Your word for the year, affirmations, intentions and a vision of who you're becoming." },
              { icon: <IconHeart />, t: "A memory book", d: "Gratitude corners, favourite moments and a letter to the person you were in January." },
              { icon: <IconPencil />, t: "A colouring book", d: "Hand-drawn line art, including portraits made from your own photos, ready for your colours." },
            ].map((c, i) => (
              <div key={c.t} className="card card-hover reveal" style={{ transitionDelay: `${i * 80}ms` }}>
                <div className="icon-circle">{c.icon}</div>
                <h3>{c.t}</h3>
                <p className="muted" style={{ margin: 0 }}>{c.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* DIFFERENT */}
      <section className="section section-blush">
        <div className="container grid-2">
          <div className="reveal">
            <p className="eyebrow">What makes it different</p>
            <h2>You, on every page.</h2>
            <p className="lead">
              Your own photographs become clean black-and-white sketches, printed beside your goals so you can colour them in as the year unfolds. It&apos;s your
              story, illustrated.
            </p>
            <div className="compare" style={{ marginTop: 28 }}>
              <div className="old">
                <p className="label">Ordinary planner</p>
                <ul><li>Generic stock pages</li><li>Abandoned by March</li><li>No way to measure the year</li><li>Nothing to look back on</li></ul>
              </div>
              <div className="new">
                <p className="label">Colour My Story</p>
                <ul><li>Your portraits, your story</li><li>Creative, so you keep coming back</li><li>Real % achievement review</li><li>A keepsake of your year</li></ul>
              </div>
            </div>
            <p style={{ marginTop: 24 }}>
              <Link href="/personalise" className="link-arrow">See how personalisation works <IconArrow /></Link>
            </p>
          </div>
          <div className="reveal" style={{ position: "relative" }}>
            <div className="card" style={{ padding: 12, transform: "rotate(2deg)" }}>
              <Image src="/images/months/june.webp" alt="June page from the journal with a portrait sketch, monthly goals and gratitude section" width={1000} height={1294} sizes="(max-width: 760px) 90vw, 45vw" />
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="section">
        <div className="container">
          <div className="section-head reveal">
            <p className="eyebrow">How it works</p>
            <h2>Four simple steps to your story</h2>
          </div>
          <div className="steps">
            {[
              { t: "Choose your journal", d: "Pick the edition that fits you, for yourself or as a gift." },
              { t: "Share your photos", d: "Choose favourite photos, privately and with clear consent." },
              { t: "Personalise it", d: "Your name, your word for the year, your portraits on each month." },
              { t: "Plan, colour, remember", d: "Write, colour and review your year, then keep it forever." },
            ].map((s, i) => (
              <div key={s.t} className="step reveal" style={{ transitionDelay: `${i * 80}ms` }}>
                <h3>{s.t}</h3>
                <p className="muted">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SAMPLE PAGES */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-head row reveal" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <p className="eyebrow">Sample pages</p>
              <h2 style={{ marginBottom: 0 }}>Twelve months, twelve portraits</h2>
            </div>
            <TrackedLink href="/explore" cta="samples_explore" className="btn btn-ghost">Open the journal preview</TrackedLink>
          </div>
          <div className="thumb-strip reveal">
            {MONTHS.map((m) => (
              <Link key={m} href={`/explore?page=${m}`} aria-label={`Preview the ${m} page`}>
                <Image src={`/images/months/${m}-thumb.webp`} alt="" width={420} height={543} sizes="(max-width: 760px) 30vw, 15vw" />
                <span style={{ textTransform: "capitalize" }}>{m}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* YEAR END REVIEW */}
      <section className="section">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">The year-end review</p>
            <h2>See exactly how far you came</h2>
            <p className="lead">
              In December, review six areas of life: what you planned, what went right, what went wrong, and your real completion percentage based on
              your own target. Try it:
            </p>
          </div>
          <div className="reveal"><ReviewCalculator /></div>
        </div>
      </section>

      {/* FEATURES STATUS */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-head reveal">
            <p className="eyebrow">Honest progress</p>
            <h2>What&apos;s confirmed, and what we&apos;re still building</h2>
          </div>
          <div className="grid-3">
            {features.slice(0, 9).map((f) => (
              <div key={f.id} className="card reveal">
                <span className={`badge badge-${f.status}`}>{f.status.replace("-", " ")}</span>
                <h3 style={{ marginTop: 14 }}>{f.title}</h3>
                <p className="muted small" style={{ margin: 0 }}>{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PARTICIPATE */}
      <section className="section">
        <div className="container">
          <div className="cta-band reveal">
            <div className="grid-2">
              <div>
                <p className="eyebrow" style={{ color: "var(--gold-soft)" }}>Build it with us</p>
                <h2>Your opinion could shape the journal of the future.</h2>
                <p className="lead">
                  We&apos;d rather build the journal you&apos;ll actually use than guess. Three minutes of your honest answers will decide what goes into the first edition.
                </p>
              </div>
              <div className="stack">
                {[
                  { icon: <IconChart size={20} />, t: "Tell us which features matter" },
                  { icon: <IconCamera size={20} />, t: "Decide on portrait personalisation" },
                  { icon: <IconUsers size={20} />, t: "Help us set a fair price" },
                ].map((x) => (
                  <div key={x.t} className="row" style={{ color: "#eadccc" }}>{x.icon}<span>{x.t}</span></div>
                ))}
                <div className="row" style={{ marginTop: 20 }}>
                  <TrackedLink href="/help-us-create" cta="band_survey" className="btn btn-primary">Take the 3-minute survey</TrackedLink>
                  <TrackedLink href="/community" cta="band_feedback" className="btn btn-ghost">Leave quick feedback</TrackedLink>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* EARLY ACCESS + FAQ */}
      <section className="section section-blush" id="early-access">
        <div className="container grid-2" style={{ alignItems: "start" }}>
          <div className="reveal">
            <p className="eyebrow">Early access</p>
            <h2>Be among the first to experience Colour My Story.</h2>
            <p className="lead">{site.launchIncentive}</p>
            <p className="row small muted" style={{ marginTop: 18 }}><IconShield size={18} /> We only email you if you say yes, and you can leave any time.</p>
          </div>
          <div className="reveal"><EarlyAccessForm /></div>
        </div>
      </section>

      <section className="section">
        <div className="narrow">
          <div className="section-head center reveal">
            <p className="eyebrow">Questions</p>
            <h2>Frequently asked</h2>
          </div>
          <div className="faq reveal">
            {faq.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <p className="center" style={{ marginTop: 28 }}>
            <Link href="/contact" className="link-arrow">More questions? Contact us <IconArrow /></Link>
          </p>
        </div>
      </section>
    </>
  );
}
