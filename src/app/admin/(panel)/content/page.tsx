import ContentEditor from "./ContentEditor";
import { getAllContent } from "@/lib/content";
import { CONTENT_KEYS } from "@/content/defaults";

const HELP: Record<string, string> = {
  site: "Brand name, contact email, WhatsApp, location, social links, early-access incentive.",
  features: "Feature list with status: confirmed, in-development or concept. Shown on the home page.",
  editions: "Editions, what's included, the price points being tested (GHS and USD), and confirmedPrice once you decide (null = still testing).",
  survey: "Survey questions. Types: single, multi, scale, text, price-test, price-range. Keep ids stable so past answers stay comparable.",
  faq: "Questions and answers shown on the home and contact pages.",
  experiments: "A/B tests. Run only one at a time (active: true) so you change one variable at once.",
};

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key } = await searchParams;
  const content = await getAllContent();
  const active = (CONTENT_KEYS as string[]).includes(key || "") ? (key as keyof typeof content) : "editions";
  return (
    <>
      <h1>Edit content</h1>
      <p className="muted">Change prices, editions, features, survey questions, FAQ and contact details without rebuilding the site. Changes go live as soon as you save.</p>
      <div className="row" style={{ margin: "16px 0" }}>
        {CONTENT_KEYS.map((k) => (
          <a key={k} href={`?key=${k}`} className="pill" aria-current={k === active ? "page" : undefined}>{k}</a>
        ))}
      </div>
      <div className="panel">
        <h2 style={{ textTransform: "capitalize" }}>{active}</h2>
        <p className="small muted">{HELP[active]}</p>
        <ContentEditor key={active} section={active} initial={JSON.stringify(content[active], null, 2)} />
      </div>
    </>
  );
}
