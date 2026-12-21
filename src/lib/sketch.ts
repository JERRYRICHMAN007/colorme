/**
 * On-device photo → colouring-sketch conversion.
 * Runs in the visitor's browser only: images are never uploaded or stored.
 */

export type SketchMode = "lines" | "pencil";
export type SketchSource = HTMLImageElement | HTMLCanvasElement;
const dims = (img: SketchSource) => (img instanceof HTMLImageElement ? [img.naturalWidth, img.naturalHeight] : [img.width, img.height]);

function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  if (r < 1) return src.slice();
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  const d = r * 2 + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    const row = y * w;
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / d;
      acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / d;
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}
const gauss = (s: Float32Array, w: number, h: number, r: number) => boxBlur(boxBlur(boxBlur(s, w, h, r), w, h, r), w, h, r);


/** Kuwahara filter via integral images: each pixel takes the mean of its least-varied quadrant. */
function kuwahara(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const W = w + 1;
  const S = new Float64Array(W * (h + 1));
  const Q = new Float64Array(W * (h + 1));
  for (let y = 0; y < h; y++) {
    let rs = 0, rq = 0;
    for (let x = 0; x < w; x++) {
      const v = src[y * w + x];
      rs += v;
      rq += v * v;
      S[(y + 1) * W + x + 1] = S[y * W + x + 1] + rs;
      Q[(y + 1) * W + x + 1] = Q[y * W + x + 1] + rq;
    }
  }
  const out = new Float32Array(w * h);
  const rect = (x0: number, y0: number, x1: number, y1: number) => {
    x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w - 1, x1); y1 = Math.min(h - 1, y1);
    const n = (x1 - x0 + 1) * (y1 - y0 + 1);
    const a = y0 * W + x0, b = y0 * W + x1 + 1, c = (y1 + 1) * W + x0, d = (y1 + 1) * W + x1 + 1;
    const sum = S[d] - S[b] - S[c] + S[a];
    const sq = Q[d] - Q[b] - Q[c] + Q[a];
    const m = sum / n;
    return [m, sq / n - m * m];
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let best = Infinity, mean = src[y * w + x];
      for (const [m, v] of [rect(x - r, y - r, x, y), rect(x, y - r, x + r, y), rect(x - r, y, x, y + r), rect(x, y, x + r, y + r)]) {
        if (v < best) { best = v; mean = m; }
      }
      out[y * w + x] = mean;
    }
  }
  return out;
}

/** Whitens dark blobs smaller than minArea pixels. */
function removeSpecks(out: Uint8ClampedArray, w: number, h: number, minArea: number) {
  const seen = new Uint8Array(w * h);
  const stack: number[] = [];
  const comp: number[] = [];
  for (let i = 0; i < out.length; i++) {
    if (seen[i] || out[i] > 200) continue;
    stack.length = 0; comp.length = 0;
    stack.push(i); seen[i] = 1;
    while (stack.length) {
      const p = stack.pop()!;
      comp.push(p);
      const x = p % w, y = (p - x) / w;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const q = ny * w + nx;
        if (!seen[q] && out[q] <= 200) { seen[q] = 1; stack.push(q); }
      }
    }
    if (comp.length < minArea) for (const p of comp) out[p] = 255;
  }
}

/** Draws `img` into `canvas` as a colouring sketch. */
export function drawSketch(img: SketchSource, canvas: HTMLCanvasElement, mode: SketchMode, detail: number, strength: number, max = 760) {
  const [nw, nh] = dims(img);
  const scale = Math.min(1, max / Math.max(nw, nh));
  const w = Math.max(1, Math.round(nw * scale));
  const h = Math.max(1, Math.round(nh * scale));
  const k = Math.max(1, Math.round(Math.max(w, h) / 500)); // size-aware radii
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  const gray = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) gray[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];

  const out = new Uint8ClampedArray(w * h);
  if (mode === "pencil") {
    const inv = new Float32Array(w * h);
    for (let i = 0; i < inv.length; i++) inv[i] = 255 - gray[i];
    const blur = gauss(inv, w, h, Math.max(2, Math.round(9 - detail)));
    for (let i = 0; i < gray.length; i++) {
      const dodge = blur[i] >= 255 ? 255 : Math.min(255, (gray[i] * 255) / (255 - blur[i]));
      out[i] = 255 - Math.min(255, (255 - dodge) * (0.6 + strength / 4));
    }
  } else {
    // Colouring-book line art:
    //  1. Kuwahara filter flattens the photo into smooth areas (kills skin pores, fabric and leaf texture),
    //  2. soft XDoG draws one clean line along each real edge,
    //  3. small specks are removed by connected-component area.
    const r = Math.max(2, Math.round((8 - detail) * k * 0.9));
    const flat = kuwahara(gray, w, h, r);
    const s1 = gauss(flat, w, h, Math.max(1, Math.round(k * 0.7)));
    const s2 = gauss(flat, w, h, Math.max(2, Math.round(k * 1.8)));
    const t = Math.max(1.5, 8 - strength * 1.4);
    for (let i = 0; i < gray.length; i++) {
      const d = s1[i] - s2[i] + t;
      out[i] = d >= 0 ? 255 : Math.round(255 * (1 + Math.tanh(d * 0.55)));
    }
    removeSpecks(out, w, h, Math.max(10, Math.round(w * h * 0.00008)));
  }
  for (let i = 0; i < out.length; i++) {
    px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = out[i];
    px[i * 4 + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
}

/** Loads a local file into an in-memory image (object URL), without uploading it. */
export function loadLocalImage(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) return reject(new Error("Please choose an image file."));
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That image could not be opened. Try a JPG or PNG."));
    };
    img.src = url;
  });
}

/** Converts an image to a sketch and returns it as a data URL (kept in memory only). */
export function sketchToDataUrl(img: SketchSource, mode: SketchMode, detail: number, strength: number, max = 640): string {
  const c = document.createElement("canvas");
  drawSketch(img, c, mode, detail, strength, max);
  return c.toDataURL("image/jpeg", 0.88);
}
