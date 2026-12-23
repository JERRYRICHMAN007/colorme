import Image from "next/image";
import Link from "next/link";
import HeroHeadline from "@/components/HeroHeadline";
import HeroMockup from "@/components/HeroMockup";
import EarlyAccessForm from "@/components/EarlyAccessForm";
import ReviewCalculator from "@/components/ReviewCalculator";
import TrackedLink from "@/components/TrackedLink";
import BeforeAfter from "@/components/BeforeAfter";
import AdvertVideo from "@/components/AdvertVideo";
import JournalGallery from "@/components/JournalGallery";
import { getPricing } from "@/lib/pricing-store";
import { ghs } from "@/lib/orders";
import { IconArrow, IconBook, IconCamera, IconChart, IconHeart, IconPencil, IconShield, IconTarget, IconUsers } from "@/components/Icons";
import { getContent } from "@/lib/content";
import { ordersOpen } from "@/lib/launch";


export default async function Home() {
  const faq = (await getContent("faq")).slice(0, 5);
  const site = await getContent("site");
  const pricing = await getPricing();
  const open = await ordersOpen();
  const fromPrice = pricing.promo.active ? Math.min(pricing.promo.withoutPencils, pricing.withoutPencils.multi) : pricing.withoutPencils.multi;

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <p className="eyebrow">The {site.journalYear} personalised journal</p>
            <HeroHeadline />
            <p className="lead">
              Meet <strong>Color Me</strong>, a personalised journal that helps you plan your goals, capture your memories, colour your
              experiences and celebrate your growth.
            </p>
            <div className="hero-actions">
              <TrackedLink href="/create" cta="hero_create" className="btn btn-primary">
                {open ? "Create your journal" : "Create yours: coming soon"} <IconArrow />
              </TrackedLink>
              <TrackedLink href="/explore" cta="hero_discover" className="btn btn-ghost">
                Explore sample pages
              </TrackedLink>
            </div>
            <p className="hero-note">
              {open ? (
                <><span className="badge badge-confirmed">Orders open</span> <span>Individual &amp; couple journals from <b>{ghs(fromPrice)}</b>. You pay only after we accept your order.</span></>
              ) : (
                <><span className="badge badge-in-development">Coming soon</span> <span>Personalised individual &amp; couple journals, from <b>{ghs(fromPrice)}</b> at launch. <TrackedLink href="/early-access" cta="hero_notify">Get notified</TrackedLink></span></>
              )}
            </p>
          </div>
          <HeroMockup />
        </div>
      </section>

      {/* THE ADVERT VIDEO */}
      <section className="advert-section" aria-labelledby="advert-title">
        <div className="advert-backdrop" aria-hidden="true" />
        <div className="container advert-grid">
          <div className="advert-copy reveal reveal-left">
            <p className="eyebrow">See it in action</p>
            <h2 id="advert-title">
              Plan it. Track it. <span className="script">Colour it. Live it!</span>
            </h2>
            <p className="lead">A two-minute look at the real Color Me journals: the pages you fill, the goals you track and the portraits you colour.</p>
            <ul className="advert-points stagger">
              <li><span style={{ background: "#e8197d" }} />Set goals and track your progress</li>
              <li><span style={{ background: "#ffb703" }} />Colour portraits made from your photos</li>
              <li><span style={{ background: "#8b5cf6" }} />Personal, couple, family or gift journals</li>
            </ul>
          </div>
          <div className="reveal reveal-scale">
            <AdvertVideo src="/video/colorme-advert.mp4" poster="/video/colorme-advert-poster.jpg" length="2 min" />
          </div>
        </div>
      </section>

      {/* PHILOSOPHY */}
      <section className="section-tight section-cream">
        <div className="container reveal">
          <p className="philosophy">&ldquo;{site.philosophy}&rdquo;</p>
          <div className="verbs stagger" aria-hidden="true">
            <span>plan it</span><span>track it</span><span>colour it</span><span>live it</span>
          </div>
        </div>
      </section>

      {/* CREATE YOURS */}
      <section className="section-tight">
        <div className="container">
          <div className="create-band reveal">
            <div className="grid-2">
              <div>
                <p className="eyebrow" style={{ color: "#fff" }}>Create yours</p>
                <h2>{open ? "Order a journal made from your own photos" : "Soon: a journal made from your own photos"}</h2>
                <p className="lead" style={{ color: "rgba(255,255,255,.92)" }}>
                  Send us your photos and your story. We confirm your booking and price, then our team designs, prints and delivers your journal.
                </p>
                <ol className="create-steps">
                  <li><b>Pick a journal</b>: individual (up to 12 photos) or couple (up to 6)</li>
                  <li><b>Upload photos and write your story</b>, then choose a design</li>
                  <li><b>Book</b>. We confirm by email before you pay, then design it for you</li>
                </ol>
                <div className="hero-actions" style={{ marginBottom: 0 }}>
                  {open ? (
                    <TrackedLink href="/create" cta="band_create" className="btn btn-primary">Start creating <IconArrow /></TrackedLink>
                  ) : (
                    <TrackedLink href="/early-access" cta="band_notify" className="btn btn-primary">Tell me when it opens <IconArrow /></TrackedLink>
                  )}
                </div>
              </div>
              <div className="create-art">
                <Image src="/images/logo-full.webp" alt="Color Me logo with pencils, hibiscus flowers and a butterfly" width={1000} height={657} sizes="(max-width: 760px) 90vw, 45vw" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BEFORE / AFTER */}
      <section className="section ba-section">
        <div className="container grid-2">
          <div className="reveal reveal-left">
            <p className="eyebrow">Before &amp; after colour</p>
            <h2>
              Every page starts in black and white. <span className="script">You bring it to life.</span>
            </h2>
            <p className="lead">
              Drag the slider to see a real June page from our 2027 journal, before and after it&apos;s coloured in. Your portrait, your goals, your calendar,
              all in the colours you choose.
            </p>
            <div className="swatches" aria-hidden="true">
              {["#ec1a84", "#ff9cca", "#fbbf0a", "#8cc919", "#1e96e6", "#9b34c4", "#c68a60"].map((c) => <span key={c} style={{ background: c }} />)}
            </div>
            <div className="row">
              <TrackedLink href="/create" cta="ba_create" className="btn btn-primary">Design yours <IconArrow /></TrackedLink>
              <TrackedLink href="/explore?page=june" cta="ba_explore" className="btn btn-ghost">See the full page</TrackedLink>
            </div>
          </div>
          <div className="reveal reveal-right">
            <BeforeAfter />
            <p className="ba-note">Coloured digitally to show the idea. Your journal arrives uncoloured, ready for your pencils.</p>
          </div>
        </div>
      </section>

      {/* REAL JOURNALS */}
      <section className="section section-cream">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">Journals we&apos;ve made</p>
            <h2>Real, printed journals <span className="script">made by Color Me</span></h2>
            <p className="lead">A look inside printed Color Me journals: personal pages, monthly portraits and the Love Journal. Tap any photo to see it bigger.</p>
          </div>
          <div className="reveal"><JournalGallery /></div>
          <p className="center" style={{ marginTop: 28 }}>
            <TrackedLink href="/create" cta="gallery_book" className="btn btn-primary">Book your journal <IconArrow /></TrackedLink>
          </p>
        </div>
      </section>

      {/* WHAT IT IS */}
      <section className="section">
        <div className="container">
          <div className="section-head center reveal">
            <p className="eyebrow">Four books in one</p>
            <h2>More than a planner. A record of your becoming.</h2>
            <p className="lead">Color Me brings together everything people usually scatter across notebooks, phone notes and photo albums.</p>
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
          <div className="reveal reveal-left">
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
                <p className="label">Color Me</p>
                <ul><li>Your portraits, your story</li><li>Creative, so you keep coming back</li><li>Real % achievement review</li><li>A keepsake of your year</li></ul>
              </div>
            </div>
            <p style={{ marginTop: 24 }}>
              <Link href="/create" className="link-arrow">Book your journal <IconArrow /></Link>
            </p>
          </div>
          <div className="reveal reveal-right">
            <div className="price-card glass">
              {pricing.promo.active && <span className="promo-ribbon">{pricing.promo.label}</span>}
              <p className="eyebrow" style={{ margin: 0 }}>Printing prices</p>
              <div className="home-prices">
                <div><span className="small muted">With colour pencils</span><b>{ghs(pricing.promo.active ? Math.min(pricing.promo.withPencils, pricing.withPencils.single) : pricing.withPencils.single)}</b></div>
                <div><span className="small muted">Without pencils</span><b>{ghs(pricing.promo.active ? Math.min(pricing.promo.withoutPencils, pricing.withoutPencils.single) : pricing.withoutPencils.single)}</b></div>
              </div>
              <p className="small muted" style={{ margin: 0 }}>{pricing.standardPages} pages per journal · 2 or more from {ghs(pricing.withoutPencils.multi)} each</p>
              <div className="row">
                <TrackedLink href="/create" cta="diff_create" className="btn btn-primary">Create your journal <IconArrow /></TrackedLink>
                <TrackedLink href="/editions" cta="diff_pricing" className="btn btn-ghost">All prices</TrackedLink>
              </div>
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
              { t: "Choose your journal", d: "Individual or couple, with or without colour pencils." },
              { t: "Upload your photos", d: "Up to 12 photos (6 for couples), stored privately and deleted after your order." },
              { t: "Tell your story", d: "Your names, goals and memories, printed on your own pages." },
              { t: "We review and print", d: "We confirm your order and price by email, then design and print it." },
            ].map((s, i) => (
              <div key={s.t} className="step reveal" style={{ transitionDelay: `${i * 80}ms` }}>
                <h3>{s.t}</h3>
                <p className="muted">{s.d}</p>
              </div>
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
            <h2>Be among the first to experience Color Me.</h2>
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
