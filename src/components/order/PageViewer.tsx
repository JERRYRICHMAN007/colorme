"use client";

import { useState } from "react";
import type { PageSpec } from "../builder/BuiltJournal";

/** Page-by-page journal preview with thumbnails (reuses the builder's viewer styles). */
export default function PageViewer({
  pages,
  big = false,
  coloured,
  onColoured,
}: {
  pages: PageSpec[];
  big?: boolean;
  coloured: boolean;
  onColoured: (v: boolean) => void;
}) {
  const [page, setPage] = useState(0);
  const current = Math.min(page, pages.length - 1);
  return (
    <>
    <p className="od-print-note">This is a preview only. Your Color Me journal is printed and delivered to you after we accept your order.</p>
    <div
      className={`bd-viewer od-protect${big ? " big" : ""}`}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <div className="bd-viewer-bar">
        <span className="small">
          <b>{pages[current].label}</b> · page {current + 1} of {pages.length}
        </span>
        <label className="bd-toggle">
          <input type="checkbox" checked={coloured} onChange={(e) => onColoured(e.target.checked)} />
          <span>See it coloured in</span>
        </label>
      </div>
      <div className="bd-stage" aria-live="polite">
        <button type="button" className="bd-nav prev" onClick={() => setPage(Math.max(0, current - 1))} disabled={current === 0} aria-label="Previous page">‹</button>
        <div className="bd-sheet">{pages[current].node}</div>
        <button type="button" className="bd-nav next" onClick={() => setPage(Math.min(pages.length - 1, current + 1))} disabled={current === pages.length - 1} aria-label="Next page">›</button>
      </div>
      <div className="bd-thumbs" role="tablist" aria-label="Journal pages">
        {pages.map((p, i) => (
          <button key={p.id} type="button" role="tab" aria-selected={i === current} className="bd-thumb" onClick={() => setPage(i)} title={p.label}>
            <div className="bd-thumb-inner" aria-hidden="true">{p.node}</div>
            <span>{p.label}</span>
          </button>
        ))}
      </div>
    </div>
    </>
  );
}
