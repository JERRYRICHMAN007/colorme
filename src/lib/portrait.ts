/**
 * Turns an everyday photo into a clean portrait before sketching:
 *  1. finds the person (MediaPipe pose landmarks, in the browser),
 *  2. crops to head and shoulders in a 3:4 portrait,
 *  3. whitens the background using the person mask,
 *  4. evens out exposure so dark / night photos still give clear lines.
 * If detection isn't available (old browser, offline), falls back to a centred top crop.
 * Runs entirely on the device: the photo is never sent anywhere for this step.
 */
import type { PoseLandmarker } from "@mediapipe/tasks-vision";

const MP_VERSION = "1.5.0";
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`;
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

let landmarker: Promise<PoseLandmarker | null> | null = null;

function getLandmarker() {
  if (!landmarker) {
    landmarker = (async () => {
      try {
        const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
        const files = await FilesetResolver.forVisionTasks(WASM);
        const make = (delegate: "GPU" | "CPU") =>
          PoseLandmarker.createFromOptions(files, {
            baseOptions: { modelAssetPath: MODEL, delegate },
            runningMode: "IMAGE",
            numPoses: 2,
            outputSegmentationMasks: true,
          });
        return await make("GPU").catch(() => make("CPU"));
      } catch (e) {
        console.warn("Portrait detection unavailable, using a simple crop.", e);
        return null;
      }
    })();
  }
  return landmarker;
}

/** Start downloading the detector early (e.g. when the upload step opens). */
export function warmUpPortraits() {
  void getLandmarker();
}

type Box = { x: number; y: number; w: number; h: number };

const clampBox = (b: Box, W: number, H: number): Box => {
  const w = Math.min(b.w, W);
  const h = Math.min(b.h, H);
  return { x: Math.max(0, Math.min(W - w, b.x)), y: Math.max(0, Math.min(H - h, b.y)), w, h };
};

/** 3:4 portrait box around head and shoulders, in source pixels. */
function portraitBox(poses: { x: number; y: number; visibility?: number }[][], W: number, H: number): Box | null {
  const boxes: Box[] = [];
  for (const lm of poses) {
    const p = (i: number) => ({ x: lm[i].x * W, y: lm[i].y * H, v: lm[i].visibility ?? 1 });
    const nose = p(0);
    const ls = p(11), rs = p(12), le = p(7), re = p(8);
    const shoulderW = Math.hypot(ls.x - rs.x, ls.y - rs.y);
    const earW = Math.hypot(le.x - re.x, le.y - re.y);
    const head = Math.max(earW * 1.25, shoulderW * 0.42, W * 0.04);
    const w = Math.max(shoulderW * 1.9, head * 3.4);
    const h = (w * 4) / 3;
    const cx = (ls.v > 0.4 && rs.v > 0.4 ? (ls.x + rs.x) / 2 : nose.x) * 0.5 + nose.x * 0.5;
    boxes.push({ x: cx - w / 2, y: nose.y - h * 0.36, w, h });
  }
  if (!boxes.length) return null;
  // union for couples / groups, then back to 3:4
  const x0 = Math.min(...boxes.map((b) => b.x)), y0 = Math.min(...boxes.map((b) => b.y));
  const x1 = Math.max(...boxes.map((b) => b.x + b.w)), y1 = Math.max(...boxes.map((b) => b.y + b.h));
  let w = x1 - x0, h = y1 - y0;
  if (w / h > 3 / 4) h = (w * 4) / 3; else w = (h * 3) / 4;
  return clampBox({ x: (x0 + x1) / 2 - w / 2, y: y0, w, h }, W, H);
}

function fallbackBox(W: number, H: number): Box {
  // assume the subject is centred with the face in the upper part
  let w = W, h = (W * 4) / 3;
  if (h > H) { h = H; w = (H * 3) / 4; }
  if (H > W * 1.5) { w = W * 0.8; h = (w * 4) / 3; }
  return clampBox({ x: (W - w) / 2, y: H > W ? H * 0.04 : 0, w, h }, W, H);
}

/** `sourceHeight`: how many pixels tall the head-and-chest area is in the original photo (small = blurry face). */
export type PreparedPortrait = { canvas: HTMLCanvasElement; detected: boolean; sourceHeight: number };

/** Prepare a photo for sketching. `out` is the long edge of the result in pixels. */
export async function preparePortrait(img: HTMLImageElement, out = 1400, opts: { levels?: boolean; matte?: boolean } = {}): Promise<PreparedPortrait> {
  const W = img.naturalWidth, H = img.naturalHeight;
  // detection runs on a smaller copy for speed
  const ds = Math.min(1, 1024 / Math.max(W, H));
  const small = document.createElement("canvas");
  small.width = Math.round(W * ds);
  small.height = Math.round(H * ds);
  small.getContext("2d")!.drawImage(img, 0, 0, small.width, small.height);

  let box: Box | null = null;
  let mask: Float32Array | null = null;
  const lm = await getLandmarker();
  if (lm) {
    try {
      const r = lm.detect(small);
      if (r.landmarks.length) {
        box = portraitBox(r.landmarks, W, H);
        const masks = r.segmentationMasks || [];
        if (masks.length) {
          mask = new Float32Array(small.width * small.height);
          for (const m of masks) {
            const a = m.getAsFloat32Array();
            for (let i = 0; i < a.length && i < mask.length; i++) if (a[i] > mask[i]) mask[i] = a[i];
            m.close();
          }
        }
      }
    } catch (e) {
      console.warn("Portrait detection failed for this photo.", e);
    }
  }
  const detected = !!box;
  if (!box) box = fallbackBox(W, H);

  const scale = Math.min(out / box.h, 1.6);
  const cw = Math.round(box.w * scale), ch = Math.round(box.h * scale);
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, cw, ch);
  ctx.drawImage(img, box.x, box.y, box.w, box.h, 0, 0, cw, ch);
  const data = ctx.getImageData(0, 0, cw, ch);
  const px = data.data;

  // person weight per output pixel (1 = person, 0 = background)
  const weight = new Float32Array(cw * ch).fill(1);
  if (mask && opts.matte !== false) {
    const mw = small.width, mh = small.height;
    for (let y = 0; y < ch; y++) {
      const sy = Math.min(mh - 1, Math.max(0, Math.round((box.y + (y / ch) * box.h) * ds)));
      for (let x = 0; x < cw; x++) {
        const sx = Math.min(mw - 1, Math.max(0, Math.round((box.x + (x / cw) * box.w) * ds)));
        const m = mask[sy * mw + sx];
        const t = Math.min(1, Math.max(0, (m - 0.25) / 0.5)); // soft edge
        weight[y * cw + x] = t * t * (3 - 2 * t);
      }
    }
  }

  // auto-levels on the person only, so dark photos open up
  const hist = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < cw * ch; i++) {
    if (weight[i] < 0.6) continue;
    const l = Math.round(0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]);
    hist[l]++;
    n++;
  }
  let lo = 0, hi = 255;
  if (n > 100 && opts.levels !== false) {
    let acc = 0;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * 0.02) { lo = v; break; } }
    acc = 0;
    for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * 0.02) { hi = v; break; } }
  }
  const span = opts.levels === false ? 255 : Math.max(40, hi - lo);
  for (let i = 0; i < cw * ch; i++) {
    const k = weight[i];
    for (let j = 0; j < 3; j++) {
      const v = Math.min(255, Math.max(0, ((px[i * 4 + j] - lo) * 255) / span));
      px[i * 4 + j] = v * k + 255 * (1 - k);
    }
  }
  ctx.putImageData(data, 0, 0);
  return { canvas: c, detected, sourceHeight: Math.round(box.h) };
}
