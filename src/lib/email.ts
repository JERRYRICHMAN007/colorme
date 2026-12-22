import { SITE_URL } from "./site";
import "server-only";
import { prettyDate } from "./orders";

/**
 * Transactional email.
 * 1. Gmail (free, no domain needed): GMAIL_ACCOUNTS = "you@gmail.com=app-password;backup@gmail.com=app-password".
 *    Sends from the first account; if Gmail refuses (limit reached, password revoked) it tries the next.
 * 2. Otherwise Resend's HTTP API: RESEND_API_KEY, ORDER_EMAIL_FROM.
 * ORDER_NOTIFY_EMAIL = where new orders go (several addresses, comma-separated).
 * With neither set (local development) emails are printed to the server log instead.
 */

export type SendResult = { ok: boolean; status: string };

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const splitList = (to: string) => to.split(/[,;]/).map((s) => s.trim()).filter(Boolean);

function gmailAccounts(): { user: string; pass: string }[] {
  return (process.env.GMAIL_ACCOUNTS || "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const i = s.indexOf("=");
      return { user: s.slice(0, i).trim(), pass: s.slice(i + 1).replace(/\s+/g, "") };
    })
    .filter((a) => a.user && a.pass);
}

async function sendGmail(to: string, subject: string, html: string, replyTo?: string): Promise<SendResult> {
  const { createTransport } = await import("nodemailer");
  const tried: string[] = [];
  for (const acc of gmailAccounts()) {
    try {
      const t = createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user: acc.user, pass: acc.pass } });
      await t.sendMail({ from: `"Color Me" <${acc.user}>`, to: splitList(to), subject, html, ...(replyTo ? { replyTo } : {}) });
      return { ok: true, status: tried.length ? `sent (backup account)` : "sent" };
    } catch (e) {
      const code = (e as { responseCode?: number; code?: string }).responseCode || (e as { code?: string }).code || "error";
      console.error("Gmail send failed", acc.user, code);
      tried.push(String(code));
    }
  }
  return { ok: false, status: `failed (gmail ${tried.join(", ")})` };
}

export async function sendEmail(to: string, subject: string, html: string, replyTo?: string): Promise<SendResult> {
  if (gmailAccounts().length) return sendGmail(to, subject, html, replyTo);
  const key = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM || "Color Me <onboarding@resend.dev>";
  if (!key) {
    console.log(`\n[email not sent: no GMAIL_ACCOUNTS or RESEND_API_KEY]\n  to: ${to}\n  subject: ${subject}\n`);
    return { ok: false, status: "not sent (email not configured)" };
  }
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: splitList(to), subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (r.ok) return { ok: true, status: "sent" };
    const text = await r.text();
    console.error("Resend error", r.status, text);
    return { ok: false, status: `failed (${r.status})` };
  } catch (e) {
    console.error("Resend request failed", e);
    return { ok: false, status: "failed (network)" };
  }
}

/** Where new-order emails go: ORDER_NOTIFY_EMAIL (several addresses separated by commas). */
export const notifyAddress = () => process.env.ORDER_NOTIFY_EMAIL || process.env.ADMIN_EMAIL || "";
export const siteUrl = () => SITE_URL;

/* ---------------- templates ---------------- */

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#fdf2f8;font-family:Arial,Helvetica,sans-serif;color:#2b1736">
<div style="max-width:600px;margin:0 auto;padding:24px">
  <div style="height:6px;border-radius:6px;background:linear-gradient(90deg,#e8197d,#fbbf0a,#8cc919,#1e96e6,#8e2aa8)"></div>
  <div style="background:#fff;border-radius:16px;padding:28px;margin-top:12px">
    <p style="margin:0 0 4px;font-size:22px;font-weight:bold;color:#e8197d">Color Me</p>
    <h1 style="font-size:20px;margin:8px 0 16px">${esc(title)}</h1>
    ${body}
  </div>
  <p style="font-size:12px;color:#7a6a80;text-align:center;margin-top:16px">Color Me · personalised colouring journals</p>
</div></body></html>`;
}

const row = (k: string, v: unknown) =>
  v === null || v === undefined || v === "" ? "" : `<tr><td style="padding:6px 10px 6px 0;color:#7a6a80;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:6px 0">${esc(v).replace(/\n/g, "<br>")}</td></tr>`;

export type OrderEmailData = {
  ref: string;
  kind: string;
  name: string;
  email: string;
  phone: string | null;
  city: string | null;
  delivery: string | null;
  address?: string | null;
  theme: string;
  pencils: boolean;
  quantity: number;
  pages: number;
  priceLine: string;
  photoCount: number;
  details: Record<string, unknown>;
  statusUrl: string;
};

export function newOrderAdminEmail(o: OrderEmailData) {
  const d = o.details;
  const story = [
    ["Names", o.kind === "couple" ? `${d.hisName || "?"} & ${d.herName || "?"}` : d.name],
    ["Title", d.title],
    ["Word", d.word],
    ["Birthday", prettyDate(String(d.birthday ?? ""))],
    ["Anniversary", prettyDate(String(d.anniversary ?? ""))],
    ["How we met", d.howWeMet],
    ["About", d.about],
    ["Experiences", d.experiences],
    ["Goals", d.goals],
    ["Memories", d.memories],
    ["Favourites", d.favourites],
    ["Instructions", d.instructions],
  ]
    .map(([k, v]) => row(String(k), v))
    .join("");
  return layout(
    `New ${o.kind} journal order ${o.ref}`,
    `<p>A new order is waiting for your review.</p>
<table style="font-size:14px;border-collapse:collapse;width:100%">
${row("Customer", o.name)}${row("Email", o.email)}${row("Phone", o.phone)}${row("City / area", o.city)}${row("Delivery", o.delivery)}${row("Address", o.address ?? null)}
${row("Journal", `${o.kind === "couple" ? "Couple" : "Individual"} · ${o.theme} design · ${o.pages} pages`)}
${row("Printing", `${o.quantity} × ${o.pencils ? "with colour pencils" : "without colour pencils"}`)}
${row("Price", o.priceLine)}${row("Photos", o.photoCount)}
${story}
</table>
<p style="margin-top:20px"><a href="${esc(siteUrl())}/admin/orders/${esc(o.ref)}" style="background:#e8197d;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;display:inline-block;font-weight:bold">Review this order</a></p>`,
  );
}

export function orderReceivedEmail(o: OrderEmailData) {
  return layout(
    `We've received your journal order (${o.ref})`,
    `<p>Hi ${esc(o.name.split(" ")[0])},</p>
<p>Thank you! Your ${o.kind === "couple" ? "couple" : "personalised"} journal request is with us. We'll review your photos and details and get back to you, usually within 2 working days.</p>
<table style="font-size:14px;border-collapse:collapse">
${row("Order", o.ref)}${row("Journal", `${o.kind === "couple" ? "Couple" : "Individual"} · ${o.pages} pages`)}
${row("Printing", `${o.quantity} × ${o.pencils ? "with colour pencils" : "without colour pencils"}`)}${row("Estimated price", o.priceLine)}
</table>
<p><b>Nothing has been charged.</b> We'll confirm the final price and how to pay once we accept your order.</p>
<p><a href="${esc(o.statusUrl)}" style="color:#e8197d;font-weight:bold">Check your order status</a></p>`,
  );
}

export function decisionEmail(o: { ref: string; name: string; accepted: boolean; message: string; statusUrl: string; priceLine: string }) {
  const intro = o.accepted
    ? `<p>Good news: we've <b>accepted</b> your journal order. We'll now start designing your personalised pages.</p><p><b>Price:</b> ${esc(o.priceLine)}</p>`
    : `<p>Thank you for your order. Unfortunately we can't make this journal as requested.</p>`;
  return layout(
    o.accepted ? `Your journal order ${o.ref} is accepted` : `About your journal order ${o.ref}`,
    `<p>Hi ${esc(o.name.split(" ")[0])},</p>${intro}
${o.message ? `<div style="background:#fdf2f8;border-radius:12px;padding:14px 16px;margin:14px 0">${esc(o.message).replace(/\n/g, "<br>")}</div>` : ""}
<p><a href="${esc(o.statusUrl)}" style="color:#e8197d;font-weight:bold">View your order</a></p>
<p>Reply to this email if you have any questions.</p>`,
  );
}

export function statusEmail(o: { ref: string; name: string; label: string; message: string; statusUrl: string }) {
  return layout(
    `Update on your journal order ${o.ref}`,
    `<p>Hi ${esc(o.name.split(" ")[0])},</p><p>Your order is now: <b>${esc(o.label)}</b>.</p>
${o.message ? `<div style="background:#fdf2f8;border-radius:12px;padding:14px 16px;margin:14px 0">${esc(o.message).replace(/\n/g, "<br>")}</div>` : ""}
<p><a href="${esc(o.statusUrl)}" style="color:#e8197d;font-weight:bold">View your order</a></p>`,
  );
}
