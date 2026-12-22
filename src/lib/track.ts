"use client";

/**
 * Client-side, privacy-conscious analytics.
 * - No third-party scripts, no advertising cookies.
 * - The server derives a daily-rotating hash for unique-visitor counts (no storage needed).
 * - A random anonymous visitor id is stored ONLY if the visitor accepts analytics,
 *   so we can count returning visitors.
 * - Experiment variant assignment is kept in localStorage so a visitor always sees the same version.
 */

/* First-party cookies (ours only, never shared):
 *   cm_consent = "yes" | "no"   the visitor's cookie choice (1 year)
 *   cm_vid     = random id      only after "Accept", to count returning visitors (1 year) */
const CONSENT_COOKIE = "cm_consent";
const VISITOR_COOKIE = "cm_vid";
const OLD_CONSENT_KEY = "cms_consent"; // earlier versions kept these in localStorage
const OLD_VISITOR_KEY = "cms_vid";
const VARIANT_KEY = "cms_variants";
const YEAR = 60 * 60 * 24 * 365;

function ls(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return m ? decodeURIComponent(m[1]) : null;
}

function writeCookie(name: string, value: string | null) {
  if (typeof document === "undefined") return;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = value === null
    ? `${name}=; Path=/; Max-Age=0; SameSite=Lax${secure}`
    : `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${YEAR}; SameSite=Lax${secure}`;
}

export function getConsent(): "yes" | "no" | null {
  let v = readCookie(CONSENT_COOKIE);
  if (!v) {
    // carry over a choice made before cookies were used
    const old = ls()?.getItem(OLD_CONSENT_KEY);
    if (old === "yes" || old === "no") {
      writeCookie(CONSENT_COOKIE, old);
      const oldId = ls()?.getItem(OLD_VISITOR_KEY);
      if (old === "yes" && oldId) writeCookie(VISITOR_COOKIE, oldId);
      ls()?.removeItem(OLD_CONSENT_KEY);
      ls()?.removeItem(OLD_VISITOR_KEY);
      v = old;
    }
  }
  return v === "yes" || v === "no" ? v : null;
}

export function setConsent(v: "yes" | "no") {
  writeCookie(CONSENT_COOKIE, v);
  if (v === "no") writeCookie(VISITOR_COOKIE, null);
}

/** Forget the choice so the cookie banner shows again. */
export function resetConsent() {
  writeCookie(CONSENT_COOKIE, null);
  writeCookie(VISITOR_COOKIE, null);
  window.dispatchEvent(new Event("cm-cookie-settings"));
}

export function visitorId(): string | null {
  if (getConsent() !== "yes") return null;
  let id = readCookie(VISITOR_COOKIE);
  if (!id) {
    id = crypto.randomUUID();
    writeCookie(VISITOR_COOKIE, id);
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
