"use client";

import { useState } from "react";
import { COUNTRIES } from "@/content/countries";
import { submitForm, track } from "@/lib/track";

const IMPRESSIONS = ["I love it", "I like it", "It's okay", "Not for me"];

export default function FeedbackForm() {
  const [t] = useState(() => Date.now());
  const [likelihood, setLikelihood] = useState<number | null>(null);
  const [impression, setImpression] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("sending");
    setError(null);
    const res = await submitForm("/api/feedback", {
      impression,
      likelihood,
      love: f.get("love"),
      improve: f.get("improve"),
      addFeatures: f.get("addFeatures"),
      suggestions: f.get("suggestions"),
      displayName: f.get("displayName"),
      country: f.get("country"),
      publicConsent: f.get("publicConsent") === "on",
      website: f.get("website"),
      _t: t,
    });
    if (!res.ok) {
      setState("idle");
      setError(res.error || "Something went wrong.");
      return;
    }
    track("feedback_submit", { impression, likelihood });
    setState("done");
  }

  if (state === "done") {
    return (
      <div className="card center" role="status">
        <p className="script" style={{ fontSize: "2.4rem", margin: 0 }}>thank you</p>
        <h3>Your feedback is in.</h3>
        <p className="muted">We read every response. If you allowed it, your words may appear on this page after a quick review.</p>
      </div>
    );
  }

  return (
    <form className="card stack" onSubmit={onSubmit} noValidate>
      <div>
        <p className="label">Your overall impression</p>
        <div className="pill-group" role="group" aria-label="Overall impression">
          {IMPRESSIONS.map((x) => (
            <button type="button" key={x} className="pill" aria-pressed={impression === x} onClick={() => setImpression(x)}>{x}</button>
          ))}
        </div>
      </div>
      <div>
        <p className="label">How likely are you to buy one? <span className="hint">(0 = not at all, 10 = definitely)</span></p>
        <div className="nps" role="group" aria-label="Likelihood of purchasing, 0 to 10">
          {Array.from({ length: 11 }, (_, n) => (
            <button type="button" key={n} className="pill" aria-pressed={likelihood === n} onClick={() => setLikelihood(n)}>{n}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <label htmlFor="fb-love">What do you love about the idea?</label>
        <textarea id="fb-love" name="love" className="textarea" maxLength={1500} />
      </div>
      <div className="field">
        <label htmlFor="fb-improve">What would you improve?</label>
        <textarea id="fb-improve" name="improve" className="textarea" maxLength={1500} />
      </div>
      <div className="field">
        <label htmlFor="fb-add">What features should we add?</label>
        <textarea id="fb-add" name="addFeatures" className="textarea" maxLength={1500} />
      </div>
      <div className="field">
        <label htmlFor="fb-sugg">Ideas for future editions</label>
        <textarea id="fb-sugg" name="suggestions" className="textarea" maxLength={1500} />
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="fb-name">Display name <span className="hint">(optional, e.g. “Ama, Kumasi”)</span></label>
          <input id="fb-name" name="displayName" className="input" maxLength={40} />
        </div>
        <div className="field">
          <label htmlFor="fb-country">Country</label>
          <select id="fb-country" name="country" className="select" defaultValue="Ghana">
            {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div className="hp" aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" /></div>
      <label className="check">
        <input type="checkbox" name="publicConsent" />
        <span>You may show my feedback (with my display name) publicly on this website. Leave unticked to keep it private.</span>
      </label>
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      <div><button className="btn btn-primary" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send feedback"}</button></div>
    </form>
  );
}
