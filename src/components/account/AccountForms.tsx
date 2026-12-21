"use client";

import Link from "next/link";
import { useState } from "react";
import { submitForm, track } from "@/lib/track";

function PasswordInput({ id, name, autoComplete, minLength }: { id: string; name: string; autoComplete: string; minLength?: number }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw-field">
      <input id={id} name={name} type={show ? "text" : "password"} className="input" autoComplete={autoComplete} required minLength={minLength} maxLength={200} />
      <button type="button" className="pw-toggle" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
        {show ? "Hide" : "Show"}
      </button>
    </div>
  );
}

/**
 * Create account / Sign in, side by side as tabs. After success the visitor goes to `next`
 * (usually /create), so they carry straight on with their order.
 */
export default function AccountForms({ next = "/account", initial = "signup" }: { next?: string; initial?: "signup" | "login" }) {
  const [tab, setTab] = useState<"signup" | "login">(initial);
  const [t] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = () => {
    // full navigation so server pages see the new sign-in cookie
    window.location.assign(next);
  };

  async function signup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await submitForm("/api/account/signup", {
      name: f.get("name"),
      email: f.get("email"),
      phone: f.get("phone"),
      whatsapp: f.get("whatsapp") === "on",
      city: f.get("city"),
      password: f.get("password"),
      privacy: f.get("privacy") === "on",
      marketing: f.get("marketing") === "on",
      website: f.get("website"),
      _t: t,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error || "Something went wrong.");
      if (/already exists/i.test(res.error || "")) setTab("login");
      return;
    }
    track("account_signup");
    go();
  }

  async function login(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await submitForm("/api/account/login", { email: f.get("email"), password: f.get("password") });
    setBusy(false);
    if (!res.ok) return setError(res.error || "Something went wrong.");
    track("account_login");
    go();
  }

  return (
    <div className="card account-card">
      <div className="account-tabs" role="tablist" aria-label="Account">
        <button type="button" role="tab" aria-selected={tab === "signup"} onClick={() => { setTab("signup"); setError(null); }}>Create account</button>
        <button type="button" role="tab" aria-selected={tab === "login"} onClick={() => { setTab("login"); setError(null); }}>Sign in</button>
      </div>

      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {tab === "signup" ? (
        <form onSubmit={signup} noValidate>
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="ac-name">Full name *</label>
              <input id="ac-name" name="name" className="input" autoComplete="name" required maxLength={80} placeholder="Akosua Mensah" />
            </div>
            <div className="field">
              <label htmlFor="ac-email">Email *</label>
              <input id="ac-email" name="email" type="email" className="input" autoComplete="email" required maxLength={254} />
            </div>
            <div className="field">
              <label htmlFor="ac-phone">Phone number *</label>
              <input id="ac-phone" name="phone" type="tel" className="input" autoComplete="tel" required maxLength={30} placeholder="+233 24 000 0000" />
            </div>
            <label className="check full">
              <input type="checkbox" name="whatsapp" defaultChecked />
              <span>This number is on WhatsApp (we send order updates and delivery calls there)</span>
            </label>
            <div className="field full">
              <label htmlFor="ac-city">City / area</label>
              <input id="ac-city" name="city" className="input" autoComplete="address-level2" maxLength={80} placeholder="East Legon, Accra" />
            </div>
            <div className="field full">
              <label htmlFor="ac-pw">Create a password *</label>
              <PasswordInput id="ac-pw" name="password" autoComplete="new-password" minLength={8} />
              <span className="hint">At least 8 characters.</span>
            </div>
            <div className="hp" aria-hidden="true">
              <label htmlFor="ac-website">Website</label>
              <input id="ac-website" name="website" tabIndex={-1} autoComplete="off" />
            </div>
            <label className="check full">
              <input type="checkbox" name="privacy" required />
              <span>
                I agree that Color Me keeps my details to make and deliver my orders, as in the <Link href="/privacy">privacy policy</Link>. *
              </span>
            </label>
            <label className="check full">
              <input type="checkbox" name="marketing" />
              <span>Send me occasional news and offers (optional).</span>
            </label>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 16, width: "100%" }} disabled={busy}>
            {busy ? "Creating your account…" : "Create account and continue"}
          </button>
          <p className="small muted" style={{ marginTop: 10, textAlign: "center" }}>
            Already have an account?{" "}
            <button type="button" className="link-btn" onClick={() => { setTab("login"); setError(null); }}>Sign in</button>
          </p>
        </form>
      ) : (
        <form onSubmit={login} noValidate>
          <div className="form-grid">
            <div className="field full">
              <label htmlFor="al-email">Email</label>
              <input id="al-email" name="email" type="email" className="input" autoComplete="email" required maxLength={254} />
            </div>
            <div className="field full">
              <label htmlFor="al-pw">Password</label>
              <PasswordInput id="al-pw" name="password" autoComplete="current-password" />
            </div>
          </div>
          <button className="btn btn-primary" style={{ marginTop: 16, width: "100%" }} disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <p className="small muted" style={{ marginTop: 10, textAlign: "center" }}>
            Forgot your password? <Link href="/contact">Message us</Link> and we&apos;ll reset it for you.
          </p>
        </form>
      )}
    </div>
  );
}
