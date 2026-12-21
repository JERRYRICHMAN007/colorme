"use client";

import { useState } from "react";
import { track } from "@/lib/track";

export default function ShareButtons({ url, text, image }: { url?: string; text: string; image?: string }) {
  const [copied, setCopied] = useState(false);
  const target = url || (typeof window !== "undefined" ? window.location.href : "");
  const u = encodeURIComponent(target);
  const t = encodeURIComponent(text);
  const links = [
    { name: "WhatsApp", href: `https://wa.me/?text=${t}%20${u}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { name: "X", href: `https://twitter.com/intent/tweet?text=${t}&url=${u}` },
    { name: "Pinterest", href: `https://pinterest.com/pin/create/button/?url=${u}&description=${t}${image ? `&media=${encodeURIComponent(image)}` : ""}` },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(target);
      setCopied(true);
      track("share_click", { channel: "copy" });
      setTimeout(() => setCopied(false), 2200);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="share-row">
      {links.map((l) => (
        <a key={l.name} className="btn btn-ghost btn-sm" href={l.href} target="_blank" rel="noopener noreferrer" onClick={() => track("share_click", { channel: l.name.toLowerCase() })}>
          {l.name}
        </a>
      ))}
      <button type="button" className="btn btn-soft btn-sm" onClick={copy}>
        {copied ? "Link copied ✓" : "Copy link"}
      </button>
    </div>
  );
}
