/* eslint-disable @next/next/no-img-element */
import type { CSSProperties, ReactNode } from "react";
import { LIFE_AREAS, MONTH_NAMES, MONTH_THEMES, type JournalTheme, type Ornament } from "@/content/themes";
import type { SketchMode } from "@/lib/sketch";
import Logo from "../Logo";

export type JournalKind = "me" | "couple" | "family" | "kids";

export type Design = {
  theme: string;
  kind: JournalKind;
  title: string;
  ownerName: string;
  partnerName: string;
  word: string;
  dedication: string;
  year: number;
  dated: boolean;
  startMonth: number;
  style: SketchMode;
  detail: number;
  strength: number;
  useSamples: boolean;
  sameForAll: boolean;
};

export type Photos = { cover: string | null; months: (string | null)[] };

export const DEFAULT_DESIGN: Design = {
  theme: "bloom",
  kind: "me",
  title: "",
  ownerName: "",
  partnerName: "",
  word: "",
  dedication: "",
  year: 2027,
  dated: true,
  startMonth: 0,
  style: "lines",
  detail: 4,
  strength: 3,
  useSamples: true,
  sameForAll: false,
};

export const defaultTitle = (k: JournalKind) =>
  k === "couple" ? "Our Love Story" : k === "family" ? "Our Family Story" : k === "kids" ? "My Colourful Year" : "My Story";

export const displayNames = (d: Design) => {
  const a = d.ownerName.trim();
  const b = d.partnerName.trim();
  if (d.kind === "couple") return a && b ? `${a} & ${b}` : a || b || "Your names";
  return a || (d.kind === "family" ? "Your family name" : "Your name");
};

type Ctx = { d: Design; t: JournalTheme; coloured: boolean; photos: Photos; print?: boolean };

/** Customer-written text for the story page of an order. */
export type StoryText = { heading: string; blocks: { title: string; text: string }[] };
export type BuildOptions = { extras?: readonly string[]; story?: StoryText; print?: boolean };

/* ---------- small building blocks ---------- */

function Orn({ kind, i = 0, c, style, className }: { kind: Ornament; i?: number; c: Ctx; style?: CSSProperties; className?: string }) {
  const palette = [c.t.primary, c.t.accent, c.t.secondary];
  const fill = c.coloured ? palette[i % 3] : c.t.paper;
  const stroke = c.t.ink;
  const common = { fill, stroke, strokeWidth: 1.6, strokeLinejoin: "round" as const };
  let body: ReactNode;
  switch (kind) {
    case "hibiscus":
      body = (
        <>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cx="20" cy="10" rx="7.5" ry="9" transform={`rotate(${a} 20 20)`} {...common} />
          ))}
          <circle cx="20" cy="20" r="4" {...common} fill={c.coloured ? c.t.accent : c.t.paper} />
        </>
      );
      break;
    case "hearts":
      body = <path d="M20 34 C 6 24, 2 16, 8 10 C 13 5, 19 8, 20 13 C 21 8, 27 5, 32 10 C 38 16, 34 24, 20 34 Z" {...common} />;
      break;
    case "stars":
      body = <polygon points="20,3 24.9,14.6 37.5,15.2 27.6,23 31,35.3 20,28.4 9,35.3 12.4,23 2.5,15.2 15.1,14.6" {...common} />;
      break;
    case "sun":
      body = (
        <>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <path key={a} d="M20 2 L23 9 L17 9 Z" transform={`rotate(${a} 20 20)`} {...common} />
          ))}
          <circle cx="20" cy="20" r="9" {...common} />
        </>
      );
      break;
    case "leaves":
      body = (
        <>
          <path d="M6 34 C 6 16, 18 6, 34 6 C 34 22, 24 34, 6 34 Z" {...common} />
          <path d="M8 32 L30 10" stroke={stroke} strokeWidth={1.2} fill="none" />
        </>
      );
      break;
    case "waves":
      body = (
        <>
          <circle cx="20" cy="20" r="16" {...common} />
          <path d="M6 20 q 3.5 -5 7 0 t 7 0 t 7 0 t 7 0" stroke={stroke} strokeWidth={1.6} fill="none" />
          <path d="M8 26 q 3 -4 6 0 t 6 0 t 6 0 t 6 0" stroke={stroke} strokeWidth={1.4} fill="none" />
        </>
      );
      break;
    default:
      body = <path d="M20 2 C 22 14, 26 18, 38 20 C 26 22, 22 26, 20 38 C 18 26, 14 22, 2 20 C 14 18, 18 14, 20 2 Z" {...common} />;
  }
  return (
    <svg viewBox="0 0 40 40" className={`bj-orn ${className || ""}`} style={style} aria-hidden="true">
      {body}
    </svg>
  );
}

function themeVars(t: JournalTheme): CSSProperties {
  const font = t.titleFont === "script" ? "var(--font-script)" : t.titleFont === "body" ? "var(--font-body)" : "var(--font-display)";
  return {
    "--bj-paper": t.paper,
    "--bj-ink": t.ink,
    "--bj-p": t.primary,
    "--bj-s": t.secondary,
    "--bj-a": t.accent,
    "--bj-soft": t.soft,
    "--bj-wash": t.wash,
    "--bj-title": font,
  } as CSSProperties;
}

function Page({ c, children, className = "", label }: { c: Ctx; children: ReactNode; className?: string; label: string }) {
  const { t } = c;
  return (
    <div className={`bj-page bj-f-${t.frame}${c.coloured ? " is-coloured" : ""}${t.rainbowTitle ? " rainbow-title" : ""} ${className}`} style={themeVars(t)} role="img" aria-label={label}>
      <div className="bj-frame">{children}</div>
      <Orn kind={t.ornament} c={c} i={0} className="bj-corner tl" />
      <Orn kind={t.ornament} c={c} i={1} className="bj-corner tr" />
      <Orn kind={t.ornament} c={c} i={2} className="bj-corner bl" />
      <Orn kind={t.ornament} c={c} i={0} className="bj-corner br" />
      {!c.print && <span className="bj-mark">Color Me · preview</span>}
    </div>
  );
}

function Portrait({ src, c, shape = "arch", alt }: { src: string | null; c: Ctx; shape?: "arch" | "circle" | "heart"; alt: string }) {
  return (
    <div className={`bj-portrait bj-${shape}${c.coloured && src ? " tint" : ""}`}>
      {src ? <img src={src} alt={alt} /> : <span className="bj-ph">Your photo<br />as a sketch</span>}
    </div>
  );
}

const Lines = ({ n }: { n: number }) => <div className="bj-lines" style={{ "--n": n } as CSSProperties} />;

function Box({ title, children, className = "" }: { title: string; children?: ReactNode; className?: string }) {
  return (
    <div className={`bj-box ${className}`}>
      <b className="bj-box-t">{title}</b>
      {children}
    </div>
  );
}

function MiniCal({ year, month, dated, small = false }: { year: number; month: number; dated: boolean; small?: boolean }) {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = dated ? [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)] : Array(35).fill(null);
  while (cells.length % 7) cells.push(null);
  return (
    <div className={`bj-cal${small ? " small" : ""}`}>
      {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
        <span key={i} className="h">{d}</span>
      ))}
      {cells.map((n, i) => (
        <span key={i} className={n ? "d" : "e"}>{n ?? ""}</span>
      ))}
    </div>
  );
}

/* ---------- pages ---------- */

export type PageSpec = { id: string; label: string; node: ReactNode };

export function monthSequence(d: Design) {
  return Array.from({ length: 12 }, (_, k) => {
    const m = (d.startMonth + k) % 12;
    const y = d.year + Math.floor((d.startMonth + k) / 12);
    return { k, m, y };
  });
}

export function portraitFor(d: Design, photos: Photos, k: number, m: number): string | null {
  if (photos.months[k]) return photos.months[k];
  if (d.sameForAll && photos.cover) return photos.cover;
  if (d.useSamples) return `/images/samples/${MONTH_NAMES[m].toLowerCase()}.webp`;
  return null;
}

export function coverFor(d: Design, photos: Photos): string | null {
  if (photos.cover) return photos.cover;
  if (!d.useSamples) return null;
  return d.kind === "couple" ? "/images/love-journal-cover.webp" : "/images/samples/january.webp";
}

export function buildPages(d: Design, t: JournalTheme, photos: Photos, coloured: boolean, opts: BuildOptions = {}): PageSpec[] {
  const c: Ctx = { d, t, coloured, photos, print: opts.print };
  const has = (id: string) => !opts.extras || opts.extras.includes(id);
  const title = d.title.trim() || defaultTitle(d.kind);
  const names = displayNames(d);
  const seq = monthSequence(d);
  const yearLabel = d.dated ? (seq[11].y !== d.year ? `${d.year}–${seq[11].y}` : String(d.year)) : "My Year";
  const pages: PageSpec[] = [];

  pages.push({
    id: "cover",
    label: "Front cover",
    node: (
      <Page c={c} className="bj-cover-page" label={`Front cover: ${title}, ${names}`}>
        <div className="bj-cover">
          <div className="bj-year">{yearLabel}</div>
          <h3 className="bj-title">{title}</h3>
          <Portrait src={coverFor(d, photos)} c={c} shape={d.kind === "couple" ? "heart" : "circle"} alt="Cover portrait sketch" />
          <div className="bj-names">{names}</div>
          {d.word.trim() && (
            <div className="bj-word">
              word of the year · <b>{d.word.trim()}</b>
            </div>
          )}
          <div className="bj-orn-row">
            {[0, 1, 2, 1, 0].map((i, n) => (
              <Orn key={n} kind={t.ornament} c={c} i={i} />
            ))}
          </div>
          <div className="bj-brand">a Color Me journal</div>
        </div>
      </Page>
    ),
  });

  if (!opts.extras) pages.push({
    id: "belongs",
    label: "This journal belongs to",
    node: (
      <Page c={c} label="This journal belongs to page">
        <div className="bj-stack">
          <h3 className="bj-h">This journal belongs to</h3>
          <div className="bj-bigname">{names}</div>
          <Box title={d.kind === "couple" ? "Our dedication" : "A note to myself"}>
            {d.dedication.trim() ? <p className="bj-ded">{d.dedication.trim()}</p> : <Lines n={4} />}
          </Box>
          <div className="bj-two">
            <Box title={`My word for ${d.dated ? d.year : "this year"}`}>
              {d.word.trim() ? <p className="bj-wordbig">{d.word.trim()}</p> : <Lines n={1} />}
            </Box>
            <Box title="Started on">
              <Lines n={1} />
            </Box>
          </div>
          <Box title="How to use this journal" className="bj-grow">
            <ul className="bj-how">
              <li><b>Plan</b> your goals at the start of every month.</li>
              <li><b>Colour</b> your portrait while you reflect.</li>
              <li><b>Track</b> savings, habits and gratitude each week.</li>
              <li><b>Review</b> your whole year at the end.</li>
            </ul>
          </Box>
        </div>
      </Page>
    ),
  });

  if (opts.extras?.includes("story")) {
    const st = opts.story;
    const blocks = st?.blocks.length ? st.blocks : [{ title: d.kind === "couple" ? "Our story" : "About me", text: "" }, { title: "My goals", text: "" }, { title: "Memories to keep", text: "" }];
    pages.push({
      id: "story",
      label: d.kind === "couple" ? "Our story" : "About me",
      node: (
        <Page c={c} label={d.kind === "couple" ? "Our story page" : "About me page"}>
          <div className="bj-stack">
            <h3 className="bj-h">{st?.heading || (d.kind === "couple" ? "Our story" : "About me")}</h3>
            <div className="bj-bigname">{names}</div>
            {blocks.map((b, i) => (
              <Box key={i} title={b.title} className={i === blocks.length - 1 ? "bj-grow" : ""}>
                {b.text ? <p className="bj-story">{b.text}</p> : <Lines n={4} />}
              </Box>
            ))}
          </div>
        </Page>
      ),
    });
  }

  if (has("glance")) pages.push({
    id: "glance",
    label: "Year at a glance",
    node: (
      <Page c={c} label="Year at a glance page">
        <div className="bj-stack">
          <h3 className="bj-h">{d.dated ? `${yearLabel} at a glance` : "My year at a glance"}</h3>
          <div className="bj-glance">
            {seq.map(({ k, m, y }) => (
              <div key={k} className="bj-glance-m">
                <b>{d.dated ? MONTH_NAMES[m] : `Month ${String(k + 1).padStart(2, "0")}`}</b>
                <MiniCal year={y} month={m} dated={d.dated} small />
              </div>
            ))}
          </div>
        </div>
      </Page>
    ),
  });

  for (const { k, m, y } of seq) {
    const mt = MONTH_THEMES[m];
    const name = d.dated ? MONTH_NAMES[m] : `Month ${String(k + 1).padStart(2, "0")}`;
    pages.push({
      id: `m${k}`,
      label: name,
      node: (
        <Page c={c} label={`${name} monthly page`}>
          <div className="bj-month">
            <div className="bj-mhead">
              {d.dated && <span className="bj-yr">{y}</span>}
              <h3 className="bj-mname">{name.toUpperCase()}</h3>
              <span className="bj-mtheme">{mt.title}</span>
            </div>
            <div className="bj-mtop">
              <Portrait src={portraitFor(d, photos, k, m)} c={c} alt={`${name} portrait sketch`} />
              <div className="bj-col">
                <Box title="My Vision">
                  <span className="bj-hint">This month I am…</span>
                  <Lines n={3} />
                </Box>
                <Box title="Affirmations">
                  <ul className="bj-aff">
                    {mt.affirmations.map((a, i) => (
                      <li key={i}>
                        <Orn kind={t.ornament === "waves" ? "sparkle" : t.ornament} c={c} i={i + 1} />
                        {a}
                      </li>
                    ))}
                  </ul>
                </Box>
              </div>
            </div>
            <div className="bj-two">
              <Box title="My Goals">
                <ul className="bj-checks">
                  {Array.from({ length: 5 }, (_, i) => (
                    <li key={i}><span className="cb" /><span className="ln" /></li>
                  ))}
                </ul>
              </Box>
              <Box title="Weekly Plan">
                <ul className="bj-weeks">
                  {[1, 2, 3, 4].map((w) => (
                    <li key={w}><span>Week {w}</span><span className="ln" /></li>
                  ))}
                </ul>
              </Box>
            </div>
            <div className="bj-two bj-grow">
              <Box title="Gratitude Corner">
                <Lines n={3} />
              </Box>
              <Box title={d.dated ? `${MONTH_NAMES[m]} ${y}` : "Calendar"}>
                <MiniCal year={y} month={m} dated={d.dated} />
              </Box>
            </div>
          </div>
        </Page>
      ),
    });
  }

  if (has("review")) pages.push({
    id: "review",
    label: "Year in review",
    node: (
      <Page c={c} label="Year-end review page">
        <div className="bj-stack">
          <h3 className="bj-h">My {d.dated ? yearLabel : "year"} in review</h3>
          <p className="bj-sub">How far did I come in each area of my life?</p>
          <div className="bj-review">
            {LIFE_AREAS.map((a, i) => (
              <div key={a} className="bj-box">
                <b className="bj-box-t">{a}</b>
                <div className="bj-track"><span style={{ width: c.coloured ? `${[80, 65, 70, 55, 90, 75][i]}%` : 0 }} /></div>
                <div className="bj-scale"><span>0%</span><span>my completion ____%</span><span>100%</span></div>
                <span className="bj-hint">What went well</span>
                <Lines n={2} />
              </div>
            ))}
          </div>
        </div>
      </Page>
    ),
  });

  if (has("letter")) pages.push({
    id: "letter",
    label: "Letter to my future self",
    node: (
      <Page c={c} label="Letter to my future self page">
        <div className="bj-stack">
          <h3 className="bj-h">A letter to my future self</h3>
          <Box title="" className="bj-grow bj-letter">
            <span className="bj-dear">Dear {d.kind === "couple" ? "us" : "me"},</span>
            <Lines n={13} />
            <span className="bj-love">With love, {d.kind === "couple" ? names : d.ownerName.trim() || "me"}</span>
          </Box>
        </div>
      </Page>
    ),
  });

  pages.push({
    id: "back",
    label: "Back cover",
    node: (
      <Page c={c} className="bj-back-page" label="Back cover">
        <div className="bj-back">
          <div className="bj-orn-row">
            {[0, 1, 2].map((i) => (
              <Orn key={i} kind={t.ornament} c={c} i={i} />
            ))}
          </div>
          <Logo className="bj-logo" />
          <p>
            Made for <b>{names}</b>
          </p>
          <p className="bj-small">
            {t.name} design · {d.dated ? `${yearLabel} edition` : "undated edition"}
          </p>
          {!c.print && <p className="bj-small">This is a preview. Portraits are refined by hand for clean, colour-ready lines before printing.</p>}
        </div>
      </Page>
    ),
  });

  return pages;
}
