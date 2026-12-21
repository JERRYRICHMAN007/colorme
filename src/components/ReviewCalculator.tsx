"use client";

import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";

const AREAS = ["Finances", "Spirituality", "Relationships", "Career", "Business", "Academic & personal development"];

/** Interactive demo of the year-end achievement tracker: % from the customer's own target, not a guess. */
export default function ReviewCalculator() {
  const [area, setArea] = useState(AREAS[0]);
  const [goal, setGoal] = useState("Save GH₵20,000");
  const [target, setTarget] = useState("20000");
  const [achieved, setAchieved] = useState("13000");
  const tracked = useRef(false);

  const t = parseFloat(target.replace(/,/g, ""));
  const a = parseFloat(achieved.replace(/,/g, ""));
  const valid = t > 0 && a >= 0;
  const pct = valid ? Math.round((a / t) * 100) : 0;
  const shown = Math.min(100, Math.max(0, pct));

  useEffect(() => {
    if (tracked.current) return;
    if (target !== "20000" || achieved !== "13000") {
      tracked.current = true;
      track("review_calculator_used", { area });
    }
  }, [target, achieved, area]);

  const message =
    !valid ? "Enter your target and what you actually achieved." :
    pct >= 100 ? "Goal reached, and then some. Write down what made it work." :
    pct >= 75 ? "So close. What would have closed the gap?" :
    pct >= 50 ? "Real progress. Your lessons-learned box will matter most here." :
    pct > 0 ? "A start is a start. Be honest about what got in the way." :
    "Not this year. Write what you'll do differently in 2028.";

  return (
    <div className="card calc">
      <div className="stack">
        <div className="field">
          <label htmlFor="rc-area">Life area</label>
          <select id="rc-area" className="select" value={area} onChange={(e) => setArea(e.target.value)}>
            {AREAS.map((x) => <option key={x}>{x}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="rc-goal">What I planned to achieve</label>
          <input id="rc-goal" className="input" value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={80} />
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="rc-target">My target</label>
            <input id="rc-target" className="input" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="rc-achieved">What I achieved</label>
            <input id="rc-achieved" className="input" inputMode="decimal" value={achieved} onChange={(e) => setAchieved(e.target.value)} />
          </div>
        </div>
        <p className="small muted">Works for anything you can count: cedis saved, books read, clients won, courses completed.</p>
      </div>
      <div>
        <div className="ring" style={{ ["--p" as string]: shown }} role="img" aria-label={`${pct} percent of goal completed`}>
          <div className="ring-inner">
            <strong>{valid ? pct : "–"}%</strong>
            <span className="small muted">{area}</span>
          </div>
        </div>
        <div style={{ marginTop: 24 }}>
          <div className="bar-track" aria-hidden="true"><div style={{ width: `${shown}%` }} /></div>
          <div className="ticks" aria-hidden="true"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
        </div>
        <p className="center" style={{ marginTop: 16, fontStyle: "italic" }} aria-live="polite">{message}</p>
      </div>
    </div>
  );
}
