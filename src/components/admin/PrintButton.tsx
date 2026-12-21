"use client";

export default function PrintButton() {
  return <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>Print / save PDF</button>;
}
