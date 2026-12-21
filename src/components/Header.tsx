"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { track } from "@/lib/track";

export const NAV = [
  { href: "/explore", label: "Explore the Journal" },
  { href: "/personalise", label: "Personalise" },
  { href: "/editions", label: "Editions" },
  { href: "/help-us-create", label: "Help Us Create" },
  { href: "/community", label: "Community" },
  { href: "/about", label: "About" },
];

export function BrandMark() {
  return (
    <span className="brand-mark">
      Colour <em>my</em> Story
    </span>
  );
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
        <Link href="/" className="brand" aria-label="Colour My Story home">
          <BrandMark />
        </Link>
        <ul id="nav-links" className={`nav-links${open ? " open" : ""}`}>
          {NAV.map((n) => (
            <li key={n.href}>
              <Link href={n.href} aria-current={pathname === n.href ? "page" : undefined}>
                {n.label}
              </Link>
            </li>
          ))}
          <li className="mobile-only">
            <Link href="/early-access" className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => track("cta_click", { cta: "nav_early_access" })}>
              Join Early Access
            </Link>
          </li>
        </ul>
        <div className="nav-cta">
          <Link href="/early-access" className="btn btn-primary btn-sm" onClick={() => track("cta_click", { cta: "nav_early_access" })}>
            Join Early Access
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
