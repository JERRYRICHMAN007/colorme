/**
 * Custom journal orders: shared rules used by the order form (browser) and the API (server).
 * Keep this file free of server-only imports.
 */

export type OrderKind = "individual" | "couple";
export type Person = "him" | "her" | "both" | "me";

export const MAX_PHOTOS: Record<OrderKind, number> = { individual: 12, couple: 6 };
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024; // after in-browser resizing; keeps each upload under hosting limits
export const STANDARD_PAGES = 13; // front cover + 12 monthly pages

/** Optional pages a customer can add on top of the standard 13. */
export const EXTRA_PAGES = [
  { id: "story", individual: "About me page", couple: "Our story page", note: "Your story, goals and memories printed in the journal" },
  { id: "glance", individual: "Year at a glance", couple: "Year at a glance", note: "All 12 calendars on one page" },
  { id: "review", individual: "Year in review", couple: "Our year in review", note: "Reflect on every area of life" },
  { id: "letter", individual: "Letter to my future self", couple: "Letter to our future selves", note: "A lined page for a letter" },
] as const;
export type ExtraPage = (typeof EXTRA_PAGES)[number]["id"];

export type OrderDetails = {
  // names
  name: string; // individual: name on journal
  hisName: string;
  herName: string;
  title: string;
  word: string;
  // dates
  year: number;
  dated: boolean;
  startMonth: number;
  birthday: string;
  anniversary: string;
  // story
  about: string;
  experiences: string;
  goals: string;
  memories: string;
  favourites: string;
  howWeMet: string;
  instructions: string;
  // design
  theme: string;
  style: "lines" | "pencil";
  extras: ExtraPage[];
};

export const EMPTY_DETAILS: OrderDetails = {
  name: "",
  hisName: "",
  herName: "",
  title: "",
  word: "",
  year: 2027,
  dated: true,
  startMonth: 0,
  birthday: "",
  anniversary: "",
  about: "",
  experiences: "",
  goals: "",
  memories: "",
  favourites: "",
  howWeMet: "",
  instructions: "",
  theme: "bloom",
  style: "lines",
  extras: ["story"],
};

/** Max lengths, enforced in the form and again on the server. */
export const LIMITS: Partial<Record<keyof OrderDetails, number>> = {
  name: 40,
  hisName: 40,
  herName: 40,
  title: 40,
  word: 24,
  birthday: 20,
  anniversary: 20,
  about: 700,
  experiences: 500,
  goals: 500,
  memories: 500,
  favourites: 300,
  howWeMet: 500,
  instructions: 1200,
};

const MONTH_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "1995-03-12" → "12 March 1995" (or "12 March" with withYear = false). Other text is returned as is. */
export function prettyDate(v: string | undefined, withYear = true): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
  if (!m) return v || "";
  return `${+m[3]} ${MONTH_LONG[+m[2] - 1]}${withYear ? ` ${m[1]}` : ""}`;
}

export const pageCount = (extras: readonly string[]) => STANDARD_PAGES + extras.length;

export const coupleNames = (d: Pick<OrderDetails, "hisName" | "herName">) => {
  const a = d.hisName.trim();
  const b = d.herName.trim();
  return a && b ? `${a} & ${b}` : a || b || "";
};

/* ---------------- Pricing ---------------- */

export type Pricing = {
  currency: "GHS";
  standardPages: number;
  withPencils: { single: number; multi: number };
  withoutPencils: { single: number; multi: number };
  promo: { active: boolean; label: string; withPencils: number; withoutPencils: number };
  /** Price per page above the standard length, per journal. null = quoted when we review the order. */
  extraPagePrice: number | null;
};

export const DEFAULT_PRICING: Pricing = {
  currency: "GHS",
  standardPages: STANDARD_PAGES,
  withPencils: { single: 50, multi: 45 },
  withoutPencils: { single: 40, multi: 35 },
  promo: { active: true, label: "Launch promo", withPencils: 40, withoutPencils: 30 },
  extraPagePrice: null,
};

export type Quote = {
  unit: number; // printing price per journal (before extra pages)
  standardUnit: number; // what the unit would be without the promo
  promo: boolean;
  extraPages: number;
  extraPerJournal: number | null; // null = to be confirmed
  total: number; // known part of the total
  complete: boolean; // false when extra pages still need a price
  note: string;
};

export function quote(p: Pricing, o: { pencils: boolean; quantity: number; pages: number }): Quote {
  const qty = Math.max(1, Math.floor(o.quantity) || 1);
  const tier = o.pencils ? p.withPencils : p.withoutPencils;
  const standardUnit = qty >= 2 ? tier.multi : tier.single;
  const promoUnit = o.pencils ? p.promo.withPencils : p.promo.withoutPencils;
  const promo = p.promo.active && promoUnit < standardUnit;
  const unit = promo ? promoUnit : standardUnit;
  const extraPages = Math.max(0, o.pages - p.standardPages);
  const extraPerJournal = extraPages === 0 ? 0 : p.extraPagePrice === null ? null : extraPages * p.extraPagePrice;
  const total = (unit + (extraPerJournal ?? 0)) * qty;
  const complete = extraPerJournal !== null;
  const note = complete
    ? ""
    : `Your ${extraPages} extra page${extraPages === 1 ? "" : "s"} will be priced when we review your order. You can still remove them.`;
  return { unit, standardUnit, promo, extraPages, extraPerJournal, total, complete, note };
}

export const ghs = (n: number) => `GH₵${Number.isInteger(n) ? n : n.toFixed(2)}`;

/* ---------------- Status ---------------- */

export const ORDER_STATUSES = ["submitted", "accepted", "in_production", "completed", "rejected", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number] | "uploading";

export const STATUS_LABEL: Record<string, string> = {
  uploading: "Not finished",
  submitted: "Waiting for review",
  accepted: "Accepted",
  in_production: "Being made",
  completed: "Completed",
  rejected: "Not accepted",
  cancelled: "Cancelled",
};

export const statusTag = (s: string) =>
  s === "submitted" ? "pending" : s === "accepted" || s === "in_production" || s === "completed" ? "approved" : s === "uploading" ? "" : "spam";
