"use client";

import { useVariant } from "./SiteRuntime";

/** A/B test "hero_headline" (inactive by default). Control text is server-rendered. */
export default function HeroHeadline() {
  const v = useVariant("hero_headline");
  if (v === "B") {
    return (
      <h1>
        Plan It. Live It.
        <span className="script">colour it &amp; remember it</span>
      </h1>
    );
  }
  return (
    <h1>
      Your Life Deserves More Than
      <span className="script">ordinary pages</span>
    </h1>
  );
}
