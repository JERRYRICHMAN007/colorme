"use client";

import Logo from "../Logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Journal orders" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/pricing", label: "Printing prices" },
  { href: "/admin/research", label: "Market research" },
  { href: "/admin/responses", label: "Survey responses" },
  { href: "/admin/signups", label: "Early access" },
  { href: "/admin/feedback", label: "Feedback & reviews" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/report", label: "Weekly report" },
  { href: "/admin/content", label: "Edit content" },
];

const isCurrent = (path: string, href: string) => path === href || (href !== "/admin" && path.startsWith(href + "/"));

/** Gives each table cell the text of its column heading, so tables can become cards on phones. */
function useTableLabels(path: string) {
  useEffect(() => {
    const label = () => {
      document.querySelectorAll<HTMLTableElement>(".admin-main table.data").forEach((t) => {
        const heads = [...t.querySelectorAll("thead th")].map((th) => th.textContent?.trim() || "");
        t.querySelectorAll("tbody tr").forEach((tr) =>
          [...tr.children].forEach((td, i) => {
            if (heads[i] && !td.hasAttribute("data-label")) td.setAttribute("data-label", heads[i]);
          }),
        );
      });
    };
    label();
    const main = document.querySelector(".admin-main");
    if (!main) return;
    const mo = new MutationObserver(label);
    mo.observe(main, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [path]);
}

export default function AdminNav({ email }: { email: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useTableLabels(path);

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.body.classList.add("admin-drawer-open"); // stop the page scrolling behind the side panel
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("admin-drawer-open");
    };
  }, [open]);

  const current = LINKS.find((l) => isCurrent(path, l.href))?.label ?? "Dashboard";

  return (
    <aside className={`admin-side${open ? " open" : ""}`}>
      <div className="admin-top">
        <Link href="/admin" className="brand"><Logo tone="dark" /></Link>
        <span className="admin-current">{current}</span>
        <button
          type="button"
          className="admin-menu-btn"
          aria-expanded={open}
          aria-controls="admin-links"
          onClick={() => setOpen((v) => !v)}
        >
          <span aria-hidden="true" className="burger" />
          {open ? "Close" : "Menu"}
        </button>
      </div>
      <p className="tagline">Founder dashboard</p>
      <div className="admin-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />
      <nav id="admin-links" className="admin-links" aria-label="Admin">
        <div className="drawer-head">
          <Logo tone="dark" />
          <button type="button" className="drawer-close" aria-label="Close menu" onClick={() => setOpen(false)}>✕</button>
        </div>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} aria-current={isCurrent(path, l.href) ? "page" : undefined}>{l.label}</Link>
        ))}
        <Link href="/" target="_blank">View website ↗</Link>
        <form action="/api/admin/logout" method="post" className="admin-signout">
          <p className="small">{email}</p>
          <button>Sign out</button>
        </form>
      </nav>
    </aside>
  );
}
