"use client";

import { useState } from "react";

type Profile = { name: string; email: string; phone: string; whatsapp: boolean; city: string; address: string; gps: string };

/** Signed-in customer: delivery details (used to prefill every order) and password change. */
export default function ProfileForm({ initial }: { initial: Profile }) {
  const [p, setP] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function post(body: Record<string, unknown>) {
    const res = await fetch("/api/account/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await res.json().catch(() => ({ ok: false, error: "Something went wrong." }))) as { ok: boolean; error?: string };
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const r = await post(p);
    setBusy(false);
    setMsg(r.ok ? { ok: true, text: "Saved. We'll use these details for your orders." } : { ok: false, text: r.error || "Couldn't save." });
  }

  async function changePw(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const r = await post({ action: "password", current: f.get("current"), next: f.get("next") });
    setPwMsg(r.ok ? { ok: true, text: "Password changed." } : { ok: false, text: r.error || "Couldn't change it." });
    if (r.ok) form.reset();
  }

  const set = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setP({ ...p, [k]: e.target.value });

  return (
    <>
      <form className="card" onSubmit={save}>
        <h2 className="h3" style={{ marginTop: 0 }}>Delivery details</h2>
        <p className="muted small">We fill these in for you on every order, and use them to call or WhatsApp you about delivery.</p>
        {msg && <div className={`alert ${msg.ok ? "alert-success" : "alert-error"}`} role="status">{msg.text}</div>}
        <div className="form-grid">
          <div className="field"><label htmlFor="pf-name">Full name *</label><input id="pf-name" className="input" value={p.name} onChange={set("name")} maxLength={80} autoComplete="name" /></div>
          <div className="field"><label htmlFor="pf-email">Email</label><input id="pf-email" className="input" value={p.email} disabled /></div>
          <div className="field"><label htmlFor="pf-phone">Phone number *</label><input id="pf-phone" className="input" type="tel" value={p.phone} onChange={set("phone")} maxLength={30} autoComplete="tel" /></div>
          <div className="field"><label htmlFor="pf-city">City / area</label><input id="pf-city" className="input" value={p.city} onChange={set("city")} maxLength={80} autoComplete="address-level2" /></div>
          <label className="check full">
            <input type="checkbox" checked={p.whatsapp} onChange={(e) => setP({ ...p, whatsapp: e.target.checked })} />
            <span>This number is on WhatsApp</span>
          </label>
          <div className="field full">
            <label htmlFor="pf-address">Delivery address or nearest landmark</label>
            <textarea id="pf-address" className="textarea" rows={2} value={p.address} onChange={set("address")} maxLength={300} placeholder="House 12, Lagos Avenue, near the Shell filling station" />
          </div>
          <div className="field">
            <label htmlFor="pf-gps">GhanaPost GPS address (optional)</label>
            <input id="pf-gps" className="input" value={p.gps} onChange={set("gps")} maxLength={20} placeholder="GA-123-4567" />
          </div>
        </div>
        <button className="btn btn-primary" style={{ marginTop: 14 }} disabled={busy}>{busy ? "Saving…" : "Save details"}</button>
      </form>

      <form className="card" onSubmit={changePw} style={{ marginTop: 18 }}>
        <h2 className="h3" style={{ marginTop: 0 }}>Change password</h2>
        {pwMsg && <div className={`alert ${pwMsg.ok ? "alert-success" : "alert-error"}`} role="status">{pwMsg.text}</div>}
        <div className="form-grid">
          <div className="field"><label htmlFor="pw-current">Current password</label><input id="pw-current" name="current" type="password" className="input" autoComplete="current-password" /></div>
          <div className="field"><label htmlFor="pw-next">New password</label><input id="pw-next" name="next" type="password" className="input" autoComplete="new-password" minLength={8} /></div>
        </div>
        <button className="btn btn-ghost" style={{ marginTop: 14 }}>Change password</button>
      </form>
    </>
  );
}
