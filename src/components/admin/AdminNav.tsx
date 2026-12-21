"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/research", label: "Market research" },
  { href: "/admin/responses", label: "Survey responses" },
  { href: "/admin/signups", label: "Early access" },
  { href: "/admin/feedback", label: "Feedback & reviews" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/report", label: "Weekly report" },
  { href: "/admin/content", label: "Edit content" },
];

export default function AdminNav({ email }: { email: string }) {
  const path = usePathname();
  return (
    <aside className="admin-side">
      <Link href="/admin" className="brand"><span className="brand-mark" style={{ fontSize: "1.3rem" }}>Colour <em style={{ fontSize: "1.5rem" }}>my</em> Story</span></Link>
      <p className="tagline">Founder dashboard</p>
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}>{l.label}</Link>
      ))}
      <Link href="/" target="_blank">View website ↗</Link>
      <form action="/api/admin/logout" method="post">
        <p className="small" style={{ color: "#bba999", margin: "0 4px 8px", overflowWrap: "anywhere" }}>{email}</p>
        <button>Sign out</button>
      </form>
    </aside>
  );
}
