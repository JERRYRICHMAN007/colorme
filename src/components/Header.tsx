"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { track } from "@/lib/track";
import Logo from "./Logo";

export const NAV = [
  { href: "/explore", label: "Explore the Journal" },
  { href: "/create", label: "Create Yours", highlight: true },
  { href: "/editions", label: "Pricing" },
  { href: "/help-us-create", label: "Help Us Create" },
  { href: "/community", label: "Community" },
  { href: "/about", label: "About" },
];

export function BrandMark({ tone = "light" }: { tone?: "light" | "dark" }) {
  return <Logo tone={tone} />;
}

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={`site-header${scrolled ? " scrolled" : ""}`}>
      <nav className="container nav" aria-label="Main">
        <Link href="/" className="brand" aria-label="Color Me home">
          <BrandMark />
        </Link>
        <ul id="nav-links" className={`nav-links${open ? " open" : ""}`}>
          {NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href} className={n.highlight ? "nav-create" : undefined} aria-current={pathname === n.href ? "page" : undefined}>
                {n.label}
              </Link>
            </li>
          ))}
          <li className="mobile-only">
            <Link href="/account" className="header-account" aria-current={pathname === "/account" ? "page" : undefined}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg> My account
            </Link>
          </li>
          <li className="mobile-only">
            <Link href="/create" className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => track("cta_click", { cta: "nav_create" })}>
              Create Your Journal
            </Link>
          </li>
        </ul>
        <div className="nav-cta">
          <Link href="/account" className="header-account desktop-only" aria-label="My account" title="My account">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
          </Link>
          <Link href="/create" className="btn btn-primary btn-sm" onClick={() => track("cta_click", { cta: "nav_create" })}>
            Create Your Journal
          </Link>
          <button className="menu-btn" aria-expanded={open} aria-controls="nav-links" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
            <span style={open ? { transform: "translateY(5.5px) rotate(45deg)" } : undefined} />
            <span style={open ? { opacity: 0 } : undefined} />
            <span style={open ? { transform: "translateY(-5.5px) rotate(-45deg)" } : undefined} />
          </button>
        </div>
      </nav>
    </header>
  );
}
