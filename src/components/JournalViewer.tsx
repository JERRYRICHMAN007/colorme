"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Status } from "@/content/defaults";
import { track } from "@/lib/track";
import { IconLeft, IconRight } from "./Icons";
import { AboutMePage, LetterPage, MemoriesPage, ReflectionPage, ReviewCategoryPage, SavingsCalendarPage } from "./JournalPages";
import ReviewCalculator from "./ReviewCalculator";

type PageDef = {
  id: string;
  group: string;
  title: string;
  status: Status;
  note: string;
  image?: { src: string; alt: string; w: number; h: number };
  render?: () => React.ReactNode;
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const THEMES: Record<string, string> = {
  January: "New beginnings: vision, affirmations, your 2027 goals and fresh-start plans.",
};

const thumbFor = (p: PageDef) => (p.image?.src.includes("/months/") ? p.image.src.replace(".webp", "-thumb.webp") : p.image?.src || "");

const PAGES: PageDef[] = [
  { id: "cover", group: "Introduction", title: "Personalised cover", status: "in-development", note: "Example cover concept (Love Journal edition) showing how a couple's photo becomes the cover illustration.", image: { src: "/images/love-journal-cover.webp", alt: "Example cover: a couple drawn as a line-art sketch with roses and hearts, titled Color Me Love Journal 2027", w: 1000, h: 1000 } },
  { id: "about-me", group: "Introduction", title: "About Me", status: "in-development", note: "Your introduction, vision for the year, what you want to accomplish and your personal intentions.", render: () => <AboutMePage /> },
  ...MONTHS.map<PageDef>((m) => ({
    id: m.toLowerCase(),
    group: "Monthly pages",
    title: m,
    status: "confirmed",
    note: THEMES[m] || `Portrait sketch to colour, monthly goals across every life area, weekly plans, gratitude corner and the ${m} calendar.`,
    image: { src: `/images/months/${m.toLowerCase()}.webp`, alt: `${m} 2027 journal page with a colourable portrait sketch, goal checklist, weekly plans, gratitude corner and calendar`, w: 1000, h: 1294 },
  })),
  { id: "savings", group: "Monthly pages", title: "Savings calendar", status: "confirmed", note: "One per month. Tick each day you save, at an amount you choose.", render: () => <SavingsCalendarPage /> },
  { id: "simple-layout", group: "Monthly pages", title: "Alternative layout", status: "concept", note: "A simpler monthly layout we're testing: goals by life area, 'This month I will' and gratitude beside the portrait.", image: { src: "/images/twelve-months.webp", alt: "Twelve simplified monthly pages each with a portrait, My Goals list (financial, academic, career, business, relationship, spirituality), This Month I Will checklist and Gratitude Corner", w: 1080, h: 720 } },
  { id: "review", group: "Year-end review", title: "Life-area review", status: "confirmed", note: "Six of these: spirituality, finances, career, business, relationships and academic & personal development.", render: () => <ReviewCategoryPage /> },
  { id: "tracker", group: "Year-end review", title: "Achievement tracker", status: "confirmed", note: "Your % is calculated from your own target. Try it.", render: () => <div style={{ padding: 16 }}><ReviewCalculator /></div> },
  { id: "reflection", group: "Year-end review", title: "My 2027 reflection", status: "confirmed", note: "Biggest achievement, disappointment, lessons, and what you carry into 2028.", render: () => <ReflectionPage /> },
  { id: "letter", group: "Year-end review", title: "Letter to my 2027 self", status: "confirmed", note: "A note to the person you were, from the person you've become.", render: () => <LetterPage /> },
  { id: "memories", group: "Year-end review", title: "Favourite memories", status: "confirmed", note: "Space for photos, drawings and notes of the moments you never want to forget.", render: () => <MemoriesPage /> },
];

export default function JournalViewer({ initial }: { initial?: string }) {
  const start = Math.max(0, PAGES.findIndex((p) => p.id === initial));
  const [i, setI] = useState(start);
  const [zoom, setZoom] = useState(false);
  const flips = useRef(0);
  const page = PAGES[i];

  const go = useCallback((n: number) => {
    const next = Math.min(PAGES.length - 1, Math.max(0, n));
    setI(next);
  }, []);

  // Side effects of a page change (analytics + shareable URL) run after render, never inside a state updater.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    flips.current++;
    track("journal_page_flip", { page: PAGES[i].id, n: flips.current });
    const url = new URL(window.location.href);
    url.searchParams.set("page", PAGES[i].id);
    window.history.replaceState(window.history.state, "", url);
  }, [i]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
      if (e.key === "Escape") setZoom(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, go]);

  // Keep the selected page visible in the page list (horizontal strip on phones, column on desktop).
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const list = listRef.current;
    const btn = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !btn) return;
    if (list.scrollWidth > list.clientWidth + 4) list.scrollTo({ left: btn.offsetLeft - 12, behavior: "smooth" });
    else if (btn.offsetTop < list.scrollTop || btn.offsetTop > list.scrollTop + list.clientHeight - 60) list.scrollTo({ top: btn.offsetTop - 60, behavior: "smooth" });
  }, [i]);

  // swipe support
  const touch = useRef<number | null>(null);

  const groups = useMemo(() => Array.from(new Set(PAGES.map((p) => p.group))), []);

  return (
    <div className="viewer">
      <div ref={listRef} className="viewer-list" role="tablist" aria-label="Journal pages">
        {groups.map((g) => (
          <div key={g} style={{ display: "contents" }}>
            <div className="group">{g}</div>
            {PAGES.map((p, idx) =>
              p.group === g ? (
                <button key={p.id} role="tab" aria-selected={idx === i} aria-current={idx === i} onClick={() => go(idx)}>
                  <span className={`vl-thumb vl-c${idx % 5}`} aria-hidden="true">
                    {p.image ? <Image src={thumbFor(p)} alt="" width={40} height={52} sizes="40px" /> : <span>{p.title.charAt(0)}</span>}
                  </span>
                  <span className="vl-title">{p.title}</span>
                  {p.status !== "confirmed" && <span className={`vl-dot vl-${p.status}`} title={p.status.replace("-", " ")} />}
                </button>
              ) : null,
            )}
          </div>
        ))}
      </div>

      <div>
        <div
          className="viewer-stage"
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 50) go(dx < 0 ? i + 1 : i - 1);
            touch.current = null;
          }}
        >
          <span className="viewer-count">{i + 1} / {PAGES.length}</span>
          <button className="viewer-arrow prev" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Previous page"><IconLeft /></button>
          <div key={page.id} className={`viewer-paper${page.image ? "" : " auto"}`} style={page.image ? { aspectRatio: `${page.image.w}/${page.image.h}` } : undefined}>
            {page.image ? (
              <Image src={page.image.src} alt={page.image.alt} width={page.image.w} height={page.image.h} sizes="(max-width: 900px) 92vw, 620px" onClick={() => setZoom(true)} priority={i === start} />
            ) : (
              page.render?.()
            )}
          </div>
          <button className="viewer-arrow next" onClick={() => go(i + 1)} disabled={i === PAGES.length - 1} aria-label="Next page"><IconRight /></button>
          <div className="viewer-progress" aria-hidden="true"><span style={{ width: `${((i + 1) / PAGES.length) * 100}%` }} /></div>
        </div>
        <div className="viewer-meta" aria-live="polite">
          <div style={{ flex: 1, minWidth: 240 }}>
            <div className="row" style={{ gap: 10 }}>
              <h3 style={{ margin: 0 }}>{page.title}</h3>
              <span className={`badge badge-${page.status}`}>{page.status.replace("-", " ")}</span>
            </div>
            <p className="muted small" style={{ margin: "6px 0 0" }}>{page.note}</p>
          </div>
          {page.image && <button className="btn btn-soft btn-sm" onClick={() => setZoom(true)}>Zoom in</button>}
        </div>
      </div>

      {zoom && page.image && (
        <div className="lightbox" role="dialog" aria-label={`${page.title} enlarged`} onClick={() => setZoom(false)}>
          <Image src={page.image.src} alt={page.image.alt} width={page.image.w} height={page.image.h} sizes="95vw" />
        </div>
      )}
    </div>
  );
}
