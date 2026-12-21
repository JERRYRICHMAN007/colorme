import type { Metadata } from "next";
import FeedbackForm from "@/components/FeedbackForm";
import ShareButtons from "@/components/ShareButtons";
import { all } from "@/lib/db";

export const metadata: Metadata = {
  title: "Community Feedback & Reviews",
  description: "What people think about Color Me, and how you can help shape it. Market feedback is kept separate from verified customer reviews.",
};

type Fb = { id: number; created_at: string; display_name: string | null; country: string | null; love: string | null; improve: string | null; add_features: string | null; impression: string | null; kind: string };

function Quote({ f }: { f: Fb }) {
  const text = f.love || f.add_features || f.improve;
  return (
    <figure className="card quote-card" style={{ margin: 0 }}>
      {f.impression && <span className="badge badge-confirmed" style={{ position: "relative" }}>{f.impression}</span>}
      <blockquote style={{ margin: "14px 0 10px", position: "relative" }}><p style={{ margin: 0 }}>{text}</p></blockquote>
      <figcaption className="small muted">
        {f.display_name || "Anonymous"}{f.country ? ` · ${f.country}` : ""} · {new Date(f.created_at + "Z").toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
      </figcaption>
    </figure>
  );
}

export default async function CommunityPage() {
  const approved = await all<Fb>("SELECT * FROM feedback WHERE status='approved' AND public_consent=1 ORDER BY created_at DESC LIMIT 60");
  const market = approved.filter((f) => f.kind === "concept" && (f.love || f.add_features || f.improve));
  const verified = approved.filter((f) => f.kind === "verified");

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Community</p>
          <h1>Tell us what you really think</h1>
          <p className="lead">The good, the bad and the missing. Honest feedback now means a better journal later.</p>
        </div>
      </section>

      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container grid-2" style={{ alignItems: "start" }}>
          <FeedbackForm />
          <div className="stack">
            <div className="card">
              <h3>How this page works</h3>
              <ul className="muted" style={{ paddingLeft: 20, margin: 0 }}>
                <li><strong>Market feedback</strong> comes from people who explored the concept. They haven&apos;t bought anything, because it&apos;s not on sale yet.</li>
                <li><strong>Verified reviews</strong> will only come from real customers, matched to an actual order, once the journal is available.</li>
                <li>Nothing is shown publicly without the writer&apos;s permission, and every submission is reviewed for spam and abuse first.</li>
                <li>We never write, buy or edit reviews.</li>
              </ul>
            </div>
            <div className="card">
              <h3>Share the idea</h3>
              <p className="muted">The more people who weigh in, the better the first edition will be.</p>
              <ShareButtons text="Someone is building a personalised journal you plan, colour and remember, and they want our input:" />
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Market feedback</p>
            <h2>What people say about the concept</h2>
            <p className="muted">From visitors who explored the idea and agreed to share their words.</p>
          </div>
          {market.length ? (
            <div className="grid-3">{market.map((f) => <Quote key={f.id} f={f} />)}</div>
          ) : (
            <div className="empty-state">
              <h3>Be the first voice here.</h3>
              <p style={{ margin: 0 }}>No public feedback yet. We&apos;re just getting started, and we won&apos;t fill this space with made-up quotes.</p>
            </div>
          )}
        </div>
      </section>

      <section className="section section-cream">
        <div className="container">
          <div className="section-head">
            <p className="eyebrow">Verified customer reviews</p>
            <h2>From people who own the journal</h2>
          </div>
          {verified.length ? (
            <div className="grid-3">{verified.map((f) => <Quote key={f.id} f={f} />)}</div>
          ) : (
            <div className="empty-state">
              <p style={{ margin: 0 }}>The journal isn&apos;t available yet, so there are no customer reviews. Verified reviews will appear here after launch.</p>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
