"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";

/**
 * On-device photo → colouring-sketch preview.
 * The image is decoded and processed in this browser tab only. Nothing is uploaded,
 * stored or sent anywhere. Closing the page discards it.
 */

function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r < 1) return src.slice();
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const d = r * 2 + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    const row = y * w;
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / d;
      acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / d;
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}
const gauss = (s: Float32Array, w: number, h: number, r: number) => boxBlur(boxBlur(boxBlur(s, w, h, r), w, h, r), w, h, r);

function sketch(img: HTMLImageElement, canvas: HTMLCanvasElement, mode: "lines" | "pencil", detail: number, strength: number) {
  const max = 760;
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) gray[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];

  const out = new Uint8ClampedArray(w * h);
  if (mode === "pencil") {
    const inv = new Float32Array(w * h);
    for (let i = 0; i < inv.length; i++) inv[i] = 255 - gray[i];
    const blur = gauss(inv, w, h, Math.max(2, Math.round(9 - detail)));
    for (let i = 0; i < gray.length; i++) {
      const dodge = blur[i] >= 255 ? 255 : Math.min(255, (gray[i] * 255) / (255 - blur[i]));
      out[i] = 255 - Math.min(255, (255 - dodge) * (0.6 + strength / 4));
    }
  } else {
    // Difference-of-Gaussians edge lines, then clean thresholding → colouring-book outlines.
    const smooth = gauss(gray, w, h, 1);
    const wide = gauss(gray, w, h, Math.max(2, Math.round(6 - detail / 2)));
    const thresh = 7 - strength; // lower = more lines
    for (let i = 0; i < gray.length; i++) {
      const dog = smooth[i] - wide[i];
      out[i] = dog < -thresh ? 0 : dog < -thresh * 0.55 ? 140 : 255;
    }
  }
  for (let i = 0; i < out.length; i++) {
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = out[i];
    px[i * 4 + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
}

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
      sketch(imgRef.current!, canvasRef.current!, mode, detail, strength);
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

  function download() {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement("a");
    a.download = "my-colouring-sketch.png";
    a.href = c.toDataURL("image/png");
    a.click();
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
              <button className="btn btn-ghost btn-sm" onClick={download}>Download</button>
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
