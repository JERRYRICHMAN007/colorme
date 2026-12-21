"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Edition, Question } from "@/content/defaults";
import { COUNTRIES, currencyFor, money } from "@/content/countries";
import { assignedPrice } from "@/lib/pricing";
import { submitForm, track } from "@/lib/track";
import EarlyAccessForm from "./EarlyAccessForm";

type Answers = Record<string, unknown>;

export default function SurveyForm({ questions, editions }: { questions: Question[]; editions: Edition[] }) {
  const [t] = useState(() => Date.now());
  const [step, setStep] = useState(-1); // -1 = country step
  const [country, setCountry] = useState("Ghana");
  const [answers, setAnswers] = useState<Answers>({});
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [prices, setPrices] = useState<Record<string, number>>({});
  const started = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const currency = currencyFor(country);
  const total = questions.length + 1;
  const q = step >= 0 ? questions[step] : null;

  // Assign price-test prices once currency is known.
  useEffect(() => {
    const next: Record<string, number> = {};
    for (const qq of questions) {
      if (qq.type !== "price-test") continue;
      const ed = editions.find((e) => e.id === qq.edition);
      if (ed) next[qq.id] = assignedPrice(ed.id, currency, ed.pricePoints[currency]);
    }
    setPrices(next);
  }, [questions, editions, currency]);

  useEffect(() => {
    if (step > -1) headingRef.current?.focus();
  }, [step]);

  const progress = useMemo(() => ((step + 1) / total) * 100, [step, total]);

  function set(id: string, v: unknown) {
    setAnswers((a) => ({ ...a, [id]: v }));
    setError(null);
  }

  function toggle(id: string, opt: string) {
    const cur = (answers[id] as string[]) || [];
    set(id, cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt]);
  }

  function next() {
    if (step === -1 && !started.current) {
      started.current = true;
      track("survey_start", { country });
    }
    if (q?.required) {
      const v = answers[q.id];
      if (v === undefined || (Array.isArray(v) && v.length === 0)) {
        setError("This one helps us most. Please choose an answer.");
        return;
      }
    }
    setError(null);
    if (step < questions.length - 1) setStep(step + 1);
    else void submit();
  }

  function skip() {
    if (q) setAnswers((a) => { const c = { ...a }; delete c[q.id]; delete c[`${q.id}__other`]; return c; });
    setError(null);
    if (step < questions.length - 1) setStep(step + 1);
    else void submit();
  }

  async function submit() {
    setState("sending");
    const res = await submitForm("/api/survey", { answers, country, currency, website: "", _t: t });
    if (!res.ok) {
      setState("idle");
      setError(res.error || "Something went wrong.");
      return;
    }
    const pt = questions.find((x) => x.type === "price-test");
    const ptAnswer = pt ? (answers[pt.id] as { answer?: string } | undefined) : undefined;
    track("survey_complete", { country, format: answers.format ?? null });
    if (ptAnswer?.answer) track("price_response", { source: "survey", price: prices[pt!.id], currency, answer: ptAnswer.answer });
    setState("done");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (state === "done") {
    return (
      <div className="survey-shell stack" role="status">
        <div className="card center">
          <p className="script" style={{ fontSize: "2.6rem", margin: 0 }}>thank you</p>
          <h2>You just helped shape Colour My Story.</h2>
          <p className="lead">
            Every answer is read. We&apos;ll use what you told us to decide what goes into the first edition, and what it should cost.
          </p>
        </div>
        <div>
          <h3 className="center" style={{ marginTop: 32 }}>Would you like to hear when it launches?</h3>
          <p className="center muted">Join early access. Only if you want to.</p>
          <EarlyAccessForm />
        </div>
        <p className="center"><Link href="/community" className="link-arrow">Got more to say? Leave open feedback →</Link></p>
      </div>
    );
  }

  return (
    <div className="survey-shell">
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 10 }}>
        <span className="small muted">Question {Math.max(1, step + 2)} of {total}</span>
        <span className="small muted">About 3 minutes</span>
      </div>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} aria-label="Survey progress">
        <div style={{ width: `${progress}%` }} />
      </div>

      <div className="card q-card" key={step} style={{ marginTop: 22 }}>
        {step === -1 ? (
          <>
            <h2 ref={headingRef} tabIndex={-1} style={{ fontSize: "1.9rem" }}>First, where are you?</h2>
            <p className="muted">So we can show prices in the right currency and plan delivery.</p>
            <div className="field">
              <label htmlFor="sv-country" className="sr-only">Country</label>
              <select id="sv-country" className="select" value={country} onChange={(e) => setCountry(e.target.value)}>
                {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </>
        ) : q ? (
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend style={{ padding: 0 }}>
              <h2 ref={headingRef} tabIndex={-1} style={{ fontSize: "1.75rem", marginBottom: 8 }}>{q.prompt}</h2>
            </legend>
            {q.help && <p className="muted small">{q.help}</p>}
            {!q.required && <p className="small muted" style={{ marginTop: -4 }}>Optional</p>}
            <QuestionInput q={q} value={answers[q.id]} other={answers[`${q.id}__other`] as string | undefined} price={prices[q.id]} currency={currency} edition={editions.find((e) => e.id === q.edition)} onSet={set} onToggle={toggle} />
          </fieldset>
        ) : null}

        {error && <div className="alert alert-error" role="alert" style={{ marginTop: 18 }}>{error}</div>}

        <div className="q-nav">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep(step - 1)} disabled={step === -1}>Back</button>
          <div className="row">
            {q && !q.required && <button type="button" className="btn btn-sm" style={{ background: "transparent" }} onClick={skip}>Skip</button>}
            <button type="button" className="btn btn-primary" onClick={next} disabled={state === "sending"}>
              {state === "sending" ? "Sending…" : step === questions.length - 1 ? "Submit my answers" : "Next"}
            </button>
          </div>
        </div>
      </div>
      <p className="small muted center" style={{ marginTop: 16 }}>
        Anonymous unless you choose to join early access afterwards. <Link href="/privacy">Privacy</Link>
      </p>
    </div>
  );
}

function QuestionInput({ q, value, other, price, currency, edition, onSet, onToggle }: {
  q: Question; value: unknown; other?: string; price?: number; currency: "GHS" | "USD"; edition?: Edition;
  onSet: (id: string, v: unknown) => void; onToggle: (id: string, opt: string) => void;
}) {
  const name = `q-${q.id}`;
  switch (q.type) {
    case "single":
    case "price-range": {
      const opts = q.type === "price-range" ? q.ranges?.[currency] || [] : q.options || [];
      return (
        <div className="choices">
          {opts.map((o) => (
            <label key={o} className="choice">
              <input type="radio" name={name} checked={value === o} onChange={() => onSet(q.id, o)} />
              <span className="mark" aria-hidden="true" />
              {o}
            </label>
          ))}
        </div>
      );
    }
    case "multi": {
      const arr = (value as string[]) || [];
      return (
        <div className="choices">
          {(q.options || []).map((o) => (
            <label key={o} className="choice multi">
              <input type="checkbox" name={name} checked={arr.includes(o)} onChange={() => onToggle(q.id, o)} />
              <span className="mark" aria-hidden="true" />
              {o}
            </label>
          ))}
          {q.allowOther && (
            <div className="field" style={{ marginTop: 6 }}>
              <label htmlFor={`${name}-other`} className="small">Something else?</label>
              <input id={`${name}-other`} className="input" value={other || ""} maxLength={300} onChange={(e) => onSet(`${q.id}__other`, e.target.value)} />
            </div>
          )}
        </div>
      );
    }
    case "scale":
      return (
        <>
          <div className="scale choices">
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className="choice">
                <input type="radio" name={name} checked={value === n} onChange={() => onSet(q.id, n)} aria-label={`${n} of 5`} />
                <span className="mark" aria-hidden="true" />
                {n}
              </label>
            ))}
          </div>
          <div className="scale-labels" aria-hidden="true"><span>{q.scaleLabels?.[0]}</span><span>{q.scaleLabels?.[1]}</span></div>
        </>
      );
    case "text":
      return <textarea className="textarea" aria-label={q.prompt} value={(value as string) || ""} maxLength={2000} onChange={(e) => onSet(q.id, e.target.value)} placeholder="Write as much or as little as you like…" />;
    case "price-test": {
      if (!price || !edition) return null;
      const v = value as { answer?: string } | undefined;
      return (
        <div>
          <div className="callout" style={{ marginTop: 6 }}>
            <strong>{edition.name}</strong>
            <p className="small muted" style={{ margin: "4px 0 0" }}>{edition.summary}</p>
            <div className="price-tag">{money(price, currency)}</div>
            <p className="small muted" style={{ margin: 0 }}>Hypothetical price for research. Nothing is for sale yet.</p>
          </div>
          <div className="choices">
            {(q.options || []).map((o) => (
              <label key={o} className="choice">
                <input type="radio" name={name} checked={v?.answer === o} onChange={() => onSet(q.id, { price, answer: o })} />
                <span className="mark" aria-hidden="true" />
                {o}
              </label>
            ))}
          </div>
        </div>
      );
    }
  }
}
