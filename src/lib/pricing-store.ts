import "server-only";
import { get, run } from "./db";
import { DEFAULT_PRICING, type Pricing } from "./orders";

const KEY = "pricing:printing";

export async function getPricing(): Promise<Pricing> {
  try {
    const row = await get<{ value: string }>("SELECT value FROM settings WHERE key = ?", KEY);
    if (row) {
      const p = JSON.parse(row.value) as Partial<Pricing>;
      return {
        ...DEFAULT_PRICING,
        ...p,
        withPencils: { ...DEFAULT_PRICING.withPencils, ...p.withPencils },
        withoutPencils: { ...DEFAULT_PRICING.withoutPencils, ...p.withoutPencils },
        promo: { ...DEFAULT_PRICING.promo, ...p.promo },
      };
    }
  } catch {
    // defaults below
  }
  return DEFAULT_PRICING;
}

export async function savePricing(p: Pricing) {
  await run(
    "INSERT INTO settings(key, value, updated_at) VALUES(?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    KEY,
    JSON.stringify(p),
  );
}
