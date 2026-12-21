import type { Metadata } from "next";
import Image from "next/image";
import EarlyAccessForm from "@/components/EarlyAccessForm";
import { IconGift, IconStar, IconUsers } from "@/components/Icons";
import { getContent } from "@/lib/content";

export const metadata: Metadata = {
  title: "Join Early Access",
  description: "Be among the first to experience Colour My Story. Get launch news, a founding-member discount and a say in the first edition.",
};

export default function EarlyAccessPage() {
  const site = getContent("site");
  return (
    <section className="page-hero">
      <div className="container grid-2" style={{ alignItems: "start" }}>
        <div>
          <p className="eyebrow">Early access community</p>
          <h1>Be among the first to experience Colour My Story.</h1>
          <p className="lead">{site.launchIncentive}</p>
          <div className="stack" style={{ marginTop: 28 }}>
            {[
              { icon: <IconStar size={20} />, t: "First access", d: "Hear before anyone else when orders open." },
              { icon: <IconGift size={20} />, t: "Founding-member discount", d: "A launch discount for people who joined early." },
              { icon: <IconUsers size={20} />, t: "Shape the first edition", d: "Vote on features, covers and editions." },
            ].map((x) => (
              <div key={x.t} className="row" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
                <div className="icon-circle" style={{ marginBottom: 0, flex: "none" }}>{x.icon}</div>
                <div><strong>{x.t}</strong><p className="muted small" style={{ margin: 0 }}>{x.d}</p></div>
              </div>
            ))}
          </div>
          <div className="card" style={{ padding: 8, marginTop: 32, maxWidth: 380, transform: "rotate(-2deg)" }}>
            <Image src="/images/months/september-thumb.webp" alt="September journal page sample" width={420} height={543} />
          </div>
        </div>
        <div style={{ position: "sticky", top: 100 }}>
          <EarlyAccessForm />
        </div>
      </div>
    </section>
  );
}
