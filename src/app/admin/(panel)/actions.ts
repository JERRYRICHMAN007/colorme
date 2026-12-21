"use server";

import { revalidatePath } from "next/cache";
import { run } from "@/lib/db";
import { requireAdmin, str } from "@/lib/security";
import { resetContent, saveContent, validateContent } from "@/lib/content";
import { CONTENT_KEYS, type ContentMap } from "@/content/defaults";

async function guard() {
  if (!(await requireAdmin())) throw new Error("Not authorised");
}

export async function setFeedbackStatus(form: FormData) {
  await guard();
  const id = Number(form.get("id"));
  const status = String(form.get("status"));
  if (!["pending", "approved", "rejected", "spam"].includes(status)) return;
  await run("UPDATE feedback SET status = ? WHERE id = ?", status, id);
  revalidatePath("/admin/feedback");
  revalidatePath("/community");
}

export async function deleteFeedback(form: FormData) {
  await guard();
  await run("DELETE FROM feedback WHERE id = ?", Number(form.get("id")));
  revalidatePath("/admin/feedback");
}

/** Verified reviews may only be added by the founder, tied to a real order reference. */
export async function addVerifiedReview(form: FormData) {
  await guard();
  const order = str(form.get("order"), 60);
  const text = str(form.get("text"), 1500);
  if (!order || !text) return;
  await run(
    "INSERT INTO feedback(kind, display_name, country, love, impression, public_consent, status, order_ref) VALUES('verified',?,?,?,?,?, 'approved', ?)",
    str(form.get("name"), 40),
    str(form.get("country"), 60),
    text,
    str(form.get("impression"), 60),
    form.get("consent") === "on" ? 1 : 0,
    order,
  );
  revalidatePath("/admin/feedback");
  revalidatePath("/community");
}

export async function setMessageStatus(form: FormData) {
  await guard();
  await run("UPDATE contact_messages SET status = ? WHERE id = ?", String(form.get("status")) === "done" ? "done" : "new", Number(form.get("id")));
  revalidatePath("/admin/messages");
}

export async function deleteMessage(form: FormData) {
  await guard();
  await run("DELETE FROM contact_messages WHERE id = ?", Number(form.get("id")));
  revalidatePath("/admin/messages");
}

export async function deleteSignup(form: FormData) {
  await guard();
  await run("DELETE FROM early_access WHERE id = ?", Number(form.get("id")));
  revalidatePath("/admin/signups");
}

export async function deleteSurvey(form: FormData) {
  await guard();
  await run("DELETE FROM survey_responses WHERE id = ?", Number(form.get("id")));
  revalidatePath("/admin/responses");
}

export type ContentResult = { ok: boolean; message: string };

export async function saveContentAction(_prev: ContentResult | null, form: FormData): Promise<ContentResult> {
  await guard();
  const key = String(form.get("key")) as keyof ContentMap;
  if (!CONTENT_KEYS.includes(key)) return { ok: false, message: "Unknown section." };
  if (form.get("intent") === "1") {
    await resetContent(key);
    revalidatePath("/", "layout");
    return { ok: true, message: "Restored the original defaults." };
  }
  let value: unknown;
  try {
    value = JSON.parse(String(form.get("value")));
  } catch (e) {
    return { ok: false, message: `That isn't valid JSON: ${(e as Error).message}` };
  }
  const err = validateContent(key, value);
  if (err) return { ok: false, message: err };
  await saveContent(key, value);
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved. The website is updated now." };
}

export async function setBookingStatus(form: FormData) {
  await guard();
  const status = String(form.get("status"));
  if (!["new", "contacted", "confirmed", "cancelled"].includes(status)) return;
  await run("UPDATE bookings SET status = ? WHERE id = ?", status, Number(form.get("id")));
  revalidatePath("/admin/bookings");
}

export async function deleteBooking(form: FormData) {
  await guard();
  await run("DELETE FROM bookings WHERE id = ?", Number(form.get("id")));
  revalidatePath("/admin/bookings");
}
