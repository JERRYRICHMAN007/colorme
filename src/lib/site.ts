/**
 * The site's public address, for share previews, sitemaps and emails.
 * NEXT_PUBLIC_SITE_URL wins (set it once you have your own domain); on Vercel it otherwise falls back to the
 * project's production address, so link previews work even before a custom domain is set.
 */
const https = (host?: string) => (host ? `https://${host.replace(/^https?:\/\//, "")}` : "");

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  https(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  https(process.env.VERCEL_URL) ||
  "http://localhost:3000"
).replace(/\/$/, "");
