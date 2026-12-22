"use client";

import { useActionState, useEffect, useState } from "react";
import { saveContentAction, type ContentResult } from "../actions";

/* ---------- Plain-language labels for the content fields ---------- */
const LABELS: Record<string, string> = {
  brandName: "Brand name",
  tagline: "Tagline",
  philosophy: "Main message",
  journalYear: "Journal year",
  contactEmail: "Contact email",
  whatsapp: "WhatsApp number",
  location: "Location",
  socials: "Social media links",
  label: "Name",
  url: "Link",
  launchIncentive: "Early-access offer",
  siteUrl: "Website address",
  id: "Code",
  title: "Title",
  description: "Description",
  status: "Status",
  name: "Name",
  summary: "Short summary",
  includes: "What's included",
  pricePoints: "Survey test prices",
  confirmedPrice: "Final price",
  GHS: "Cedis (GH₵)",
  USD: "Dollars ($)",
  type: "Question type",
  prompt: "Question",
  help: "Helper text",
  options: "Answer choices",
  ranges: "Price ranges",
  edition: "Edition being priced",
  required: "Must answer",
  allowOther: "Allow an “Other” answer",
  scaleLabels: "Scale labels (low, high)",
  q: "Question",
  a: "Answer",
  active: "Running now",
  variants: "Versions",
};

const HINTS: Record<string, string> = {
  id: "Set automatically.",
  confirmedPrice: "Leave empty while you're still testing.",
  pricePoints: "Each visitor sees one of these at random.",
  active: "Run one test at a time.",
  siteUrl: "Used in links and emails.",
};

const CHOICES: Record<string, { value: string; label: string }[]> = {
  status: [
    { value: "confirmed", label: "Confirmed" },
    { value: "in-development", label: "In development" },
    { value: "concept", label: "Idea for later" },
  ],
  type: [
    { value: "single", label: "Pick one answer" },
    { value: "multi", label: "Pick several answers" },
    { value: "scale", label: "Rate 1 to 5" },
    { value: "text", label: "Written answer" },
    { value: "price-test", label: "Price test" },
    { value: "price-range", label: "Price range" },
  ],
};

const LONG = new Set(["description", "summary", "a", "philosophy", "launchIncentive", "help", "tagline", "prompt"]);

const human = (k: string) => LABELS[k] ?? k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());

type J = null | boolean | number | string | J[] | { [k: string]: J };
const isObj = (v: J): v is { [k: string]: J } => !!v && typeof v === "object" && !Array.isArray(v);

/** A blank item shaped like the existing ones, for "Add". */
function blankLike(sample: J): J {
  if (Array.isArray(sample)) return [];
  if (isObj(sample)) {
    const o: { [k: string]: J } = {};
    for (const [k, v] of Object.entries(sample)) o[k] = k === "id" ? `new-${Date.now().toString(36)}` : blankLike(v);
    if ("status" in o) o.status = "concept";
    if ("type" in o) o.type = "single";
    return o;
  }
  if (typeof sample === "number") return 0;
  if (typeof sample === "boolean") return false;
  if (sample === null) return null;
  return "";
}

const itemTitle = (v: J, i: number) =>
  isObj(v) ? String(v.title || v.name || v.prompt || v.q || v.label || v.description || v.id || `Item ${i + 1}`) : `Item ${i + 1}`;

function Field({ k, v, onChange }: { k: string; v: J; onChange: (v: J) => void }) {
  const label = human(k);
  const hint = HINTS[k];

  if (k === "id")
    return (
      <label className="ce-field ce-id">
        <span className="ce-label">{label}</span>
        <input className="input" value={String(v ?? "")} readOnly tabIndex={-1} />
        <span className="ce-hint">{hint}</span>
      </label>
    );

  if (typeof v === "boolean")
    return (
      <label className="ce-switch">
        <input type="checkbox" checked={v} onChange={(e) => onChange(e.target.checked)} />
        <span><b>{label}</b>{hint && <span className="ce-hint"> · {hint}</span>}</span>
      </label>
    );

  if (CHOICES[k] && typeof v === "string")
    return (
      <label className="ce-field">
        <span className="ce-label">{label}</span>
        <select className="select" value={v} onChange={(e) => onChange(e.target.value)}>
          {CHOICES[k].map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          {!CHOICES[k].some((c) => c.value === v) && <option value={v}>{v}</option>}
        </select>
      </label>
    );

  if (typeof v === "number" || v === null)
    return (
      <label className="ce-field ce-num">
        <span className="ce-label">{label}</span>
        <input
          className="input"
          type="number"
          inputMode="decimal"
          value={v === null ? "" : v}
          placeholder="Not set"
          onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
        />
        {hint && <span className="ce-hint">{hint}</span>}
      </label>
    );

  if (typeof v === "string") {
    const long = LONG.has(k) || v.length > 70;
    return (
      <label className="ce-field">
        <span className="ce-label">{label}</span>
        {long ? (
          <textarea className="textarea" rows={Math.min(6, Math.max(2, Math.ceil(v.length / 60)))} value={v} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <input className="input" value={v} onChange={(e) => onChange(e.target.value)} />
        )}
        {hint && <span className="ce-hint">{hint}</span>}
      </label>
    );
  }

  if (Array.isArray(v)) return <ListField k={k} v={v} onChange={onChange} />;

  return (
    <fieldset className="ce-group">
      <legend>{label}</legend>
      {hint && <p className="ce-hint" style={{ margin: "0 0 8px" }}>{hint}</p>}
      <div className="ce-grid">
        {Object.entries(v).map(([ck, cv]) => (
          <Field key={ck} k={ck} v={cv} onChange={(nv) => onChange({ ...v, [ck]: nv })} />
        ))}
      </div>
    </fieldset>
  );
}

function move<T>(a: T[], i: number, d: number) {
  const b = a.slice();
  const j = i + d;
  if (j < 0 || j >= b.length) return b;
  [b[i], b[j]] = [b[j], b[i]];
  return b;
}

function ListField({ k, v, onChange, top = false }: { k: string; v: J[]; onChange: (v: J) => void; top?: boolean }) {
  const label = human(k);
  const objects = v.some(isObj);
  const add = () => onChange([...v, v.length ? blankLike(v[v.length - 1]) : ""]);

  if (!objects)
    return (
      <div className="ce-field">
        <span className="ce-label">{label}</span>
        {HINTS[k] && <span className="ce-hint">{HINTS[k]}</span>}
        <div className="ce-list">
          {v.map((item, i) => (
            <div key={i} className="ce-list-row">
              <input
                className="input"
                type={typeof item === "number" ? "number" : "text"}
                aria-label={`${label} ${i + 1}`}
                value={item === null ? "" : String(item)}
                onChange={(e) => onChange(v.map((x, j) => (j === i ? (typeof item === "number" ? Number(e.target.value) : e.target.value) : x)))}
              />
              <button type="button" className="ce-icon" aria-label={`Remove ${label} ${i + 1}`} onClick={() => onChange(v.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
          <button type="button" className="pill ce-add" onClick={add}>+ Add</button>
        </div>
      </div>
    );

  return (
    <div className={top ? "ce-items top" : "ce-items"}>
      {!top && <span className="ce-label">{label}</span>}
      {v.map((item, i) => (
        <details key={i} className="ce-item" open={v.length <= 2}>
          <summary>
            <span className="ce-item-title">{itemTitle(item, i)}</span>
            {isObj(item) && typeof item.status === "string" && (
              <span className={`ce-badge s-${item.status}`}>{CHOICES.status.find((c) => c.value === item.status)?.label ?? item.status}</span>
            )}
            {isObj(item) && item.active === true && <span className="ce-badge s-confirmed">Running</span>}
          </summary>
          <div className="ce-item-body">
            {isObj(item) &&
              Object.entries(item).map(([ck, cv]) => (
                <Field key={ck} k={ck} v={cv} onChange={(nv) => onChange(v.map((x, j) => (j === i && isObj(x) ? { ...x, [ck]: nv } : x)))} />
              ))}
            <div className="ce-item-actions">
              <button type="button" className="pill" disabled={i === 0} onClick={() => onChange(move(v, i, -1))}>↑ Up</button>
              <button type="button" className="pill" disabled={i === v.length - 1} onClick={() => onChange(move(v, i, 1))}>↓ Down</button>
              <button type="button" className="pill danger" onClick={() => confirm(`Remove “${itemTitle(item, i)}”?`) && onChange(v.filter((_, j) => j !== i))}>
                Remove
              </button>
            </div>
          </div>
        </details>
      ))}
      <button type="button" className="pill primary ce-add" onClick={add}>+ Add new</button>
    </div>
  );
}

const pretty = (s: string) => JSON.stringify(JSON.parse(s), null, 2);

export default function ContentEditor({ section, initial }: { section: string; initial: string }) {
  const [state, action, pending] = useActionState<ContentResult | null, FormData>(saveContentAction, null);
  const [saved, setSaved] = useState(() => pretty(initial));
  const [data, setData] = useState<J>(() => JSON.parse(initial));
  const [code, setCode] = useState<string | null>(null); // the advanced code view, when open

  // fresh content from the server (after a save or "Restore original")
  useEffect(() => {
    setSaved(pretty(initial));
    setData(JSON.parse(initial));
    setCode(null);
  }, [initial]);

  let codeError: string | null = null;
  if (code !== null) {
    try {
      JSON.parse(code);
    } catch (e) {
      codeError = (e as Error).message;
    }
  }
  const current = code !== null && !codeError ? pretty(code) : JSON.stringify(data, null, 2);
  const changed = current !== saved;

  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  const toggleCode = () => {
    if (code === null) setCode(JSON.stringify(data, null, 2));
    else {
      if (!codeError) setData(JSON.parse(code));
      setCode(null);
    }
  };

  return (
    <form action={action} className="ce">
      <input type="hidden" name="key" value={section} />
      <input type="hidden" name="value" value={current} />

      {code === null ? (
        Array.isArray(data) ? (
          <ListField k={section} v={data} onChange={setData} top />
        ) : isObj(data) ? (
          <div className="ce-grid">
            {Object.entries(data).map(([k, v]) => (
              <Field key={k} k={k} v={v} onChange={(nv) => setData({ ...data, [k]: nv })} />
            ))}
          </div>
        ) : null
      ) : (
        <>
          <textarea className="editor" value={code} onChange={(e) => setCode(e.target.value)} spellCheck={false} aria-label={`${section} content (code)`} />
          {codeError && <div className="alert alert-error">Not valid yet: {codeError}</div>}
        </>
      )}

      {state && !state.ok && <div className="alert alert-error" role="alert">{state.message}</div>}
      <div className={`save-bar${changed ? " dirty" : ""}`}>
        <span className="small">{pending ? "Saving…" : changed ? <b>Unsaved changes</b> : state?.ok ? `✓ ${state.message}` : "All saved"}</span>
        <span className="row" style={{ gap: 8 }}>
          {changed && !pending && (
            <button type="button" className="pill" onClick={() => { setData(JSON.parse(saved)); setCode(null); }}>Undo</button>
          )}
          <button className="pill primary" disabled={pending || !changed || !!codeError}>{pending ? "Saving…" : "Save"}</button>
        </span>
      </div>

      <div className="row ce-footer">
        <button type="button" className="link-btn small" onClick={toggleCode} disabled={!!codeError}>
          {code === null ? "Advanced: edit as code" : "Back to the simple form"}
        </button>
        <button
          className="link-btn small"
          name="intent"
          value="1"
          disabled={pending}
          onClick={(e) => { if (!confirm("Put this section back to the original text? Your changes here will be lost.")) e.preventDefault(); }}
        >
          Restore original
        </button>
      </div>
    </form>
  );
}
