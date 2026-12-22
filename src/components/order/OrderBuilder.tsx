"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { MONTH_NAMES, THEMES, themeById } from "@/content/themes";
import { loadLocalImage, sketchToDataUrl } from "@/lib/sketch";
import { preparePortrait, warmUpPortraits } from "@/lib/portrait";
import { track, visitorId } from "@/lib/track";
import {
  EMPTY_DETAILS,
  EXTRA_PAGES,
  LIMITS,
  MAX_PHOTOS,
  MAX_PHOTO_BYTES,
  coupleNames,
  ghs,
  pageCount,
  quote,
  type OrderDetails,
  type OrderKind,
  type Person,
  type Pricing,
} from "@/lib/orders";
import { buildPages } from "../builder/BuiltJournal";
import { orderDesign, orderPhotos, orderStory } from "./orderJournal";
import PageViewer from "./PageViewer";
import DateSelect from "./DateSelect";
import MicButton from "./MicButton";
import "../builder/builder.css";
import "./order.css";

const STORE = "cm_order";
const STEPS = ["Journal type", "Photos", "Your story", "Design & printing", "Review & submit"];

type Shot = {
  id: string;
  name: string;
  original: string;
  sketch: string;
  blob: Blob;
  person: Person;
  img: HTMLImageElement;
  portrait: HTMLCanvasElement;
  /** AI colouring portrait made on the server, used instead of the quick sketch */
  ai?: string;
  aiId?: string;
  aiState?: "busy" | "error";
  /** face area too small in the photo for a good likeness */
  small?: boolean;
  aiError?: string;
};
type Contact = { name: string; email: string; phone: string; city: string; address: string; gps: string; delivery: "delivery" | "pickup" };
/** The signed-in customer's saved details (prefill the order; the email can't be changed here). */
export type AccountDetails = { name: string; email: string; phone: string; city: string; address: string; gps: string };

/** Resize in the browser so each upload is small enough to send (and fast on mobile data). */
async function toUploadBlob(img: HTMLImageElement, max = 2200): Promise<Blob> {
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d")!.drawImage(img, 0, 0, w, h);
  for (const q of [0.9, 0.8, 0.7]) {
    const b = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
    if (b && b.size <= MAX_PHOTO_BYTES) return b;
  }
  throw new Error("That photo is too large, even after resizing.");
}

export default function OrderBuilder({ pricing, account = null }: { pricing: Pricing; account?: AccountDetails | null }) {
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<OrderKind | null>(null);
  const [d, setD] = useState<OrderDetails>(EMPTY_DETAILS);
  const [shots, setShots] = useState<Shot[]>([]);
  const [consent, setConsent] = useState(false);
  const [pencils, setPencils] = useState(true);
  const [qty, setQty] = useState(1);
  const signedIn = useRef(!!account);
  const [contact, setContact] = useState<Contact>({
    name: account?.name || "",
    email: account?.email || "",
    phone: account?.phone || "",
    city: account?.city || "",
    address: account?.address || "",
    gps: account?.gps || "",
    delivery: "delivery",
  });
  const [terms, setTerms] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [coloured, setColoured] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [done, setDone] = useState<{ ref: string; statusUrl: string } | null>(null);
  const loaded = useRef(false);
  const topRef = useRef<HTMLDivElement>(null);
  const shotsRef = useRef(shots);
  shotsRef.current = shots;
  const renderedAt = useRef(Date.now());

  // Restore typed text (never photos) from this device.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.kind) setKind(s.kind);
        if (s.d) setD({ ...EMPTY_DETAILS, ...s.d });
        if (s.contact) setContact((c) => (signedIn.current ? { ...c, delivery: s.contact.delivery || c.delivery } : { ...c, ...s.contact }));
        if (typeof s.pencils === "boolean") setPencils(s.pencils);
        if (s.qty) setQty(s.qty);
      }
    } catch {}
    loaded.current = true;
    return () => shotsRef.current.forEach((s) => URL.revokeObjectURL(s.original));
  }, []);
  useEffect(() => {
    if (!loaded.current || done) return;
    try {
      localStorage.setItem(STORE, JSON.stringify({ kind, d, contact, pencils, qty }));
    } catch {}
  }, [kind, d, contact, pencils, qty, done]);

  // Re-draw sketches when the sketch style changes.
  useEffect(() => {
    if (!shotsRef.current.length) return;
    setShots((prev) => prev.map((s) => ({ ...s, sketch: s.ai || sketchToDataUrl(s.portrait, d.style, 4, 3) })));
  }, [d.style]);

  const max = kind ? MAX_PHOTOS[kind] : 12;

  /** Turns one photo into an AI colouring portrait (server, free daily allowance). */
  async function makeAi(id: string) {
    const shot = shotsRef.current.find((x) => x.id === id);
    if (!shot || shot.aiState === "busy") return true;
    const patch = (p: Partial<Shot>) => setShots((prev) => prev.map((x) => (x.id === id ? { ...x, ...p } : x)));
    patch({ aiState: "busy", aiError: undefined });
    try {
      const { canvas } = await preparePortrait(shot.img, 1024, { levels: false, matte: false });
      const r = await fetch("/api/art-preview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image: canvas.toDataURL("image/jpeg", 0.9), people: kind === "couple" && shot.person === "both" ? "two" : "one" }),
      });
      const j = await r.json().catch(() => ({ ok: false, error: "Something went wrong. Please try again." }));
      if (!j.ok) {
        patch({ aiState: "error", aiError: j.error });
        return r.status !== 429; // stop "make all" once the day's limit is reached
      }
      patch({ ai: j.image, aiId: j.id, sketch: j.image, aiState: undefined });
      track("ai_portrait", { kind });
      return true;
    } catch {
      patch({ aiState: "error", aiError: "Couldn't reach the server. Check your connection and try again." });
      return true;
    }
  }
  async function makeAllAi() {
    for (const sh of shotsRef.current.filter((x) => !x.ai)) {
      const cont = await makeAi(sh.id);
      if (!cont) break;
    }
  }
  useEffect(() => {
    if (step === 1) warmUpPortraits();
  }, [step]);
  const set = (patch: Partial<OrderDetails>) => setD((p) => ({ ...p, ...patch }));
  /** Adds spoken text to a story box (keeps what's already there, respects the length limit). */
  const appendText = (key: keyof OrderDetails, text: string) =>
    setD((p) => {
      const cur = String(p[key] ?? "");
      const joined = cur ? `${cur.replace(/\s+$/, "")}${/[.!?]$/.test(cur.trim()) ? " " : cur.trim() ? ". " : ""}${text}` : text;
      const tidy = joined.charAt(0).toUpperCase() + joined.slice(1);
      return { ...p, [key]: tidy.slice(0, LIMITS[key] || 1500) };
    });
  const thisYear = new Date().getFullYear();
  const pages = pageCount(d.extras);
  const q = quote(pricing, { pencils, quantity: qty, pages });

  const journal = useMemo(() => {
    const k = kind || "individual";
    const design = orderDesign(k, d);
    return buildPages(design, themeById(d.theme), orderPhotos(shots.map((s) => ({ src: s.sketch, person: s.person }))), coloured, {
      extras: d.extras,
      story: orderStory(k, d),
    });
  }, [kind, d, shots, coloured]);

  function chooseKind(k: OrderKind) {
    setKind(k);
    track("order_type", { kind: k });
    setD((p) => ({ ...p, theme: k === "couple" && p.theme === "bloom" ? "love" : k === "individual" && p.theme === "love" ? "bloom" : p.theme }));
    if (shots.length > MAX_PHOTOS[k]) {
      shots.slice(MAX_PHOTOS[k]).forEach((s) => URL.revokeObjectURL(s.original));
      setShots(shots.slice(0, MAX_PHOTOS[k]));
    }
    setError(null);
    setStep(1);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function addFiles(list: FileList | File[] | null) {
    if (!list || !consent) return;
    setError(null);
    const files = Array.from(list).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name));
    const room = max - shots.length;
    if (room <= 0) return setError(`You've added the maximum of ${max} photos. Remove one to add another.`);
    setBusy(true);
    const added: Shot[] = [];
    let failed = 0;
    for (const f of files.slice(0, room)) {
      try {
        const { img, url } = await loadLocalImage(f);
        const blob = await toUploadBlob(img);
        const { canvas: portrait, sourceHeight } = await preparePortrait(img, 900);
        added.push({
          id: Math.random().toString(36).slice(2),
          name: f.name,
          original: url,
          sketch: sketchToDataUrl(portrait, d.style, 4, 3),
          blob,
          img,
          portrait,
          small: sourceHeight < 420,
          person: kind === "couple" ? "both" : "me",
        });
      } catch {
        failed++;
      }
    }
    setShots((prev) => [...prev, ...added]);
    setBusy(false);
    const msgs = [];
    if (files.length > room) msgs.push(`Only ${room} more photo${room === 1 ? "" : "s"} could be added (maximum ${max}).`);
    if (failed) msgs.push(`${failed} file${failed === 1 ? "" : "s"} couldn't be opened. Please use JPG or PNG photos (iPhone: set Camera > Formats to "Most Compatible").`);
    if (msgs.length) setError(msgs.join(" "));
    if (added.length) track("order_photo", { count: shots.length + added.length });
  }

  function removeShot(id: string) {
    setShots((prev) => {
      const s = prev.find((x) => x.id === id);
      if (s) URL.revokeObjectURL(s.original);
      return prev.filter((x) => x.id !== id);
    });
  }
  function move(id: string, dir: -1 | 1) {
    setShots((prev) => {
      const i = prev.findIndex((x) => x.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDrag(false);
    if (!consent) return setError("Please tick the permission box first.");
    addFiles(e.dataTransfer.files);
  }

  /* ---------- validation per step ---------- */
  function problem(s: number): string | null {
    if (s >= 1 && !kind) return "Choose an individual or couple journal first.";
    if (s >= 2 && shots.length === 0) return "Add at least one photo.";
    if (s >= 3) {
      if (kind === "individual" && !d.name.trim()) return "Add the name for your journal.";
      if (kind === "couple" && (!d.hisName.trim() || !d.herName.trim())) return "Add both of your names.";
    }
    return null;
  }

  function go(n: number) {
    const target = Math.max(0, Math.min(STEPS.length - 1, n));
    for (let s = 1; s <= target; s++) {
      const p = problem(s);
      if (p) {
        setError(p);
        setStep(s - 1);
        return;
      }
    }
    setError(null);
    setStep(target);
    if (target === 4) track("order_review", { kind, photos: shots.length, pages });
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function submit() {
    setError(null);
    if (!contact.name.trim() || !contact.email.trim() || !contact.phone.trim()) return setError("Please fill in your name, email and phone number.");
    if (contact.delivery === "delivery" && !contact.address.trim()) return setError("Please add a delivery address or nearest landmark so we can bring your journal to you.");
    if (!terms) return setError("Please agree to the photo policy and terms to continue.");
    setBusy(true);
    try {
      setProgress("Saving your details…");
      const r = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind,
          details: d,
          contact,
          pencils,
          quantity: qty,
          photoCount: shots.length,
          photoConsent: consent,
          termsConsent: terms,
          marketingConsent: marketing,
          visitor: visitorId(),
          website: "",
          _t: renderedAt.current,
        }),
      });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || "Something went wrong.");
      const { ref, token } = j as { ref: string; token: string };
      for (let i = 0; i < shots.length; i++) {
        setProgress(`Uploading photo ${i + 1} of ${shots.length}…`);
        const fd = new FormData();
        fd.set("token", token);
        fd.set("position", String(i));
        fd.set("person", shots[i].person);
        fd.set("file", new File([shots[i].blob], `photo-${i + 1}.jpg`, { type: "image/jpeg" }));
        if (shots[i].aiId) fd.set("artPreview", shots[i].aiId!);
        let ok = false;
        for (let attempt = 0; attempt < 3 && !ok; attempt++) {
          const u = await fetch(`/api/orders/${ref}/photos`, { method: "POST", body: fd }).catch(() => null);
          const uj = u ? await u.json().catch(() => null) : null;
          if (uj?.ok) ok = true;
          else if (attempt === 2) throw new Error(uj?.error || `Photo ${i + 1} didn't upload. Check your connection and try again.`);
        }
      }
      setProgress("Sending your order…");
      const s = await fetch(`/api/orders/${ref}/submit`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) });
      const sj = await s.json();
      if (!sj.ok) throw new Error(sj.error || "Your order couldn't be submitted.");
      track("order_submit", { kind, photos: shots.length, pages, quantity: qty, pencils });
      localStorage.removeItem(STORE);
      setDone({ ref, statusUrl: sj.statusUrl });
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  /* ---------- done ---------- */
  if (done) {
    return (
      <div className="od glass od-done" ref={topRef}>
        <div className="od-done-badge" aria-hidden="true">✓</div>
        <h2>Your journal order is in!</h2>
        <p className="lead">
          Order <b>{done.ref}</b>. We&apos;ve emailed a copy to <b>{contact.email}</b>.
        </p>
        <ol className="od-next">
          <li><b>We review</b> your photos and story, usually within 2 working days.</li>
          <li><b>We confirm</b> by email: accepted (with the final price and how to pay) or what needs changing.</li>
          <li><b>We finish the artwork and print</b> your journal on quality paper, then {contact.delivery === "pickup" ? "let you know when it's ready to pick up" : "deliver it to you"}. You receive the printed journal, not a file.</li>
        </ol>
        <p className="small muted">Nothing has been charged. You pay only after we accept your order.</p>
        <div className="row" style={{ justifyContent: "center" }}>
          <a className="btn btn-primary" href={done.statusUrl}>Track my order</a>
          <Link className="btn btn-ghost" href="/">Back to home</Link>
        </div>
      </div>
    );
  }

  /* ---------- panels ---------- */

  const typePanel = (
    <div className="od-types">
      {(
        [
          { id: "individual", title: "Personalised Individual Journal", img: "/images/samples/june.webp", points: ["For one person", `Up to ${MAX_PHOTOS.individual} photos`, "Your story, goals and memories"] },
          { id: "couple", title: "Personalised Couple Journal", img: "/images/love-journal-cover.webp", points: ["For the two of you", `Up to ${MAX_PHOTOS.couple} photos of you both`, "Your love story and shared goals"] },
        ] as const
      ).map((o) => (
        <button key={o.id} type="button" className="od-type glass" aria-pressed={kind === o.id} onClick={() => chooseKind(o.id)}>
          <span className="od-type-img"><img src={o.img} alt="" /></span>
          <span className="od-type-body">
            <b>{o.title}</b>
            <ul>{o.points.map((p) => <li key={p}>{p}</li>)}</ul>
            <span className="od-type-price">from {ghs(Math.min(pricing.promo.active ? pricing.promo.withoutPencils : Infinity, pricing.withoutPencils.multi))} per journal</span>
            <span className="btn btn-primary btn-sm">{kind === o.id ? "Selected · continue" : "Choose this journal"}</span>
          </span>
        </button>
      ))}
    </div>
  );

  const personOptions: { id: Person; label: string }[] =
    kind === "couple" ? [{ id: "him", label: d.hisName.trim() || "Him" }, { id: "her", label: d.herName.trim() || "Her" }, { id: "both", label: "Both of us" }] : [];

  const photosPanel = (
    <div className="bd-panel glass">
      <h2 className="bd-h">Upload your photos</h2>
      <p className="muted">
        {kind === "couple"
          ? `Add up to ${max} photos of the two of you: together, or one of each of you. A photo of you both goes on the cover.`
          : `Add up to ${max} photos of yourself. The first goes on the cover, and each month gets its own portrait.`}{" "}
        Clear, well-lit photos where the face is easy to see work best.
      </p>
      <label className="check od-consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>
          These are photos of {kind === "couple" ? "us" : "me"}, or I have permission from everyone in them. I agree that Color Me stores them securely to make my
          journal and deletes them after my order is complete. <Link href="/photo-policy">Photo policy</Link>
        </span>
      </label>
      <label
        className={`od-drop${drag ? " drag" : ""}${consent ? "" : " off"}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={onDrop}
      >
        <input type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple className="sr-only" disabled={!consent || busy} onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
        <span className="od-drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="34" height="34"><path d="M12 16V4m0 0l-5 5m5-5l5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
        <b>{consent ? (busy ? "Preparing your photos…" : "Tap to choose photos, or drag them here") : "Tick the box above to upload"}</b>
        <span className="small">JPG, PNG or WebP · {shots.length} of {max} added</span>
        <span className="od-meter" aria-hidden="true"><i style={{ width: `${(shots.length / max) * 100}%` }} /></span>
      </label>

      {shots.length > 0 && (
        <>
          <div className="od-shots-head">
            <b>Your photos</b>
            <span className="segmented sm" role="group" aria-label="Show">
              <button type="button" aria-pressed={!showOriginal} onClick={() => setShowOriginal(false)}>Portrait</button>
              <button type="button" aria-pressed={showOriginal} onClick={() => setShowOriginal(true)}>Original</button>
            </span>
          </div>
          {shots.some((x) => !x.ai) && shots.length > 1 && (
            <button type="button" className="btn btn-ghost btn-sm od-ai-all" onClick={makeAllAi} disabled={shots.some((x) => x.aiState === "busy")}>
              ✨ Make AI portraits for all photos
            </button>
          )}
          <ol className="od-shots">
            {shots.map((s, i) => (
              <li key={s.id} className="od-shot">
                <div className="od-shot-img">
                  <img src={showOriginal ? s.original : s.sketch} alt={`Photo ${i + 1}`} />
                  <span className="od-shot-n">{i === 0 || (kind === "couple" && s.person === "both" && shots.findIndex((x) => x.person === "both") === i) ? "Cover" : `#${i + 1}`}</span>
                  <button type="button" className="od-x" onClick={() => removeShot(s.id)} aria-label={`Remove photo ${i + 1}`}>×</button>
                  {s.aiState === "busy" && <span className="od-ai-busy" role="status"><i />Drawing…</span>}
                  {s.ai && !s.aiState && <span className="od-ai-tag">AI</span>}
                </div>
                {!s.ai ? (
                  <button type="button" className="od-ai-btn" onClick={() => makeAi(s.id)} disabled={s.aiState === "busy"}>
                    {s.aiState === "busy" ? "Drawing… (about 10 s)" : "✨ AI portrait"}
                  </button>
                ) : (
                  <span className="od-ai-done">
                    ✓ AI portrait ·{" "}
                    <button type="button" className="link-btn" onClick={() => makeAi(s.id)} disabled={s.aiState === "busy"}>
                      {s.aiState === "busy" ? "drawing…" : "try again"}
                    </button>
                  </span>
                )}
                {s.small && <span className="od-ai-tip">Face looks small. A closer photo gives a better likeness.</span>}
                {s.aiState === "error" && <span className="od-ai-err" role="alert">{s.aiError}</span>}
                {kind === "couple" && (
                  <select className="select sm" value={s.person} onChange={(e) => setShots((p) => p.map((x) => (x.id === s.id ? { ...x, person: e.target.value as Person } : x)))} aria-label={`Who is in photo ${i + 1}`}>
                    {personOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                  </select>
                )}
                <div className="od-shot-move">
                  <button type="button" onClick={() => move(s.id, -1)} disabled={i === 0} aria-label="Move earlier">←</button>
                  <button type="button" onClick={() => move(s.id, 1)} disabled={i === shots.length - 1} aria-label="Move later">→</button>
                </div>
              </li>
            ))}
          </ol>
          <p className="small muted">
            {kind === "couple"
              ? "The 12 months cycle through your photos in this order."
              : shots.length < 12
                ? `With ${shots.length} photo${shots.length === 1 ? "" : "s"}, the 12 months cycle through them. Add up to 12 for a different portrait every month.`
                : "Every month has its own portrait."}{" "}
            Tap <b>✨ AI portrait</b> to see your photo drawn as a colouring portrait. We check every portrait before printing.
          </p>
        </>
      )}
    </div>
  );

  const field = (key: keyof OrderDetails, label: string, opts: { rows?: number; placeholder?: string; hint?: string; type?: string } = {}) => {
    const v = String(d[key] ?? "");
    const lim = LIMITS[key];
    const id = `od-${key}`;
    return (
      <div className="field">
        {opts.rows ? (
          <div className="label-row">
            <label htmlFor={id}>{label}</label>
            <MicButton label={label} onText={(t) => appendText(key, t)} />
          </div>
        ) : (
          <label htmlFor={id}>{label}</label>
        )}
        {opts.rows ? (
          <textarea id={id} className="textarea" rows={opts.rows} maxLength={lim} value={v} placeholder={opts.placeholder} onChange={(e) => set({ [key]: e.target.value } as Partial<OrderDetails>)} />
        ) : (
          <input id={id} className="input" type={opts.type || "text"} maxLength={lim} value={v} placeholder={opts.placeholder} onChange={(e) => set({ [key]: e.target.value } as Partial<OrderDetails>)} />
        )}
        {(opts.hint || (opts.rows && lim)) && (
          <span className="hint">
            {opts.hint}
            {opts.rows && lim ? ` ${v.length}/${lim}` : ""}
          </span>
        )}
      </div>
    );
  };

  const storyPanel = (
    <div className="bd-panel glass">
      <h2 className="bd-h">{kind === "couple" ? "Tell us about the two of you" : "Tell us about yourself"}</h2>
      <p className="muted">
        What you write here is printed on your {kind === "couple" ? "Our story" : "About me"} page and helps our designers personalise every page. Only the names are required. Don&apos;t feel like typing? Tap <b>Talk</b> and say it instead.
      </p>
      <div className="form-grid">
        {kind === "couple" ? (
          <>
            {field("hisName", "His name *", { placeholder: "Kwame" })}
            {field("herName", "Her name *", { placeholder: "Ama" })}
            <DateSelect id="od-anniversary" label="Anniversary or wedding date" value={d.anniversary} onChange={(v) => set({ anniversary: v })} fromYear={thisYear - 70} toYear={thisYear + 2} />
          </>
        ) : (
          <>
            {field("name", "Name on the journal *", { placeholder: "Akosua Mensah" })}
            <DateSelect id="od-birthday" label="Birthday (optional)" value={d.birthday} onChange={(v) => set({ birthday: v })} fromYear={thisYear - 100} toYear={thisYear} hint="We print the day and month only." />
          </>
        )}
        {field("title", "Journal title", { placeholder: kind === "couple" ? "Our Love Story" : "My Story" })}
        {field("word", "Word of the year", { placeholder: kind === "couple" ? "Together" : "Growth" })}
      </div>
      <div className="od-fields">
        {kind === "couple" ? (
          <>
            {field("howWeMet", "How did you meet?", { rows: 3, placeholder: "We met at a friend's wedding in Kumasi…" })}
            {field("about", "Your relationship and experiences together", { rows: 4, placeholder: "What makes us, us…" })}
            {field("goals", "Your goals as a couple", { rows: 3, placeholder: "Travel to Cape Coast, save for our home…" })}
            {field("memories", "Favourite memories", { rows: 3 })}
            {field("favourites", "Things you love (songs, places, scriptures)", { rows: 2 })}
          </>
        ) : (
          <>
            {field("about", "About you", { rows: 4, placeholder: "Who you are, what matters to you…" })}
            {field("experiences", "Experiences that shaped you", { rows: 3 })}
            {field("goals", "Your goals for the year", { rows: 3, placeholder: "Finish my degree, save GH₵5,000, run a 10K…" })}
            {field("memories", "Memories you want to keep", { rows: 3 })}
            {field("favourites", "Things you love (quotes, scriptures, hobbies)", { rows: 2 })}
          </>
        )}
        {field("instructions", "Special instructions for our designers", {
          rows: 3,
          placeholder: "Which photo for which month, colours you love, anything to avoid…",
          hint: "Only our team sees this; it isn't printed.",
        })}
      </div>
    </div>
  );

  const designPanel = (
    <div className="bd-panel glass">
      <h2 className="bd-h">Design & printing</h2>
      <h3 className="bd-h3">Design</h3>
      <div className="bd-themes">
        {THEMES.map((th) => (
          <button key={th.id} type="button" className="bd-theme" aria-pressed={d.theme === th.id} onClick={() => set({ theme: th.id })}>
            <span className="bd-swatch" aria-hidden="true">{[th.primary, th.accent, th.secondary, th.soft].map((c, i) => <i key={i} style={{ background: c }} />)}</span>
            <b>{th.name}</b>
            <span className="small muted">{th.best}</span>
          </button>
        ))}
      </div>
      <h3 className="bd-h3">Portrait style</h3>
      <div className="segmented" role="group" aria-label="Portrait style">
        <button type="button" aria-pressed={d.style === "lines"} onClick={() => set({ style: "lines" })}>Colouring lines</button>
        <button type="button" aria-pressed={d.style === "pencil"} onClick={() => set({ style: "pencil" })}>Pencil sketch</button>
      </div>
      <h3 className="bd-h3">Dates</h3>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="od-year">Year</label>
          <select id="od-year" className="select" value={d.dated ? d.year : "undated"} onChange={(e) => (e.target.value === "undated" ? set({ dated: false }) : set({ dated: true, year: +e.target.value }))}>
            {[2026, 2027, 2028].map((y) => <option key={y} value={y}>{y}</option>)}
            <option value="undated">Undated (start any time)</option>
          </select>
        </div>
        {d.dated && (
          <div className="field">
            <label htmlFor="od-start">First month</label>
            <select id="od-start" className="select" value={d.startMonth} onChange={(e) => set({ startMonth: +e.target.value })}>
              {MONTH_NAMES.map((m, i) => <option key={m} value={i}>{m}</option>)}
            </select>
          </div>
        )}
      </div>

      <h3 className="bd-h3">Pages</h3>
      <p className="small muted" style={{ marginTop: 0 }}>Standard journal: {pricing.standardPages} pages (front cover and 12 monthly pages). Add any of these:</p>
      <div className="od-extras">
        {EXTRA_PAGES.map((x) => (
          <label key={x.id} className="od-extra">
            <input type="checkbox" checked={d.extras.includes(x.id)} onChange={(e) => set({ extras: e.target.checked ? [...d.extras, x.id] : d.extras.filter((y) => y !== x.id) })} />
            <span>
              <b>{kind === "couple" ? x.couple : x.individual}</b>
              <span className="small muted">{x.note}</span>
            </span>
            <span className="od-extra-p">+1 page{pricing.extraPagePrice !== null ? ` · ${ghs(pricing.extraPagePrice)}` : ""}</span>
          </label>
        ))}
      </div>

      <h3 className="bd-h3">Printing</h3>
      <div className="od-print">
        {[true, false].map((p) => {
          const pq = quote(pricing, { pencils: p, quantity: qty, pages: pricing.standardPages });
          return (
            <button key={String(p)} type="button" className="od-print-opt" aria-pressed={pencils === p} onClick={() => setPencils(p)}>
              <b>{p ? "With colour pencils" : "Without colour pencils"}</b>
              <span className="od-price">
                {pq.promo && <s>{ghs(pq.standardUnit)}</s>} {ghs(pq.unit)} <small>each</small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="od-qty">
        <span>How many journals?</span>
        <div className="od-stepper">
          <button type="button" onClick={() => setQty(Math.max(1, qty - 1))} aria-label="One fewer">−</button>
          <output aria-live="polite">{qty}</output>
          <button type="button" onClick={() => setQty(Math.min(50, qty + 1))} aria-label="One more">+</button>
        </div>
      </div>
      <p className="small muted">2 or more journals: {ghs(pricing.withPencils.multi)} each with pencils, {ghs(pricing.withoutPencils.multi)} without.{pricing.promo.active ? ` ${pricing.promo.label} prices apply while it lasts.` : ""}</p>
    </div>
  );

  const priceBox = (
    <div className="od-pricebox glass">
      <div className="od-pricerow"><span>{qty} × {pencils ? "with colour pencils" : "without colour pencils"}</span><span>{ghs(q.unit * qty)}</span></div>
      {q.extraPages > 0 && (
        <div className="od-pricerow"><span>{q.extraPages} extra page{q.extraPages === 1 ? "" : "s"} × {qty}</span><span>{q.extraPerJournal === null ? "on review" : ghs(q.extraPerJournal * qty)}</span></div>
      )}
      <div className="od-pricerow total"><span>Estimated total</span><span>{ghs(q.total)}{q.complete ? "" : " +"}</span></div>
      {q.promo && <span className="od-promo">{pricing.promo.label} applied</span>}
      {q.note && <p className="small muted" style={{ margin: "6px 0 0" }}>{q.note}</p>}
      <p className="small muted" style={{ margin: "6px 0 0" }}>{pages} pages · nothing is charged now</p>
    </div>
  );

  const names = kind === "couple" ? coupleNames(d) : d.name;
  const summary: [string, string, number][] = [
    ["Journal", kind === "couple" ? "Personalised Couple Journal" : "Personalised Individual Journal", 0],
    ["Photos", `${shots.length} photo${shots.length === 1 ? "" : "s"}`, 1],
    ["Names", names || "—", 2],
    ["Story", [d.about, d.howWeMet, d.goals, d.memories, d.experiences].filter((x) => x.trim()).length ? "Added" : "Not added (optional)", 2],
    ["Design", `${themeById(d.theme).name} · ${d.style === "lines" ? "colouring lines" : "pencil sketch"} · ${d.dated ? `${MONTH_NAMES[d.startMonth]} ${d.year} start` : "undated"}`, 3],
    ["Pages", `${pages} (${d.extras.length ? d.extras.map((x) => EXTRA_PAGES.find((e) => e.id === x)![kind === "couple" ? "couple" : "individual"]).join(", ") + " added" : "standard"})`, 3],
  ];

  const reviewPanel = (
    <div className="od-review">
      <div className="bd-panel glass">
        <h2 className="bd-h">Review your journal</h2>
        <p className="muted">Flip through every page below. This is a preview of how your journal will look. Once you&apos;re happy and we accept your order, we finish the artwork, print your journal and deliver it to you. The preview can&apos;t be downloaded or printed.</p>
        <PageViewer pages={journal} big coloured={coloured} onColoured={setColoured} />
      </div>
      <div className="od-review-side">
        <div className="bd-panel glass">
          <h3 className="bd-h3" style={{ marginTop: 0 }}>Your order</h3>
          <dl className="od-summary">
            {summary.map(([k, v, s]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
                <button type="button" className="linklike" onClick={() => go(s)}>Edit</button>
              </div>
            ))}
          </dl>
          {priceBox}
        </div>
        <div className="bd-panel glass">
          <h3 className="bd-h3" style={{ marginTop: 0 }}>Your contact details</h3>
          <div className="od-fields">
            <div className="field"><label htmlFor="oc-name">Full name *</label><input id="oc-name" className="input" autoComplete="name" maxLength={80} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} /></div>
            <div className="field"><label htmlFor="oc-email">Email *</label><input id="oc-email" className="input" type="email" autoComplete="email" maxLength={254} value={contact.email} disabled={!!account} onChange={(e) => setContact({ ...contact, email: e.target.value })} />{account && <span className="hint">From your account.</span>}</div>
            <div className="field"><label htmlFor="oc-phone">Phone / WhatsApp *</label><input id="oc-phone" className="input" type="tel" autoComplete="tel" maxLength={30} placeholder="+233 …" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} /></div>
            <div className="field"><label htmlFor="oc-city">City / area</label><input id="oc-city" className="input" autoComplete="address-level2" maxLength={80} placeholder="East Legon, Accra" value={contact.city} onChange={(e) => setContact({ ...contact, city: e.target.value })} /></div>
          </div>
          <div className="segmented" role="group" aria-label="Delivery" style={{ marginTop: 12 }}>
            <button type="button" aria-pressed={contact.delivery === "delivery"} onClick={() => setContact({ ...contact, delivery: "delivery" })}>Deliver to me</button>
            <button type="button" aria-pressed={contact.delivery === "pickup"} onClick={() => setContact({ ...contact, delivery: "pickup" })}>I&apos;ll pick it up</button>
          </div>
          {contact.delivery === "delivery" && (
            <div className="od-fields" style={{ marginTop: 12 }}>
              <div className="field">
                <label htmlFor="oc-address">Delivery address or nearest landmark *</label>
                <textarea id="oc-address" className="textarea" rows={2} maxLength={300} placeholder="House 12, Lagos Avenue, near the Shell filling station" value={contact.address} onChange={(e) => setContact({ ...contact, address: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="oc-gps">GhanaPost GPS address (optional)</label>
                <input id="oc-gps" className="input" maxLength={20} placeholder="GA-123-4567" value={contact.gps} onChange={(e) => setContact({ ...contact, gps: e.target.value.toUpperCase() })} />
              </div>
            </div>
          )}
          <p className="small muted">Delivery costs are confirmed with you when we accept the order.{account ? " We'll save these details to your account for next time." : ""}</p>
          <label className="check" style={{ marginTop: 12 }}>
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
            <span>I agree to the <Link href="/photo-policy">photo policy</Link>, <Link href="/privacy">privacy policy</Link> and <Link href="/terms">terms</Link>. I understand this is an order request and I pay only after it&apos;s accepted.</span>
          </label>
          <label className="check" style={{ marginTop: 8 }}>
            <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
            <span>Send me occasional Color Me news and offers (optional).</span>
          </label>
          <button type="button" className="btn btn-primary btn-block" style={{ marginTop: 16 }} onClick={submit} disabled={busy}>
            {busy ? progress || "Sending…" : "Submit my journal order"}
          </button>
        </div>
      </div>
    </div>
  );

  const showSide = step >= 1 && step <= 3;

  return (
    <div className="od" ref={topRef}>
      <ol className="bd-steps od-steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" onClick={() => go(i)} aria-current={step === i ? "step" : undefined} className={i < step ? "done" : ""}>
              <span className="n">{i < step ? "✓" : i + 1}</span>
              <span className="l">{s}</span>
            </button>
          </li>
        ))}
      </ol>
      {error && <div className="alert alert-error" role="alert">{error}</div>}

      {step === 0 && typePanel}
      {step === 4 && reviewPanel}
      {showSide && (
        <div className="bd-layout">
          <div>
            {step === 1 && photosPanel}
            {step === 2 && storyPanel}
            {step === 3 && designPanel}
            <div className="bd-next">
              <button type="button" className="btn btn-ghost" onClick={() => go(step - 1)}>Back</button>
              <button type="button" className="btn btn-primary" onClick={() => go(step + 1)} disabled={busy}>
                {step === 3 ? "Review my order" : "Continue"}
              </button>
            </div>
          </div>
          <aside className="bd-live" aria-label="Live preview">
            <PageViewer pages={journal} coloured={coloured} onColoured={setColoured} />
            {step === 3 && priceBox}
          </aside>
        </div>
      )}
    </div>
  );
}
