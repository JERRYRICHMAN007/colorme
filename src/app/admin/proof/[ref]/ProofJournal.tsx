"use client";

import { useEffect, useMemo, useState } from "react";
import { themeById } from "@/content/themes";
import { sketchToDataUrl } from "@/lib/sketch";
import { preparePortrait } from "@/lib/portrait";
import type { OrderDetails, OrderKind } from "@/lib/orders";
import { buildPages } from "@/components/builder/BuiltJournal";
import { orderDesign, orderPhotos, orderStory } from "@/components/order/orderJournal";
import "@/components/builder/builder.css";
import "./proof.css";

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

export default function ProofJournal({
  ref_,
  kind,
  details,
  photos,
  pdf,
  initialColoured,
}: {
  ref_: string;
  kind: OrderKind;
  details: OrderDetails;
  photos: { src: string; art: string | null; person: string | null }[];
  pdf: boolean;
  initialColoured: boolean;
}) {
  const [sketches, setSketches] = useState<(string | null)[] | null>(null);
  const [coloured, setColoured] = useState(initialColoured);
  const [detail, setDetail] = useState(4);
  const [strength, setStrength] = useState(3);
  const [failed, setFailed] = useState(0);

  // Sketch every original photo at print resolution.
  useEffect(() => {
    let live = true;
    (async () => {
      let bad = 0;
      const out: (string | null)[] = [];
      for (const p of photos) {
        try {
          // AI artwork is already print-ready line art: use it as is.
          if (p.art) {
            await loadImage(p.art);
            out.push(p.art);
            continue;
          }
          const img = await loadImage(p.src);
          const { canvas } = await preparePortrait(img, 1500);
          out.push(sketchToDataUrl(canvas, details.style, detail, strength, 1500));
        } catch {
          bad++;
          out.push(null);
        }
      }
      if (live) {
        setFailed(bad);
        setSketches(out);
      }
    })();
    return () => {
      live = false;
    };
  }, [photos, details.style, detail, strength]);

  const pages = useMemo(() => {
    if (!sketches) return [];
    return buildPages(orderDesign(kind, details), themeById(details.theme), orderPhotos(photos.map((p, i) => ({ src: sketches[i], person: p.person }))), coloured, {
      extras: details.extras,
      story: orderStory(kind, details),
      print: true,
    });
  }, [sketches, kind, details, photos, coloured]);

  useEffect(() => {
    if (!sketches) return;
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>(".proof-page img"));
    Promise.all(imgs.map((i) => (i.complete ? Promise.resolve() : new Promise((r) => { i.onload = i.onerror = r; })))).then(() => {
      document.body.dataset.proofReady = "1";
    });
    return () => {
      delete document.body.dataset.proofReady;
    };
  }, [pages, sketches]);

  return (
    <div className={`proof${pdf ? " is-pdf" : ""}`}>
      {!pdf && (
        <div className="proof-bar">
          <a href={`/admin/orders/${ref_}`}>← Back to order {ref_}</a>
          <span>{pages.length} pages · {photos.length} photos · {photos.filter((p) => p.art).length} with AI artwork{failed ? ` · ${failed} failed to load` : ""}</span>
          <span className="small">Sketch settings (photos without artwork):</span>
          <label>Detail <input type="range" min={1} max={7} value={detail} onChange={(e) => setDetail(+e.target.value)} /></label>
          <label>Lines <input type="range" min={1} max={6} value={strength} onChange={(e) => setStrength(+e.target.value)} /></label>
          <label><input type="checkbox" checked={coloured} onChange={(e) => setColoured(e.target.checked)} /> Coloured sample</label>
          <button type="button" onClick={() => window.print()}>Print / Save as PDF</button>
          <a className="primary" href={`/api/admin/orders/${ref_}/pdf${coloured ? "?coloured=1" : ""}`}>Download PDF</a>
        </div>
      )}
      {!sketches ? (
        <p className="proof-wait">Preparing portraits…</p>
      ) : (
        pages.map((p) => (
          <div key={p.id} className="proof-page">
            {p.node}
          </div>
        ))
      )}
    </div>
  );
}
