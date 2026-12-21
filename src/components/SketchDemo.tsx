"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";
import { drawSketch } from "@/lib/sketch";

/**
 * On-device photo → colouring-sketch preview.
 * The image is decoded and processed in this browser tab only. Nothing is uploaded,
 * stored or sent anywhere. Closing the page discards it.
 */

export default function SketchDemo() {
  const [consent, setConsent] = useState(false);
  const [src, setSrc] = useState<string | null>(null);
  const [mode, setMode] = useState<"lines" | "pencil">("lines");
  const [detail, setDetail] = useState(4);
  const [strength, setStrength] = useState(3);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tracked = useRef(false);

  const render = useCallback(() => {
    if (!imgRef.current || !canvasRef.current) return;
    setBusy(true);
    requestAnimationFrame(() => {
      drawSketch(imgRef.current!, canvasRef.current!, mode, detail, strength);
      setBusy(false);
    });
  }, [mode, detail, strength]);

  useEffect(() => {
    if (src) render();
  }, [src, render]);

  // Release the in-memory image when leaving.
  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);

  function load(file: File | undefined) {
    if (!file || !consent) return;
    if (!file.type.startsWith("image/")) return;
    if (src) URL.revokeObjectURL(src);
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      imgRef.current = img;
      setSrc(url);
      if (!tracked.current) {
        tracked.current = true;
        track("sketch_demo_used"); // no image data is ever sent, only the fact that the demo was used
      }
    };
    img.src = url;
  }

  function clear() {
    if (src) URL.revokeObjectURL(src);
    imgRef.current = null;
    setSrc(null);
  }

  return (
    <div className="card">
      <div className="callout" style={{ marginTop: 0 }}>
        <strong>Your photo never leaves your device.</strong> This preview runs entirely in your browser. Nothing is uploaded, saved or seen by us, and it
        disappears when you close or clear the page. <Link href="/photo-policy">Photo &amp; data policy</Link>
      </div>

      <label className="check" style={{ margin: "18px 0" }}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>I understand this is a quick preview, and I&apos;ll only use a photo of myself or of someone who has agreed to it.</span>
      </label>

      <div
        className={`dropzone${drag ? " drag" : ""}`}
        onDragOver={(e) => { e.preventDefault(); if (consent) setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); load(e.dataTransfer.files?.[0]); }}
        aria-disabled={!consent}
        style={{ opacity: consent ? 1 : 0.55 }}
      >
        <p style={{ marginBottom: 12 }}><strong>Choose a clear, well-lit photo</strong>. Faces work best when looking towards the camera.</p>
        <label className={`btn btn-primary${consent ? "" : " disabled"}`} style={{ pointerEvents: consent ? "auto" : "none" }}>
          Choose a photo
          <input type="file" accept="image/*" className="sr-only" disabled={!consent} onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {!consent && <p className="small muted" style={{ marginTop: 10 }}>Tick the box above to enable the preview.</p>}
      </div>

      {src && (
        <>
          <div className="row" style={{ justifyContent: "space-between", margin: "24px 0 12px" }}>
            <div className="segmented" role="group" aria-label="Sketch style">
              <button aria-pressed={mode === "lines"} onClick={() => setMode("lines")}>Colouring lines</button>
              <button aria-pressed={mode === "pencil"} onClick={() => setMode("pencil")}>Pencil sketch</button>
            </div>
            <div className="row">
              <button className="btn btn-soft btn-sm" onClick={clear}>Clear photo</button>
            </div>
          </div>
          <div className="form-grid" style={{ marginBottom: 16 }}>
            <div className="field">
              <label htmlFor="sk-detail">Detail</label>
              <input id="sk-detail" type="range" className="range" min={1} max={7} value={detail} onChange={(e) => setDetail(+e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="sk-strength">Line strength</label>
              <input id="sk-strength" type="range" className="range" min={1} max={6} value={strength} onChange={(e) => setStrength(+e.target.value)} />
            </div>
          </div>
        </>
      )}

      <div className="sketch-wrap" style={{ marginTop: src ? 0 : 24 }}>
        <div className="sketch-frame">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {src ? <img src={src} alt="Your original photo (only on your device)" /> : <span className="ph">Before: your photo</span>}
        </div>
        <div className="sketch-frame" aria-busy={busy}>
          <canvas ref={canvasRef} style={{ display: src ? "block" : "none" }} aria-label="Your photo as a colouring sketch" role="img" />
          {!src && <span className="ph">After: your colouring sketch</span>}
        </div>
      </div>
      <p className="small muted" style={{ marginTop: 14 }}>
        This instant preview is a simple approximation. Journal portraits are carefully refined by hand for clean, recognisable, colour-ready lines, like the
        monthly pages you see on this site.
      </p>
    </div>
  );
}
