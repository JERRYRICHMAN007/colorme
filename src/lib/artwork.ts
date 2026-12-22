import "server-only";
import { get, run } from "./db";
import { readFile, saveFile } from "./storage";
import { STYLE_REF_JPEG_BASE64 } from "./art-style-ref";

/** A portrait from the sample journal, sent as image 2 so the model copies the drawing style. */
const styleRef = () => Buffer.from(STYLE_REF_JPEG_BASE64, "base64");

/**
 * Turns a customer photo into colouring-book line art with an AI image model.
 * Runs on the server, only when an admin asks for it.
 *
 * Two engines, the first one configured is used:
 *  1. Cloudflare Workers AI, FLUX.2 (free daily allowance, roughly 80+ images a day, no card needed)
 *     Env: CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN (Workers AI permission), CLOUDFLARE_IMAGE_MODEL (optional).
 *  2. Google Gemini image model (paid per image).
 *     Env: GEMINI_API_KEY, GEMINI_IMAGE_MODEL (optional), GEMINI_IMAGE_SIZE (optional), GEMINI_API_BASE (testing only).
 * Set ARTWORK_ENGINE=gemini or =cloudflare to force one when both are configured.
 */

export const DEFAULT_IMAGE_MODEL = "gemini-nano-banana-3";
export const DEFAULT_CF_MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
export const BEST_CF_MODEL = "@cf/black-forest-labs/flux-2-klein-9b";
const cfReady = () => !!(process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN);
const geminiReady = () => !!process.env.GEMINI_API_KEY;
export function artworkEngine(): "cloudflare" | "gemini" | null {
  const forced = process.env.ARTWORK_ENGINE;
  if (forced === "gemini" && geminiReady()) return "gemini";
  if (forced === "cloudflare" && cfReady()) return "cloudflare";
  return cfReady() ? "cloudflare" : geminiReady() ? "gemini" : null;
}
export const artworkEnabled = () => artworkEngine() !== null;
export const artworkEngineLabel = () =>
  artworkEngine() === "cloudflare" ? "Cloudflare FLUX.2 (free daily allowance)" : artworkEngine() === "gemini" ? "Google Gemini (paid per image)" : "not set up";
const model = () => process.env.GEMINI_IMAGE_MODEL || DEFAULT_IMAGE_MODEL;

export type ArtResult = { ok: true; status: "done" } | { ok: false; error: string };

// Tested on real customer photos (Dec 2026):
// - Standard (small model): the style described in words. Showing it the sample portrait made it copy that
//   person's face, glasses and earrings, so the small model never gets the example.
// - Best likeness (larger model): the sample portrait as image 2 gives the fine ink hatching of the printed journal
//   while keeping the customer's face.
// Never ask for accessories generally (glasses, earrings…): the model then adds them to everyone.
const STYLE =
  "bold confident black ink outlines of varied weight, high contrast, hair drawn in solid black with fine texture lines, " +
  "detailed expressive eyes, eyebrows, nose and lips with small fine ink hatching strokes for shape, crisp clothing folds, " +
  "like a premium hand-inked adult colouring book portrait";

function prompt(people: "one" | "two", note: string, withExample: boolean) {
  const who = people === "two" ? "the two people" : "the person";
  const framing = people === "two" ? "side by side, couple portrait from the head to the chest" : "head and chest portrait";
  // Tested Dec 2026: these identity lines keep small, distant faces recognisable (without them the model drifts to a generic face).
  const identity =
    `It must be recognisably the same real ${people === "two" ? "people" : "person"}: keep the exact face shape, the size and position of the eyes, nose, mouth, ears and hairline, and their real ethnicity and features. ` +
    "Keep the hair exactly as in the photo, same length and texture; never straighten or restyle it. ";
  const keep =
    identity +
    `Keep the real face of ${who}: the same face shape, ethnicity, features, hairstyle, expression, pose and outfit exactly, including any pattern on the clothes as outlined shapes. ` +
    "Do not change or lighten the face. Add nothing that is not in the photo. " +
    "Skin and clothes stay white inside black outlines so they can be coloured in. Pure white background, no grey fills, no colour, no text, no border.";
  const lines = withExample
    ? [
        `Draw ${who} from image 1 as a black and white colouring book ${framing} in exactly the same art style as image 2: ${STYLE}.`,
        "Image 2 is only a style example: do not copy its person, face, hair, glasses, earrings, watch or pose.",
        keep,
      ]
    : [`Turn this photo into a black and white colouring book line drawing of ${who}, ${framing}. Style: ${STYLE}.`, keep];
  if (note) lines.push(`Also: ${note}`);
  return lines.join(" ");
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
      contents: [{ role: "user", parts: [{ text }, { inlineData: { mimeType, data: image.toString("base64") } }, { inlineData: { mimeType: "image/jpeg", data: STYLE_REF_JPEG_BASE64 } }] }],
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

type CfResponse = { success?: boolean; result?: { image?: string }; image?: string; errors?: { code?: number; message?: string }[] };

/** Cloudflare Workers AI, FLUX.2: prompt + reference photo in, base64 image out. */
async function callCloudflare(image: Buffer, mimeType: string, text: string, best = false): Promise<{ data: Buffer; mimeType: string } | { error: string }> {
  const form = new FormData();
  form.append("prompt", text);
  form.append("input_image_0", new Blob([new Uint8Array(image)], { type: mimeType }), mimeType.includes("png") ? "photo.png" : "photo.jpg");
  if (best) form.append("input_image_1", new Blob([new Uint8Array(styleRef())], { type: "image/jpeg" }), "style.jpg");
  form.append("width", "768");
  form.append("height", "1024");
  const modelId = best ? BEST_CF_MODEL : process.env.CLOUDFLARE_IMAGE_MODEL || DEFAULT_CF_MODEL;
  const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(process.env.CLOUDFLARE_ACCOUNT_ID!)}/ai/run/${modelId}`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
      body: form,
      signal: AbortSignal.timeout(110_000),
    });
  } catch (e) {
    return { error: `Cloudflare: ${e instanceof Error ? e.message : "network error"}` };
  }
  const type = res.headers.get("content-type") || "";
  if (res.ok && type.startsWith("image/")) return { data: Buffer.from(await res.arrayBuffer()), mimeType: type };
  const json = (await res.json().catch(() => ({}))) as CfResponse;
  const b64 = json.result?.image || json.image;
  if (res.ok && b64) return { data: Buffer.from(b64, "base64"), mimeType: "image/png" };
  const msg = json.errors?.map((e) => e.message).filter(Boolean).join("; ") || "request failed";
  if (res.status === 429 || /neuron|daily|limit|quota/i.test(msg)) return { error: "Today's free Cloudflare allowance is used up. It resets at midnight UTC; try again tomorrow, or use the sketch." };
  return { error: `Cloudflare error ${res.status}: ${msg}` };
}

/**
 * Print clean-up: pure black lines on white (removes any tint, light grey wash and JPEG noise).
 * Returns how much of the page was colour or mid-grey, so a bad result can be retried.
 */
async function cleanUp(img: Buffer): Promise<{ data: Buffer; mimeType: string; colour: number; grey: number } | null> {
  try {
    const sharp = (await import("sharp")).default;
    const { data, info } = await sharp(img).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    let colour = 0, grey = 0;
    const n = info.width * info.height;
    const out = Buffer.alloc(n);
    for (let i = 0; i < n; i++) {
      const R = data[i * 3], G = data[i * 3 + 1], B = data[i * 3 + 2];
      const max = Math.max(R, G, B), min = Math.min(R, G, B);
      if (max - min > 60) colour++;
      const l = 0.299 * R + 0.587 * G + 0.114 * B;
      if (l > 70 && l < 190) grey++;
      out[i] = l >= 215 ? 255 : l <= 45 ? 0 : Math.round(((l - 45) / 170) * 255); // whiten wash, deepen ink
    }
    const png = await sharp(out, { raw: { width: info.width, height: info.height, channels: 1 } }).png({ compressionLevel: 9 }).toBuffer();
    return { data: png, mimeType: "image/png", colour: colour / n, grey: grey / n };
  } catch {
    return null; // image library unavailable: keep the model's image as it is
  }
}

/** The AI drawing step shared by customer previews and admin artwork: model call, print clean-up, one retry. */
export async function drawLineArt(
  source: Buffer,
  type: string,
  people: "one" | "two",
  note = "",
  best = false,
): Promise<{ data: Buffer; mimeType: string } | { error: string }> {
  const engine = artworkEngine();
  if (!engine) return { error: "Artwork isn't set up yet." };
  const withExample = engine === "gemini" || best;
  const text = prompt(people, note.slice(0, 500), withExample);
  const run1 = (t: string) => (engine === "cloudflare" ? callCloudflare(source, type, t, best) : callGemini(source, type, t));
  let out = await run1(text);
  // Cloudflare's safety filter sometimes flags an ordinary portrait at random: one more try usually passes
  if ("error" in out && /flagged/i.test(out.error)) out = await run1(text);
  if ("error" in out) return /flagged/i.test(out.error) ? { error: "The AI couldn't draw this photo. Please try another photo." } : out;
  let clean = await cleanUp(out.data);
  // colour kept or big grey fills: try once more with a firmer instruction, keep the better one
  if (clean && (clean.colour > 0.03 || clean.grey > 0.35)) {
    const again = await run1(text + " Absolutely no colour and no grey or black filled areas: only black outlines on white.");
    if (!("error" in again)) {
      const c2 = await cleanUp(again.data);
      if (c2 && c2.colour + c2.grey < clean.colour + clean.grey) clean = c2;
    }
  }
  if (clean) out = { data: clean.data, mimeType: clean.mimeType };
  return out;
}

/** Generates (or regenerates) the artwork for one order photo and stores it. */
export async function generateArtwork(ref: string, photoId: number, note = "", opts: { crop?: Buffer; best?: boolean } = {}): Promise<ArtResult> {
  const engine = artworkEngine();
  if (!engine) return { ok: false, error: "Artwork isn't set up yet: add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (free) to the environment." };
  const row = await get<{ id: number; url: string; position: number; person: string | null; content_type: string | null; kind: string }>(
    "SELECT p.id, p.url, p.position, p.person, p.content_type, o.kind FROM order_photos p JOIN orders o ON o.id = p.order_id WHERE o.ref = ? AND p.id = ?",
    ref,
    photoId,
  );
  if (!row) return { ok: false, error: "Photo not found." };
  const file = await readFile(row.url);
  if (!file) return { ok: false, error: "The original photo is missing from storage." };

  const people = row.kind === "couple" && row.person === "both" ? "two" : "one";
  const source = opts.crop || (await toBuffer(file.body));
  const type = opts.crop ? "image/jpeg" : file.contentType || row.content_type || "image/jpeg";
  const out = await drawLineArt(source, type, people, note, !!opts.best);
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
