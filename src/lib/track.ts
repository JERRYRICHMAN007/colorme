"use client";

/**
 * Client-side, privacy-conscious analytics.
 * - No third-party scripts, no advertising cookies.
 * - The server derives a daily-rotating hash for unique-visitor counts (no storage needed).
 * - A random anonymous visitor id is stored ONLY if the visitor accepts analytics,
 *   so we can count returning visitors.
 * - Experiment variant assignment is kept in localStorage so a visitor always sees the same version.
 */

const CONSENT_KEY = "cms_consent"; // "yes" | "no"
const VISITOR_KEY = "cms_vid";
const VARIANT_KEY = "cms_variants";

function ls(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function getConsent(): "yes" | "no" | null {
  const v = ls()?.getItem(CONSENT_KEY);
  return v === "yes" || v === "no" ? v : null;
}

export function setConsent(v: "yes" | "no") {
  ls()?.setItem(CONSENT_KEY, v);
  if (v === "no") ls()?.removeItem(VISITOR_KEY);
}

export function visitorId(): string | null {
  if (getConsent() !== "yes") return null;
  const store = ls();
  if (!store) return null;
  let id = store.getItem(VISITOR_KEY);
  if (!id) {
    id = crypto.randomUUID();
    store.setItem(VISITOR_KEY, id);
  }
  return id;
}

let sessionId: string | null = null;
function session(): string {
  if (sessionId) return sessionId;
  try {
    sessionId = sessionStorage.getItem("cms_sid") || crypto.randomUUID();
    sessionStorage.setItem("cms_sid", sessionId);
  } catch {
    sessionId = crypto.randomUUID();
  }
  return sessionId;
}

export function getVariants(): Record<string, string> {
  try {
    return JSON.parse(ls()?.getItem(VARIANT_KEY) || "{}");
  } catch {
    return {};
  }
}

export function assignVariant(experimentId: string, variantIds: string[]): string {
  const all = getVariants();
  if (all[experimentId] && variantIds.includes(all[experimentId])) return all[experimentId];
  const pick = variantIds[Math.floor(Math.random() * variantIds.length)];
  all[experimentId] = pick;
  ls()?.setItem(VARIANT_KEY, JSON.stringify(all));
  return pick;
}

function utm(): string | null {
  try {
    const p = new URLSearchParams(window.location.search);
    const s = p.get("utm_source") || p.get("ref_source");
    if (s) sessionStorage.setItem("cms_utm", s);
    return s || sessionStorage.getItem("cms_utm");
  } catch {
    return null;
  }
}

export function sourceTag(): string | null {
  const u = utm();
  const ref = typeof document !== "undefined" ? document.referrer : "";
  return u || (ref ? ref.slice(0, 200) : null);
}

export function track(name: string, props?: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  const payload = JSON.stringify({
    name,
    path: window.location.pathname,
    referrer: document.referrer || null,
    utm: utm(),
    visitor: visitorId(),
    session: session(),
    variants: getVariants(),
    props: props || null,
  });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/event", new Blob([payload], { type: "text/plain" }));
      return;
    }
  } catch {
    /* fall through */
  }
  fetch("/api/event", { method: "POST", body: payload, keepalive: true }).catch(() => {});
}

/** POST JSON to one of our form endpoints, adding variants/visitor/source automatically. */
export async function submitForm(url: string, data: Record<string, unknown>): Promise<{ ok: boolean; error?: string; [k: string]: unknown }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, variants: getVariants(), visitor: visitorId(), source: sourceTag() }),
    });
    const json = await res.json().catch(() => ({ ok: false, error: "Something went wrong." }));
    return json;
  } catch {
    return { ok: false, error: "We couldn't reach the server. Please check your connection and try again." };
  }
}
