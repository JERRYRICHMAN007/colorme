"use client";

import Link from "next/link";
import { track } from "@/lib/track";

export default function TrackedLink({ href, cta, className, children }: { href: string; cta: string; className?: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={className} onClick={() => track("cta_click", { cta })}>
      {children}
    </Link>
  );
}
