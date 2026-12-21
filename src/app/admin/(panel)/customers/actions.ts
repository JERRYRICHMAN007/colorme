"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { run } from "@/lib/db";
import { requireAdmin } from "@/lib/security";
import { setPassword } from "@/lib/customers";

/** Gives a customer a temporary password (shown once to the admin to pass on by WhatsApp or phone). */
export async function resetCustomerPassword(id: number): Promise<{ ok: boolean; password?: string; error?: string }> {
  if (!(await requireAdmin())) return { ok: false, error: "Not signed in" };
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  const temp = Array.from(crypto.randomBytes(10), (b) => abc[b % abc.length]).join("").replace(/(.{5})(.{5})/, "$1-$2");
  await setPassword(id, temp);
  await run(
    "UPDATE customers SET admin_note = trim(coalesce(admin_note, '') || char(10) || ?) WHERE id = ?",
    `${new Date().toISOString().slice(0, 16).replace("T", " ")} Password reset by admin`,
    id,
  );
  return { ok: true, password: temp };
}

/** Removes an account (on the customer's request). Their orders stay, without the link to the account. */
export async function deleteCustomer(form: FormData) {
  if (!(await requireAdmin())) throw new Error("Not authorised");
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  await run("UPDATE orders SET customer_id = NULL WHERE customer_id = ?", id);
  await run("DELETE FROM customers WHERE id = ?", id);
  revalidatePath("/admin/customers");
}
