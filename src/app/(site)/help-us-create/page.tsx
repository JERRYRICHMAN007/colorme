import type { Metadata } from "next";
import SurveyForm from "@/components/SurveyForm";
import { getContent } from "@/lib/content";

export const metadata: Metadata = {
  title: "Help Us Create Color Me",
  description: "Your opinion could shape the journal of the future. Take a 3-minute survey about the personalised journal you'd love to use.",
};

export default async function HelpUsCreatePage() {
  const questions = await getContent("survey");
  const editions = await getContent("editions");
  return (
    <>
      <section className="page-hero center">
        <div className="narrow">
          <p className="eyebrow">Help us create it</p>
          <h1>Your opinion could shape the journal of the future.</h1>
          <p className="lead">
            We&apos;re building this with you. Tell us what you&apos;d love in a journal that helps you plan, grow, reflect and remember.
          </p>
        </div>
      </section>
      <section className="section-tight" style={{ paddingTop: 0 }}>
        <div className="container">
          <SurveyForm questions={questions} editions={editions} />
        </div>
      </section>
    </>
  );
}
