"use client";

import Image from "next/image";
import { useVariant } from "./SiteRuntime";

/**
 * A/B test "hero_visual": only the front image changes.
 *  A = monthly planning page, B = personalised portrait cover.
 */
export default function HeroMockup() {
  const v = useVariant("hero_visual");
  return (
    <div className="mockup" aria-label="Sample pages from the Colour My Story journal" role="img">
      <div className="page p1 floaty-slow">
        <Image src="/images/months/march.webp" alt="" fill sizes="(max-width: 900px) 60vw, 30vw" priority />
      </div>
      {v === null ? null : v === "B" ? (
        <div className="page p2 square floaty">
          <Image src="/images/love-journal-cover.webp" alt="" fill sizes="(max-width: 900px) 60vw, 30vw" priority />
        </div>
      ) : (
        <div className="page p2 floaty">
          <Image src="/images/months/january.webp" alt="" fill sizes="(max-width: 900px) 60vw, 30vw" priority />
        </div>
      )}
      <div className="tag t1"><span className="dot" /> Your photo, as a colouring sketch</div>
      <div className="tag t2"><span className="dot" style={{ background: "var(--blush-deep)" }} /> Room to write your goals</div>
    </div>
  );
}
