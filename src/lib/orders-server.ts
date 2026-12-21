import "server-only";
import { all, get, run } from "./db";
import { EMPTY_DETAILS, EXTRA_PAGES, LIMITS, ghs, pageCount, quote, type OrderDetails, type OrderKind, type Pricing } from "./orders";
import { THEMES } from "@/content/themes";
import { str } from "./security";
import { siteUrl, type OrderEmailData } from "./email";

export type OrderRow = {
  id: number;
  created_at: string;
  updated_at: string;
  ref: string;
  access_token: string;
  kind: OrderKind;
  status: string;
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  delivery: string | null;
  address?: string | null;
  gps?: string | null;
  customer_id?: number | null;
  theme: string;
  details: string;
  pencils: number;
  quantity: number;
  pages: number;
  unit_price: number | null;
  total_price: number | null;
  price_note: string | null;
  promo: number;
  photo_count: number;
  marketing_consent: number;
  admin_note: string | null;
  email_status: string | null;
};

export type PhotoRow = {
  id: number;
  order_id: number;
  position: number;
  person: string | null;
  url: string;
  pathname: string;
  content_type: string | null;
  size: number | null;
  art_url: string | null;
  art_status: string | null;
  art_error: string | null;
  art_updated_at: string | null;
};

/** Allow-list and trim everything the customer sent. */
export function cleanDetails(raw: unknown, kind: OrderKind): OrderDetails {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d: OrderDetails = { ...EMPTY_DETAILS, extras: [] };
  for (const k of Object.keys(LIMITS) as (keyof OrderDetails)[]) {
    (d as Record<string, unknown>)[k] = str(r[k], LIMITS[k]) ?? "";
  }
  const year = Number(r.year);
  d.year = [2026, 2027, 2028].includes(year) ? year : 2027;
  d.dated = r.dated !== false;
  const sm = Number(r.startMonth);
  d.startMonth = Number.isInteger(sm) && sm >= 0 && sm < 12 ? sm : 0;
  d.theme = THEMES.some((t) => t.id === r.theme) ? String(r.theme) : kind === "couple" ? "love" : "bloom";
  d.style = r.style === "pencil" ? "pencil" : "lines";
  const ids = EXTRA_PAGES.map((e) => e.id) as string[];
  d.extras = Array.isArray(r.extras) ? (r.extras.filter((x) => ids.includes(String(x))) as OrderDetails["extras"]) : [];
  d.extras = [...new Set(d.extras)];
  return d;
}

export function priceOf(p: Pricing, o: { pencils: boolean; quantity: number; extras: string[] }) {
  const q = quote(p, { pencils: o.pencils, quantity: o.quantity, pages: pageCount(o.extras) });
  const line = `${ghs(q.total)}${q.complete ? "" : " + extra pages (priced on review)"}${q.promo ? ` (${p.promo.label})` : ""}`;
  return { q, line };
}

export const getOrder = (ref: string) => get<OrderRow>("SELECT * FROM orders WHERE ref = ?", ref);
export const getPhotos = (orderId: number) => all<PhotoRow>("SELECT * FROM order_photos WHERE order_id = ? ORDER BY position", orderId);

export const statusUrl = (o: Pick<OrderRow, "ref" | "access_token">) => `${siteUrl()}/order/${o.ref}?t=${o.access_token}`;

export function priceLineOf(o: OrderRow) {
  if (o.total_price === null) return "To be confirmed";
  return `${ghs(o.total_price)}${o.price_note ? " + extra pages (priced on review)" : ""}`;
}

export function emailData(o: OrderRow): OrderEmailData {
  return {
    ref: o.ref,
    kind: o.kind,
    name: o.name,
    email: o.email,
    phone: o.phone,
    city: o.city,
    delivery: o.delivery,
    address: [o.address, o.gps].filter(Boolean).join(" · ") || null,
    theme: THEMES.find((t) => t.id === o.theme)?.name || o.theme,
    pencils: !!o.pencils,
    quantity: o.quantity,
    pages: o.pages,
    priceLine: priceLineOf(o),
    photoCount: o.photo_count,
    details: JSON.parse(o.details || "{}"),
    statusUrl: statusUrl(o),
  };
}

export async function touch(id: number) {
  await run("UPDATE orders SET updated_at = datetime('now') WHERE id = ?", id);
}
