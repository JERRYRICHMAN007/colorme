"use client";

import { useEffect, useState } from "react";
import type { Edition } from "@/content/defaults";
import { money } from "@/content/countries";
import { assignedPrice } from "@/lib/pricing";
import { submitForm, track } from "@/lib/track";

type Resp = "yes" | "maybe" | "no";

export default function EditionsInterest({ editions }: { editions: Edition[] }) {
  const [currency, setCurrency] = useState<"GHS" | "USD">("GHS");
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [answers, setAnswers] = useState<Record<string, Resp>>({});
  const [fav, setFav] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem("cms_currency");
    if (saved === "USD" || saved === "GHS") setCurrency(saved);
    setFav(localStorage.getItem("cms_fav_edition"));
  }, []);

  useEffect(() => {
    const p: Record<string, number> = {};
    for (const e of editions) p[e.id] = e.confirmedPrice[currency] ?? assignedPrice(e.id, currency, e.pricePoints[currency]);
    setPrices(p);
    try {
      setAnswers(JSON.parse(localStorage.getItem(`cms_edition_answers_${currency}`) || "{}"));
    } catch {
      setAnswers({});
    }
  }, [editions, currency]);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }

  async function respond(e: Edition, r: Resp) {
    if (answers[e.id] === r) return;
    const next = { ...answers, [e.id]: r };
    setAnswers(next);
    localStorage.setItem(`cms_edition_answers_${currency}`, JSON.stringify(next));
    const res = await submitForm("/api/edition-interest", { edition: e.id, response: r, price: prices[e.id], currency });
    track("price_response", { source: "editions", edition: e.id, price: prices[e.id], currency, answer: r });
    flash(res.ok ? "Thanks, noted!" : res.error || "Couldn't save that.");
  }

  async function favourite(e: Edition) {
    setFav(e.id);
    localStorage.setItem("cms_fav_edition", e.id);
    const res = await submitForm("/api/edition-interest", { edition: e.id, response: "favourite", currency });
    track("edition_vote", { edition: e.id });
    flash(res.ok ? `“${e.name}” is your pick. Thank you!` : res.error || "Couldn't save that.");
  }

  return (
    <>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 24 }}>
        <p className="muted" style={{ margin: 0 }}>Show prices in</p>
        <div className="segmented" role="group" aria-label="Currency">
          {(["GHS", "USD"] as const).map((c) => (
            <button key={c} aria-pressed={currency === c} onClick={() => { setCurrency(c); localStorage.setItem("cms_currency", c); }}>
              {c === "GHS" ? "Ghana cedis (GH₵)" : "US dollars ($)"}
            </button>
          ))}
        </div>
      </div>
      <div className="grid-3">
        {editions.map((e) => {
          const confirmed = e.confirmedPrice[currency] != null;
          return (
            <article key={e.id} className={`card edition${fav === e.id ? " fav" : ""}`}>
              <div className="row" style={{ justifyContent: "space-between" }}>
                <span className={`badge badge-${e.status}`}>{e.status === "concept" ? "under consideration" : e.status.replace("-", " ")}</span>
                {fav === e.id && <span className="small" style={{ color: "var(--blush-deep)", fontWeight: 600 }}>♥ Your pick</span>}
              </div>
              <h3 style={{ margin: 0 }}>{e.name}</h3>
              <p className="muted" style={{ margin: 0 }}>{e.summary}</p>
              <ul>{e.includes.map((x) => <li key={x}>{x}</li>)}</ul>
              <div className="ask">
                {prices[e.id] ? (
                  <p className="price-q" style={{ margin: 0 }}>
                    {confirmed ? "Price: " : "Would you buy it at "}<strong>{money(prices[e.id], currency)}</strong>{confirmed ? "" : "?"}
                  </p>
                ) : null}
                {!confirmed && (
                  <div className="pill-group" role="group" aria-label={`Would you buy ${e.name} at this price?`}>
                    {(["yes", "maybe", "no"] as Resp[]).map((r) => (
                      <button key={r} className="pill" aria-pressed={answers[e.id] === r} onClick={() => respond(e, r)}>
                        {r === "yes" ? "Yes" : r === "maybe" ? "Maybe" : "No"}
                      </button>
                    ))}
                  </div>
                )}
                <button className="btn btn-ghost btn-sm" style={{ marginTop: 14, width: "100%" }} onClick={() => favourite(e)} aria-pressed={fav === e.id}>
                  {fav === e.id ? "♥ Most interested" : "This is the one I'd want most"}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
