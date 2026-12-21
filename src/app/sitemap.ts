import { SITE_URL } from "@/lib/site";
import type { MetadataRoute } from "next";

const SITE = SITE_URL;
const PAGES = ["", "/explore", "/create", "/personalise", "/editions", "/help-us-create", "/early-access", "/community", "/about", "/contact", "/privacy", "/photo-policy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({ url: `${SITE}${p}`, changeFrequency: "weekly", priority: p === "" ? 1 : 0.7 }));
}
