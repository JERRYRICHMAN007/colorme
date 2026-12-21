import "server-only";
import { get, run } from "./db";
import { requireAdmin } from "./security";

/**
 * Ordering is "coming soon" until an admin opens it (Journal orders → Ordering is open).
 * Before the switch is first used, ORDERS_OPEN=1 in the environment opens it.
 * Signed-in admins can always use the order flow, so it can be tested before launch.
 */
const KEY = "launch:orders_open";

export async function ordersOpen(): Promise<boolean> {
  try {
    const row = await get<{ value: string }>("SELECT value FROM settings WHERE key = ?", KEY);
    if (row) return row.value === "1";
  } catch {
    // no database yet: fall back to the environment
  }
  return process.env.ORDERS_OPEN === "1";
}

export async function setOrdersOpen(open: boolean) {
  await run(
    "INSERT INTO settings(key, value, updated_at) VALUES(?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    KEY,
    open ? "1" : "0",
  );
}

/** Can the current visitor place an order? */
export async function canOrder(): Promise<{ allowed: boolean; preview: boolean }> {
  if (await ordersOpen()) return { allowed: true, preview: false };
  const admin = await requireAdmin().catch(() => null);
  return { allowed: !!admin, preview: !!admin };
}
