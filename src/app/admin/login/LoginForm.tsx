"use client";

import { useState } from "react";

export default function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: f.get("email"), password: f.get("password") }),
    }).then((r) => r.json()).catch(() => ({ ok: false, error: "Couldn't reach the server." }));
    setBusy(false);
    if (!res.ok) return setError(res.error);
    window.location.href = "/admin";
  }

  return (
    <form onSubmit={onSubmit} className="stack" style={{ marginTop: 18 }}>
      <div className="field">
        <label htmlFor="ad-email">Email</label>
        <input id="ad-email" name="email" type="email" className="input" autoComplete="username" required />
      </div>
      <div className="field">
        <label htmlFor="ad-pass">Password</label>
        <input id="ad-pass" name="password" type="password" className="input" autoComplete="current-password" required />
      </div>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <button className="btn btn-primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
