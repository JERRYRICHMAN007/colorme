"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { track } from "@/lib/track";

/** Drag (or use the arrow keys) to compare an uncoloured page with a coloured-in one. */
export default function BeforeAfter({
  before = "/images/months/june.webp",
  after = "/images/june-coloured.webp",
  w = 1000,
  h = 1294,
  alt = "June journal page",
}: { before?: string; after?: string; w?: number; h?: number; alt?: string }) {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const used = useRef(false);

  const setFrom = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
    if (!used.current) {
      used.current = true;
      track("before_after_used");
    }
  };

  return (
    <figure className="ba">
      <div
        ref={box}
        className="ba-box"
        style={{ aspectRatio: `${w}/${h}` }}
        onPointerDown={(e) => {
          dragging.current = true;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          setFrom(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && setFrom(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <Image src={before} alt={`${alt} before colouring: black-and-white line art`} width={w} height={h} sizes="(max-width: 760px) 92vw, 520px" className="ba-img" draggable={false} />
        <div className="ba-after" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
          <Image src={after} alt={`${alt} after colouring`} width={w} height={h} sizes="(max-width: 760px) 92vw, 520px" className="ba-img" draggable={false} />
        </div>
        <span className="ba-label before" style={{ opacity: pos > 12 ? 1 : 0 }}>Before</span>
        <span className="ba-label after" style={{ opacity: pos < 88 ? 1 : 0 }}>After</span>
        <div className="ba-handle" style={{ left: `${pos}%` }} aria-hidden="true">
          <span className="ba-knob">
            <svg viewBox="0 0 24 24" width="22" height="22"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </span>
        </div>
        <input
          type="range"
          className="ba-range"
          min={0}
          max={100}
          value={Math.round(pos)}
          onChange={(e) => setPos(+e.target.value)}
          aria-label="Compare before and after colouring"
        />
      </div>
    </figure>
  );
}
