import "server-only";
import { cookies } from "next/headers";
import { all, get, run } from "./db";
import { hashPassword, verifyPassword } from "./security";
import { CUSTOMER_COOKIE, CUSTOMER_TTL_SECONDS, createCustomerToken, verifyCustomerToken } from "./session";

/** A signed-up customer (never includes the password hash). */
export type Customer = {
  id: number;
  created_at: string;
  name: string;
  email: string;
  phone: string;
  whatsapp: number;
  city: string | null;
  address: string | null;
  gps: string | null;
  marketing_consent: number;
};

const COLS = "id, created_at, name, email, phone, whatsapp, city, address, gps, marketing_consent";

export const MIN_PASSWORD = 8;

/** The customer signed in on this browser, or null. */
export async function currentCustomer(): Promise<Customer | null> {
  const jar = await cookies();
  const t = await verifyCustomerToken(jar.get(CUSTOMER_COOKIE)?.value);
  if (!t) return null;
  return (await get<Customer>(`SELECT ${COLS} FROM customers WHERE id = ?`, t.id).catch(() => null)) || null;
}

export async function signIn(id: number) {
  const jar = await cookies();
  jar.set(CUSTOMER_COOKIE, await createCustomerToken(id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CUSTOMER_TTL_SECONDS,
  });
  await run("UPDATE customers SET last_login_at = datetime('now') WHERE id = ?", id).catch(() => undefined);
}

export async function signOut() {
  (await cookies()).delete(CUSTOMER_COOKIE);
}

export async function findByEmail(email: string) {
  return get<Customer & { password_hash: string }>(`SELECT ${COLS}, password_hash FROM customers WHERE email = ?`, email.toLowerCase());
}

export async function createCustomer(c: { name: string; email: string; phone: string; whatsapp: boolean; city: string; password: string; marketing: boolean }) {
  await run(
    "INSERT INTO customers(name, email, phone, whatsapp, city, password_hash, marketing_consent) VALUES(?,?,?,?,?,?,?)",
    c.name,
    c.email.toLowerCase(),
    c.phone,
    c.whatsapp ? 1 : 0,
    c.city || null,
    hashPassword(c.password),
    c.marketing ? 1 : 0,
  );
  return (await findByEmail(c.email))!;
}

/** Checks email + password; returns the customer or null. */
export async function checkLogin(email: string, password: string) {
  const row = await findByEmail(email);
  // always run the hash check so a wrong email takes as long as a wrong password
  const okPw = verifyPassword(password, row?.password_hash || "00:00");
  return row && okPw ? row : null;
}

export async function updateProfile(id: number, p: { name: string; phone: string; whatsapp: boolean; city: string; address: string; gps: string }) {
  await run(
    "UPDATE customers SET name = ?, phone = ?, whatsapp = ?, city = ?, address = ?, gps = ?, updated_at = datetime('now') WHERE id = ?",
    p.name,
    p.phone,
    p.whatsapp ? 1 : 0,
    p.city || null,
    p.address || null,
    p.gps || null,
    id,
  );
}

export async function setPassword(id: number, password: string) {
  await run("UPDATE customers SET password_hash = ?, updated_at = datetime('now') WHERE id = ?", hashPassword(password), id);
}

export type CustomerOrder = { ref: string; access_token: string; kind: string; status: string; created_at: string; total_price: number | null; quantity: number };
export async function ordersOf(customerId: number) {
  return all<CustomerOrder>(
    "SELECT ref, access_token, kind, status, created_at, total_price, quantity FROM orders WHERE customer_id = ? ORDER BY id DESC LIMIT 50",
    customerId,
  );
}

/** Ghana-friendly phone check: +233…, 0…, or any international number. */
export const validPhone = (p: string) => /^[+\d][\d\s()-]{6,}$/.test(p) && p.replace(/\D/g, "").length >= 9;
