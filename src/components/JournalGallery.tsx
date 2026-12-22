"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";

type Item = { src: string; title: string; note: string; wide?: boolean };

/** Photos of real, printed Color Me journals and their pages. */
export const GALLERY: Item[] = [
  { src: "/images/gallery/printed-covers.jpg", title: "Printed journals", note: "Individual and Love Journal covers, each made for one person or couple", wide: true },
  { src: "/images/gallery/purple-cover.jpg", title: "A personal journal cover", note: "Her portrait, her colours" },
  { src: "/images/gallery/april-page.jpg", title: "April · Financial breakthrough", note: "Money vision, affirmations and weekly money plan" },
  { src: "/images/gallery/may-page.jpg", title: "May · Business", note: "A new portrait every month" },
  { src: "/images/gallery/october-page.jpg", title: "October · New opportunities", note: "Goals, vision and a calendar for the month" },
  { src: "/images/gallery/chair-art.jpg", title: "Full-page colouring art", note: "A portrait to colour, across a whole page" },
  { src: "/images/gallery/love-title.jpg", title: "The Love Journal", note: "Their portrait on the opening page" },
  { src: "/images/gallery/love-story.jpg", title: "Our Love Story", note: "How they met, first impressions, favourite memories" },
  { src: "/images/gallery/bucket-list.jpg", title: "Our Couple Bucket List", note: "Dreams to tick off together" },
  { src: "/images/gallery/future-together.jpg", title: "Our Future Together", note: "Where they see themselves in 1, 5 and 10 years" },
];

export default function JournalGallery({ limit, compact = false }: { limit?: number; compact?: boolean }) {
  const items = limit ? GALLERY.slice(0, limit) : GALLERY;
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i === null ? i : (i + 1) % items.length));
      if (e.key === "ArrowLeft") setOpen((i) => (i === null ? i : (i - 1 + items.length) % items.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items.length]);

  return (
    <>
      <ul className={`jg${compact ? " jg-compact" : ""}`}>
        {items.map((it, i) => (
          <li key={it.src} className={`jg-item${it.wide && !compact ? " wide" : ""}`}>
            <button type="button" onClick={() => setOpen(i)} aria-label={`View larger: ${it.title}`}>
              <img src={it.src} alt={`${it.title}. ${it.note}`} loading="lazy" />
              <span className="jg-cap">
                <b>{it.title}</b>
                {!compact && <span>{it.note}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <div className="jg-light" role="dialog" aria-modal="true" aria-label={items[open].title} onClick={() => setOpen(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={items[open].src} alt={`${items[open].title}. ${items[open].note}`} />
            <figcaption><b>{items[open].title}</b> {items[open].note}</figcaption>
          </figure>
          <button type="button" className="jg-nav prev" aria-label="Previous" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + items.length) % items.length); }}>‹</button>
          <button type="button" className="jg-nav next" aria-label="Next" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % items.length); }}>›</button>
          <button type="button" className="jg-close" aria-label="Close" onClick={() => setOpen(null)}>×</button>
        </div>
      )}
    </>
  );
}
