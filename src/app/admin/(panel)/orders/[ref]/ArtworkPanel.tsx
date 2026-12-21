"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { useRouter } from "next/navigation";
import { preparePortrait } from "@/lib/portrait";

export type ArtPhoto = { id: number; position: number; label: string; status: string | null; error: string | null; version: string | null };

/** Admin: turn each customer photo into AI colouring-book artwork (Cloudflare FLUX.2 or Gemini), review it, regenerate if needed. */
export default function ArtworkPanel({ ref_, photos, enabled, model }: { ref_: string; photos: ArtPhoto[]; enabled: boolean; model: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<Record<number, boolean>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [note, setNote] = useState("");
  const [running, setRunning] = useState(false);
  const [quality, setQuality] = useState<"standard" | "best">("standard");

  /** Head-and-chest crop on a white background (same as the journal portraits): gives the AI a bigger face to copy. */
  async function croppedPhoto(photoId: number): Promise<string | undefined> {
    try {
      const img = new Image();
      img.src = `/api/admin/orders/${ref_}/photo/${photoId}`;
      await img.decode();
      const { canvas } = await preparePortrait(img, 1024, { levels: false, matte: false }); // the untouched photo (crop only) keeps the likeness best
      return canvas.toDataURL("image/jpeg", 0.9);
    } catch {
      return undefined; // the server falls back to the original photo
    }
  }
  const done = photos.filter((p) => p.status === "done").length;

  async function call(photoId: number, action?: "clear") {
    setBusy((b) => ({ ...b, [photoId]: true }));
    setErrors((e) => ({ ...e, [photoId]: "" }));
    try {
      const image = action ? undefined : await croppedPhoto(photoId);
      const res = await fetch(`/api/admin/orders/${ref_}/artwork`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId, note, action, image, quality }),
      });
      const json = await res.json().catch(() => ({ ok: false, error: `Server error ${res.status}` }));
      if (!json.ok) setErrors((e) => ({ ...e, [photoId]: json.error || "Failed" }));
      return !!json.ok;
    } catch {
      setErrors((e) => ({ ...e, [photoId]: "Couldn't reach the server." }));
      return false;
    } finally {
      setBusy((b) => ({ ...b, [photoId]: false }));
      router.refresh();
    }
  }

  async function generateMissing() {
    setRunning(true);
    for (const p of photos) if (p.status !== "done") await call(p.id);
    setRunning(false);
  }

  return (
    <section className="panel" style={{ marginTop: 16 }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h3 style={{ margin: 0 }}>Print artwork ({done} of {photos.length} ready)</h3>
          <p className="small muted" style={{ margin: "4px 0 0", maxWidth: 640 }}>
            AI redraws each photo as colouring-book line art. Check every portrait, regenerate any you don&apos;t like, then download the PDF.
            Photos without artwork print with the automatic sketch. Free Cloudflare allowance: about 80 images a day on Standard, or about 6 a day on Best likeness (resets at midnight UTC).
          </p>
        </div>
        {enabled && photos.length > 0 && (
          <button type="button" className="pill primary" onClick={generateMissing} disabled={running}>
            {running ? "Generating…" : done === photos.length ? "All done" : done ? "Generate the rest" : "Generate artwork"}
          </button>
        )}
      </div>

      {!enabled && (
        <div className="alert alert-error" style={{ marginTop: 12 }}>
          Artwork generation is off. Add <code>CLOUDFLARE_ACCOUNT_ID</code> and <code>CLOUDFLARE_API_TOKEN</code> (free Cloudflare account, Workers AI) to the environment and restart the site.
        </div>
      )}

      {enabled && (
        <label className="small" style={{ display: "grid", gap: 6, marginTop: 12 }}>
          Quality
          <select className="input" value={quality} onChange={(e) => setQuality(e.target.value as "standard" | "best")}>
            <option value="standard">Standard (about 80 free images a day)</option>
            <option value="best">Best likeness (slower, about 6 free images a day)</option>
          </select>
        </label>
      )}

      {enabled && (
        <label className="small" style={{ display: "grid", gap: 6, marginTop: 12 }}>
          Extra instructions for the artist (optional, used for the next images you generate)
          <input className="input" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. keep his glasses, make the hair curlier, add a few hibiscus flowers behind her" />
        </label>
      )}

      <div className="art-grid">
        {photos.map((p) => (
          <figure key={p.id} className="art-card">
            <div className="art-pair">
              <img src={`/api/admin/orders/${ref_}/photo/${p.id}`} alt={`Photo ${p.position + 1}`} loading="lazy" />
              {p.status === "done" ? (
                <a href={`/api/admin/orders/${ref_}/photo/${p.id}?art=1&v=${encodeURIComponent(p.version || "")}`} target="_blank">
                  <img src={`/api/admin/orders/${ref_}/photo/${p.id}?art=1&v=${encodeURIComponent(p.version || "")}`} alt={`Artwork ${p.position + 1}`} />
                </a>
              ) : (
                <div className="art-empty">{busy[p.id] ? <span className="art-spin" aria-label="Generating" /> : p.status === "failed" ? "Failed" : "No artwork yet"}</div>
              )}
            </div>
            <figcaption>
              <b>#{p.position + 1}</b>{p.label ? ` · ${p.label}` : ""}
              {busy[p.id] && <span className="small muted"> · generating (up to a minute)…</span>}
              {(errors[p.id] || (p.status === "failed" && p.error)) && <p className="small art-err">{errors[p.id] || p.error}</p>}
              {enabled && (
                <span className="art-actions">
                  <button type="button" className="pill" disabled={busy[p.id] || running} onClick={() => call(p.id)}>{p.status === "done" ? "Regenerate" : "Generate"}</button>
                  {p.status === "done" && (
                    <>
                      <a className="pill" href={`/api/admin/orders/${ref_}/photo/${p.id}?art=1&download=1`}>Download</a>
                      <button type="button" className="pill" disabled={busy[p.id] || running} onClick={() => call(p.id, "clear")}>Use sketch</button>
                    </>
                  )}
                </span>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
      {enabled && <p className="small muted" style={{ marginBottom: 0 }}>Model: {model}</p>}
    </section>
  );
}
