import Link from "next/link";
import { getContent } from "@/lib/content";
import { BrandMark } from "./Header";
import CookieSettingsLink from "./CookieSettingsLink";

export default async function Footer() {
  const site = await getContent("site");
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="brand" aria-label="Color Me home">
              <BrandMark tone="dark" />
            </Link>
            <p style={{ marginTop: 16, maxWidth: 320, color: "#eadff0" }}>{site.philosophy}</p>
            <p className="small" style={{ color: "#c9b8d2" }}>
              A product in development, shaped together with our community.
            </p>
          </div>
          <div>
            <h4>The Journal</h4>
            <ul>
              <li><Link href="/explore">Explore sample pages</Link></li>
              <li><Link href="/create">Create your journal</Link></li>
              <li><Link href="/personalise">Personalisation</Link></li>
              <li><Link href="/editions">Editions & pricing</Link></li>
              <li><Link href="/early-access">Early access</Link></li>
            </ul>
          </div>
          <div>
            <h4>Get involved</h4>
            <ul>
              <li><Link href="/help-us-create">Take the survey</Link></li>
              <li><Link href="/community">Share feedback</Link></li>
              <li><Link href="/about">Our story</Link></li>
              <li><Link href="/contact">Contact & FAQ</Link></li>
            </ul>
          </div>
          <div>
            <h4>Follow</h4>
            <ul>
              {site.socials.map((s) => (
                <li key={s.label}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a>
                </li>
              ))}
              <li><a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {site.brandName}. All rights reserved.</span>
          <span className="row" style={{ gap: 18 }}>
            <Link href="/privacy">Privacy</Link>
            <Link href="/photo-policy">Photo & data policy</Link>
            <Link href="/terms">Terms</Link>
            <CookieSettingsLink />
          </span>
        </div>
      </div>
    </footer>
  );
}
