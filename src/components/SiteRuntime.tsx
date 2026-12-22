"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import type { Experiment } from "@/content/defaults";
import { assignVariant, getConsent, setConsent, track } from "@/lib/track";

/* ---------- Experiments ---------- */

const ExperimentsCtx = createContext<Experiment[]>([]);

/** Returns the visitor's variant id for an active experiment, or "A" (control) when inactive. null until assigned on the client. */
export function useVariant(experimentId: string): string | null {
  const experiments = useContext(ExperimentsCtx);
  const [variant, setVariant] = useState<string | null>(null);
  useEffect(() => {
    const exp = experiments.find((e) => e.id === experimentId);
    if (!exp || !exp.active || exp.variants.length === 0) {
      setVariant(exp?.variants[0]?.id ?? "A");
      return;
    }
    const v = assignVariant(exp.id, exp.variants.map((x) => x.id));
    setVariant(v);
    const key = `cms_exp_seen_${exp.id}`;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      track("experiment_exposure", { experiment: exp.id, variant: v });
    }
  }, [experiments, experimentId]);
  return variant;
}

/* ---------- Runtime: pageviews, reveal animations, consent ---------- */

export default function SiteRuntime({ experiments, children }: { experiments: Experiment[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const [consent, setC] = useState<"yes" | "no" | null | "unknown">("unknown");

  useEffect(() => {
    setC(getConsent());
    const reopen = () => setC(null);
    window.addEventListener("cm-cookie-settings", reopen);
    return () => window.removeEventListener("cm-cookie-settings", reopen);
  }, []);

  useEffect(() => {
    // Pre-assign active experiment variants so the pageview carries them.
    for (const e of experiments) if (e.active && e.variants.length) assignVariant(e.id, e.variants.map((v) => v.id));
    track("pageview");
    if (pathname === "/explore") track("explore_page_view");
  }, [pathname, experiments]);

  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal:not(.in)");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);

  // reading-progress bar
  useEffect(() => {
    const bar = document.getElementById("scroll-progress");
    if (!bar) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, [pathname]);

  const choose = (v: "yes" | "no") => {
    setConsent(v);
    setC(v);
    track("cookie_consent", { choice: v === "yes" ? "accepted" : "declined" });
  };

  return (
    <ExperimentsCtx.Provider value={experiments}>
      <div id="scroll-progress" className="scroll-progress" aria-hidden="true" />
      {children}
      {consent === null && (
        <div className="consent" role="dialog" aria-live="polite" aria-label="Cookie choices">
          <p>
            <strong>🍪 Cookies</strong> We use our own cookies to see how many people visit and come back. No ads, no third parties.{" "}
            <Link href="/privacy#cookies">Learn more</Link>
          </p>
          <div className="row">
            <button className="btn btn-primary btn-sm" onClick={() => choose("yes")}>
              Accept
            </button>
            <button className="btn btn-ghost btn-sm" onClick={() => choose("no")}>
              Decline
            </button>
          </div>
        </div>
      )}
    </ExperimentsCtx.Provider>
  );
}
