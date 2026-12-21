"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { COUNTRIES } from "@/content/countries";
import { submitForm, track } from "@/lib/track";
import ShareButtons from "./ShareButtons";

export default function EarlyAccessForm({ compact = false }: { compact?: boolean }) {
  const [t] = useState(() => Date.now());
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const [refCode, setRefCode] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);

  useEffect(() => {
    const r = new URLSearchParams(window.location.search).get("ref");
    if (r) sessionStorage.setItem("cms_ref", r);
    setRef(r || sessionStorage.getItem("cms_ref"));
  }, []);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const f = new FormData(e.currentTarget);
    setState("sending");
    const res = await submitForm("/api/early-access", {
      firstName: f.get("firstName"),
      email: f.get("email"),
      country: f.get("country"),
      format: f.get("format"),
      purchaseInterest: f.get("purchaseInterest"),
      marketingConsent: f.get("marketingConsent") === "on",
      privacyAccepted: f.get("privacyAccepted") === "on",
      ref,
      website: f.get("website"),
      _t: t,
    });
    if (!res.ok) {
      setState("idle");
      setError(res.error || "Something went wrong.");
      return;
    }
    track("early_access_submit", { format: f.get("format"), interest: f.get("purchaseInterest"), marketing: f.get("marketingConsent") === "on" });
    setRefCode((res.refCode as string) || null);
    setState("done");
  }

  if (state === "done") {
    const link = refCode ? `${window.location.origin}/?ref=${refCode}` : window.location.origin;
    return (
      <div className="card" role="status" aria-live="polite">
        <p className="eyebrow">You&apos;re on the list</p>
        <h3>Welcome to the founding circle.</h3>
        <p className="muted">
          Thank you for believing in Colour My Story this early. If you opted in, we&apos;ll email you before orders open, and never more than we need to.
        </p>
        <p className="label" style={{ marginTop: 18 }}>Know someone who&apos;d love this? Share your personal link:</p>
        <ShareButtons url={link} text="I just joined early access for Colour My Story, a personalised journal you plan, colour and remember. Have a look:" />
        <p style={{ marginTop: 18 }}>
          <Link href="/help-us-create" className="link-arrow">Have 3 minutes? Help shape the first edition →</Link>
        </p>
      </div>
    );
  }

  return (
    <form className={compact ? "" : "card"} onSubmit={onSubmit} noValidate>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="ea-name">First name</label>
          <input id="ea-name" name="firstName" className="input" autoComplete="given-name" required maxLength={60} />
        </div>
        <div className="field">
          <label htmlFor="ea-email">Email address</label>
          <input id="ea-email" name="email" type="email" className="input" autoComplete="email" required maxLength={254} />
        </div>
        <div className="field">
          <label htmlFor="ea-country">Country</label>
          <select id="ea-country" name="country" className="select" defaultValue="Ghana">
            {COUNTRIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="ea-format">Preferred format</label>
          <select id="ea-format" name="format" className="select" defaultValue="">
            <option value="">Not sure yet</option>
            <option>Printed</option>
            <option>Digital</option>
            <option>Both</option>
          </select>
        </div>
        <div className="field full">
          <label htmlFor="ea-interest">Are you interested in buying one?</label>
          <select id="ea-interest" name="purchaseInterest" className="select" defaultValue="">
            <option value="">Just curious for now</option>
            <option>Yes, for myself</option>
            <option>Yes, as a gift</option>
            <option>Yes, for myself and as a gift</option>
            <option>Maybe, depends on price</option>
          </select>
        </div>
        <div className="hp" aria-hidden="true">
          <label htmlFor="ea-website">Website</label>
          <input id="ea-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <label className="check full">
          <input type="checkbox" name="marketingConsent" />
          <span>Yes, email me launch announcements and updates. I can unsubscribe at any time.</span>
        </label>
        <label className="check full">
          <input type="checkbox" name="privacyAccepted" required />
          <span>
            I&apos;ve read the <Link href="/privacy" target="_blank">privacy policy</Link> and agree to my details being stored for early access.
          </span>
        </label>
        {error && <div className="alert alert-error full" role="alert">{error}</div>}
        <div className="full">
          <button className="btn btn-primary" disabled={state === "sending"} style={{ width: compact ? "100%" : undefined }}>
            {state === "sending" ? "Joining…" : "Reserve my early access"}
          </button>
          <p className="small muted" style={{ marginTop: 10 }}>Free, no payment, no obligation.</p>
        </div>
      </div>
    </form>
  );
}
