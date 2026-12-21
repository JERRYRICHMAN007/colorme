"use client";

/**
 * Willingness-to-pay test (Gabor-Granger style): each visitor is randomly assigned ONE price point
 * per edition and currency, and keeps it, so the same person never sees two prices for the same thing.
 * Comparing "yes" rates across price points shows how demand changes with price.
 */
export function assignedPrice(editionId: string, currency: "GHS" | "USD", points: number[]): number {
  const key = `cms_price_${editionId}_${currency}`;
  try {
    const saved = Number(localStorage.getItem(key));
    if (saved && points.includes(saved)) return saved;
    const pick = points[Math.floor(Math.random() * points.length)];
    localStorage.setItem(key, String(pick));
    return pick;
  } catch {
    return points[Math.floor(Math.random() * points.length)];
  }
}
