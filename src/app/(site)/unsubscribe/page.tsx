import type { Metadata } from "next";
import UnsubscribeForm from "@/components/UnsubscribeForm";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <section className="page-hero">
      <div className="narrow">
        <p className="eyebrow">Email preferences</p>
        <h1>Unsubscribe</h1>
        <UnsubscribeForm token={token || ""} />
      </div>
    </section>
  );
}
