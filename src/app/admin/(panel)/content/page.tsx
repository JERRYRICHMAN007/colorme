import ContentEditor from "./ContentEditor";
import { getAllContent } from "@/lib/content";
import { CONTENT_KEYS } from "@/content/defaults";

const SECTIONS: Record<string, { name: string; help: string }> = {
  site: { name: "Contact & brand", help: "Your contact details, social links and the early-access offer." },
  features: { name: "Features", help: "Journal features on the home page, marked confirmed, in development or an idea." },
  editions: { name: "Editions", help: "Journal editions and what each includes. Printing prices are under Printing prices." },
  survey: { name: "Survey", help: "Questions in the Help Us Create survey." },
  faq: { name: "FAQ", help: "Questions and answers on the home and contact pages." },
  experiments: { name: "Tests", help: "Try two versions of a page to see which works better. Run one at a time." },
};

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  const { key } = await searchParams;
  const content = await getAllContent();
  const active = (CONTENT_KEYS as string[]).includes(key || "") ? (key as keyof typeof content) : "site";
  return (
    <>
      <h1>Edit content</h1>
      <p className="muted">Change the website&apos;s text. Saved changes go live straight away.</p>
      <nav className="tabs ce-tabs" aria-label="Content sections">
        {CONTENT_KEYS.map((k) => (
          <a key={k} href={`?key=${k}`} className="pill" aria-current={k === active ? "page" : undefined}>{SECTIONS[k]?.name ?? k}</a>
        ))}
      </nav>
      <div className="panel">
        <h2>{SECTIONS[active]?.name ?? active}</h2>
        <p className="small muted">{SECTIONS[active]?.help}</p>
        <ContentEditor key={active} section={active} initial={JSON.stringify(content[active])} />
      </div>
    </>
  );
}
