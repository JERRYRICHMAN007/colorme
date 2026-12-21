import type { Metadata } from "next";
import JournalViewer from "@/components/JournalViewer";
import TrackedLink from "@/components/TrackedLink";

export const metadata: Metadata = {
  title: "Explore the Journal",
  description: "Flip through sample pages of the Colour My Story 2027 journal: monthly portrait pages, goal trackers, savings calendars, the year-end review and memories pages.",
};

export default async function ExplorePage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page } = await searchParams;
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Explore the journal</p>
          <h1>Turn the pages of your year</h1>
          <p className="lead">
            Click through real sample pages. Use the arrows, your keyboard or a swipe. Each page is marked{" "}
            <span className="badge badge-confirmed">confirmed</span>, <span className="badge badge-in-development">in development</span> or{" "}
            <span className="badge badge-concept">concept</span> so you know exactly what&apos;s ready.
          </p>
        </div>
      </section>
      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <JournalViewer initial={page} />
        </div>
      </section>
      <section className="section-tight">
        <div className="container">
          <div className="cta-band">
            <h2>What would you change?</h2>
            <p className="lead">Tell us which pages you&apos;d use, which you&apos;d skip, and what&apos;s missing.</p>
            <div className="row" style={{ marginTop: 20 }}>
              <TrackedLink href="/help-us-create" cta="explore_survey" className="btn btn-primary">Take the survey</TrackedLink>
              <TrackedLink href="/early-access" cta="explore_early_access" className="btn btn-ghost">Join early access</TrackedLink>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
