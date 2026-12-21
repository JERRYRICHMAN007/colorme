import "server-only";
import { get, run } from "./db";
import { readFile, saveFile } from "./storage";

/**
 * Turns a customer photo into colouring-book line art with Google's Gemini image model.
 * Runs on the server, only when an admin asks for it (each image is billed by Google).
 * Env: GEMINI_API_KEY (required), GEMINI_IMAGE_MODEL (optional), GEMINI_IMAGE_SIZE (optional, 1K | 2K | 4K),
 * GEMINI_API_BASE (optional, local testing only).
 */

export const DEFAULT_IMAGE_MODEL = "gemini-nano-banana-3";
export const artworkEnabled = () => !!process.env.GEMINI_API_KEY;
const model = () => process.env.GEMINI_IMAGE_MODEL || DEFAULT_IMAGE_MODEL;

export type ArtResult = { ok: true; status: "done" } | { ok: false; error: string };

function prompt(people: "one" | "two", note: string) {
  const who =
    people === "two"
      ? "the two people in this photo, side by side, as a loving couple portrait"
      : "the person in this photo as a portrait from the head to the chest or waist";
  return [
    `Redraw ${who} as a black-and-white colouring-book illustration for an adult colouring journal.`,
    "Keep each face clearly recognisable: the same face shape, eyes, nose, lips, skin features, expression, hairstyle, glasses and jewellery.",
    "Keep the same clothes, and redraw any pattern on them (for example flowers or checks) as clean outlined shapes that can be coloured in.",
    "Style: crisp, confident black ink outlines of even weight, smooth curves, detailed but uncluttered, like a premium hand-drawn colouring page.",
    "No grey shading, no solid black fills except small areas such as pupils or very dark hair texture lines, no colour, no text, no border.",
    "Pure white background. Remove the original background completely. Centre the subject, leave a little space around it, portrait orientation.",
    note ? `Extra instructions from our designer: ${note}` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

async function toBuffer(body: ReadableStream<Uint8Array> | Buffer): Promise<Buffer> {
  if (Buffer.isBuffer(body)) return body;
  return Buffer.from(await new Response(body).arrayBuffer());
}

type GeminiPart = { text?: string; thought?: boolean; inlineData?: { mimeType?: string; data?: string }; inline_data?: { mime_type?: string; data?: string } };
type GeminiResponse = {
  candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string; status?: string };
};

async function callGemini(image: Buffer, mimeType: string, text: string): Promise<{ data: Buffer; mimeType: string } | { error: string }> {
  const res = await fetch(`${process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com"}/v1beta/models/${encodeURIComponent(model())}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text }, { inlineData: { mimeType, data: image.toString("base64") } }] }],
      generationConfig: {
        responseModalities: ["TEXT", "IMAGE"],
        imageConfig: { aspectRatio: "3:4", imageSize: process.env.GEMINI_IMAGE_SIZE || "2K" },
      },
    }),
    signal: AbortSignal.timeout(110_000),
  }).catch((e: unknown) => ({ ok: false, status: 0, json: async () => ({ error: { message: e instanceof Error ? e.message : "network error" } }) }) as unknown as Response);

  const json = (await res.json().catch(() => ({}))) as GeminiResponse;
  if (!res.ok) return { error: `Gemini error${res.status ? ` ${res.status}` : ""}: ${json.error?.message || "request failed"}` };
  if (json.promptFeedback?.blockReason) return { error: `Gemini declined this photo (${json.promptFeedback.blockReason}). Try another photo.` };
  const cand = json.candidates?.[0];
  const part = cand?.content?.parts?.find((p) => !p.thought && (p.inlineData?.data || p.inline_data?.data));
  const data = part?.inlineData?.data || part?.inline_data?.data;
  if (!data) {
    const said = cand?.content?.parts?.find((p) => p.text && !p.thought)?.text;
    return { error: `No image came back${cand?.finishReason ? ` (${cand.finishReason})` : ""}.${said ? ` Gemini said: ${said.slice(0, 200)}` : ""}` };
  }
  return { data: Buffer.from(data, "base64"), mimeType: part?.inlineData?.mimeType || part?.inline_data?.mime_type || "image/png" };
}

/** Generates (or regenerates) the artwork for one order photo and stores it. */
export async function generateArtwork(ref: string, photoId: number, note = ""): Promise<ArtResult> {
  if (!artworkEnabled()) return { ok: false, error: "Add GEMINI_API_KEY to the environment to generate artwork." };
  const row = await get<{ id: number; url: string; position: number; person: string | null; content_type: string | null; kind: string }>(
    "SELECT p.id, p.url, p.position, p.person, p.content_type, o.kind FROM order_photos p JOIN orders o ON o.id = p.order_id WHERE o.ref = ? AND p.id = ?",
    ref,
    photoId,
  );
  if (!row) return { ok: false, error: "Photo not found." };
  const file = await readFile(row.url);
  if (!file) return { ok: false, error: "The original photo is missing from storage." };

  const people = row.kind === "couple" && row.person === "both" ? "two" : "one";
  const out = await callGemini(await toBuffer(file.body), file.contentType || row.content_type || "image/jpeg", prompt(people, note.slice(0, 500)));
  if ("error" in out) {
    // A failed regeneration keeps any artwork that already worked.
    await run(
      "UPDATE order_photos SET art_status = CASE WHEN art_url IS NULL THEN 'failed' ELSE art_status END, art_error = ? WHERE id = ?",
      out.error.slice(0, 500),
      row.id,
    );
    return { ok: false, error: out.error };
  }
  const ext = out.mimeType.includes("png") ? "png" : out.mimeType.includes("webp") ? "webp" : "jpg";
  const saved = await saveFile(`orders/${ref}/artwork-${String(row.position + 1).padStart(2, "0")}-${Date.now()}.${ext}`, out.data, out.mimeType);
  await run(
    "UPDATE order_photos SET art_url = ?, art_pathname = ?, art_status = 'done', art_error = NULL, art_updated_at = datetime('now') WHERE id = ?",
    saved.url,
    saved.pathname,
    row.id,
  );
  return { ok: true, status: "done" };
}

/** Removes the artwork so printing falls back to the automatic sketch. */
export async function clearArtwork(ref: string, photoId: number) {
  await run(
    "UPDATE order_photos SET art_url = NULL, art_pathname = NULL, art_status = NULL, art_error = NULL, art_updated_at = datetime('now') WHERE id = ? AND order_id = (SELECT id FROM orders WHERE ref = ?)",
    photoId,
    ref,
  );
}
