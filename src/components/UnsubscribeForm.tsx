"use client";

import { useState } from "react";

export default function UnsubscribeForm({ token }: { token: string }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function go(deleteAll: boolean) {
    setBusy(true);
    const res = await fetch("/api/unsubscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, deleteAll }) })
      .then((r) => r.json())
      .catch(() => ({ ok: false, error: "Couldn't reach the server." }));
    setBusy(false);
    setMsg(res.ok ? { ok: true, text: deleteAll ? "Done. Your early-access details have been deleted." : "Done. You won't receive any more emails from us." } : { ok: false, text: res.error });
  }

  if (!token) return <p className="lead">This page needs the link from one of our emails.</p>;
  if (msg) return <div className={`alert ${msg.ok ? "alert-success" : "alert-error"}`} role="status">{msg.text}</div>;
  return (
    <div className="card stack">
      <p style={{ margin: 0 }}>Stop receiving launch emails from Colour My Story?</p>
      <div className="row">
        <button className="btn btn-primary" disabled={busy} onClick={() => go(false)}>Unsubscribe</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => go(true)}>Unsubscribe and delete my details</button>
      </div>
    </div>
  );
}
