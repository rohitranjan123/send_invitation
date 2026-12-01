"use client";

/**
 * Background masks in the browser with MediaPipe (Apache 2.0):
 *  - people: the selfie multiclass model, good for portraits and couples
 *  - object: the interactive "magic touch" model; tap any subject to keep it
 * Masks are foreground confidence (0-1) per pixel at the canvas size.
 */
const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const PEOPLE = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";
const OBJECT = "https://storage.googleapis.com/mediapipe-models/interactive_segmenter/magic_touch/float32/1/magic_touch.tflite";

type Vision = typeof import("@mediapipe/tasks-vision");
let vision: Promise<{ mod: Vision; files: Awaited<ReturnType<Vision["FilesetResolver"]["forVisionTasks"]>> }> | null = null;
const load = () =>
  (vision ??= (async () => {
    const mod = await import("@mediapipe/tasks-vision");
    return { mod, files: await mod.FilesetResolver.forVisionTasks(WASM) };
  })());

let people: Promise<import("@mediapipe/tasks-vision").ImageSegmenter> | null = null;
let object: Promise<import("@mediapipe/tasks-vision").InteractiveSegmenter> | null = null;

/** Resize a mask to w x h (bilinear). */
function resize(mask: Float32Array, mw: number, mh: number, w: number, h: number) {
  if (mw === w && mh === h) return mask;
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const fy = ((y + 0.5) * mh) / h - 0.5;
    const y0 = Math.max(0, Math.floor(fy));
    const y1 = Math.min(mh - 1, y0 + 1);
    const ty = Math.min(1, Math.max(0, fy - y0));
    for (let x = 0; x < w; x++) {
      const fx = ((x + 0.5) * mw) / w - 0.5;
      const x0 = Math.max(0, Math.floor(fx));
      const x1 = Math.min(mw - 1, x0 + 1);
      const tx = Math.min(1, Math.max(0, fx - x0));
      const a = mask[y0 * mw + x0] * (1 - tx) + mask[y0 * mw + x1] * tx;
      const b = mask[y1 * mw + x0] * (1 - tx) + mask[y1 * mw + x1] * tx;
      out[y * w + x] = a * (1 - ty) + b * ty;
    }
  }
  return out;
}

/** Sharpen soft model edges into a clean but anti-aliased cut. */
function refine(mask: Float32Array) {
  for (let i = 0; i < mask.length; i++) {
    const v = Math.min(1, Math.max(0, (mask[i] - 0.3) / 0.4));
    mask[i] = v * v * (3 - 2 * v);
  }
  return mask;
}

export async function peopleMask(canvas: HTMLCanvasElement): Promise<Float32Array> {
  const { mod, files } = await load();
  people ??= mod.ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: PEOPLE, delegate: "CPU" },
    runningMode: "IMAGE",
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  });
  const seg = await people;
  const r = seg.segment(canvas);
  const m = r.confidenceMasks![0];
  const bg = m.getAsFloat32Array();
  const fg = new Float32Array(bg.length);
  for (let i = 0; i < bg.length; i++) fg[i] = 1 - bg[i];
  const out = resize(fg, m.width, m.height, canvas.width, canvas.height);
  r.close();
  return refine(out);
}

/** Keep the object under the tapped point (x, y in 0-1). */
export async function objectMask(canvas: HTMLCanvasElement, x: number, y: number): Promise<Float32Array> {
  const { mod, files } = await load();
  object ??= mod.InteractiveSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: OBJECT, delegate: "CPU" },
    outputConfidenceMasks: true,
    outputCategoryMask: false,
  });
  const seg = await object;
  const r = seg.segment(canvas, { keypoint: { x, y } });
  const m = r.confidenceMasks![0];
  const out = resize(new Float32Array(m.getAsFloat32Array()), m.width, m.height, canvas.width, canvas.height);
  r.close();
  return refine(out);
}
