import type { MetadataRoute } from "next";

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const PAGES = ["", "/explore", "/create", "/personalise", "/editions", "/help-us-create", "/early-access", "/community", "/about", "/contact", "/privacy", "/photo-policy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({ url: `${SITE}${p}`, changeFrequency: "weekly", priority: p === "" ? 1 : 0.7 }));
}
