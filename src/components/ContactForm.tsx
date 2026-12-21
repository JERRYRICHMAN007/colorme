"use client";

import { useState } from "react";
import { submitForm, track } from "@/lib/track";

export default function ContactForm() {
  const [t] = useState(() => Date.now());
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("sending");
    setError(null);
    const res = await submitForm("/api/contact", {
      name: f.get("name"), email: f.get("email"), topic: f.get("topic"), message: f.get("message"), website: f.get("website"), _t: t,
    });
    if (!res.ok) {
      setState("idle");
      setError(res.error || "Something went wrong.");
      return;
    }
    track("contact_submit", { topic: f.get("topic") });
    setState("done");
  }

  if (state === "done") {
    return (
      <div className="card" role="status">
        <h3>Message received.</h3>
        <p className="muted" style={{ margin: 0 }}>Thank you for reaching out. We&apos;ll reply to the email you gave us as soon as we can.</p>
      </div>
    );
  }

  return (
    <form className="card form-grid" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="c-name">Name</label>
        <input id="c-name" name="name" className="input" autoComplete="name" maxLength={80} />
      </div>
      <div className="field">
        <label htmlFor="c-email">Email</label>
        <input id="c-email" name="email" type="email" className="input" autoComplete="email" required maxLength={254} />
      </div>
      <div className="field full">
        <label htmlFor="c-topic">Topic</label>
        <select id="c-topic" name="topic" className="select" defaultValue="General question">
          <option>General question</option>
          <option>Partnerships &amp; bulk orders</option>
          <option>Press &amp; collaborations</option>
          <option>Privacy or data request</option>
          <option>Something else</option>
        </select>
      </div>
      <div className="field full">
        <label htmlFor="c-msg">Message</label>
        <textarea id="c-msg" name="message" className="textarea" required maxLength={4000} />
      </div>
      <div className="hp" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
      {error && <div className="alert alert-error full" role="alert">{error}</div>}
      <div className="full"><button className="btn btn-primary" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send message"}</button></div>
    </form>
  );
}
