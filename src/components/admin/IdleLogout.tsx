"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Signs the admin out after a stretch with no mouse, keyboard, touch or scroll activity.
 * Shows a warning with a countdown first. Activity is shared across tabs (localStorage),
 * so working in one tab keeps the others signed in too. While active, it pings the server
 * now and then so the server-side session (30 min idle) stays in step.
 */
const IDLE_MS = 30 * 60 * 1000;
const WARN_MS = 2 * 60 * 1000;
const PING_EVERY_MS = 4 * 60 * 1000;
const KEY = "cm_admin_last_active";

const now = () => Date.now();
const lastActive = () => Number(localStorage.getItem(KEY)) || now();

export default function IdleLogout() {
  const [left, setLeft] = useState<number | null>(null);
  const lastPing = useRef(now());
  const done = useRef(false);

  useEffect(() => {
    localStorage.setItem(KEY, String(now()));

    const signOut = async () => {
      if (done.current) return;
      done.current = true;
      await fetch("/api/admin/logout", { method: "POST", redirect: "manual" }).catch(() => {});
      window.location.href = "/admin/login?idle=1";
    };

    let lastMark = 0;
    const mark = () => {
      const t = now();
      if (t - lastMark < 5000) return; // at most every 5 s
      lastMark = t;
      // don't let activity during the warning quietly cancel it: they press the button instead
      if (IDLE_MS - (t - lastActive()) <= WARN_MS) return;
      localStorage.setItem(KEY, String(t));
      if (t - lastPing.current > PING_EVERY_MS) {
        lastPing.current = t;
        fetch("/api/admin/ping", { method: "POST" })
          .then((r) => { if (r.status === 401) signOut(); })
          .catch(() => {});
      }
    };

    const tick = () => {
      const remaining = IDLE_MS - (now() - lastActive());
      if (remaining <= 0) signOut();
      else setLeft(remaining <= WARN_MS ? remaining : null);
    };

    const events = ["mousemove", "mousedown", "keydown", "touchstart", "scroll", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, mark, { passive: true }));
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      events.forEach((e) => window.removeEventListener(e, mark));
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  const stay = async () => {
    const r = await fetch("/api/admin/ping", { method: "POST" }).catch(() => null);
    if (!r || r.status === 401) {
      window.location.href = "/admin/login?expired=1";
      return;
    }
    lastPing.current = now();
    localStorage.setItem(KEY, String(now()));
    setLeft(null);
  };

  if (left === null) return null;
  const s = Math.ceil(left / 1000);
  return (
    <div className="idle-warn" role="alertdialog" aria-modal="true" aria-labelledby="idle-warn-title">
      <div className="idle-warn-card card">
        <h2 id="idle-warn-title">Still there?</h2>
        <p>
          For security you&apos;ll be signed out in{" "}
          <b>
            {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
          </b>{" "}
          because there&apos;s been no activity.
        </p>
        <div className="idle-warn-actions">
          <button type="button" className="btn btn-primary" onClick={stay} autoFocus>
            Stay signed in
          </button>
          <form action="/api/admin/logout" method="post">
            <button type="submit" className="btn btn-ghost">Sign out now</button>
          </form>
        </div>
      </div>
    </div>
  );
}
