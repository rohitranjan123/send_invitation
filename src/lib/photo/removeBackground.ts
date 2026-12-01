"use client";

/**
 * Remove a photo's background in the browser with MediaPipe's selfie
 * segmentation model (Apache 2.0). The photo never leaves the device for
 * this step; the model and its runtime load from public CDNs.
 */
const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const MODEL = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";

type Segmenter = import("@mediapipe/tasks-vision").ImageSegmenter;
let segmenter: Promise<Segmenter> | null = null;

function getSegmenter() {
  segmenter ??= (async () => {
    const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
    const vision = await FilesetResolver.forVisionTasks(WASM);
    return ImageSegmenter.createFromOptions(vision, {
      baseOptions: { modelAssetPath: MODEL, delegate: "CPU" },
      runningMode: "IMAGE",
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    });
  })();
  return segmenter;
}

async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    // Revoked after decode; the decoded image stays usable
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

/** Returns a PNG of the people in the photo on a transparent background, cropped to them. */
export async function removeBackground(file: File, maxSide = 1400): Promise<Blob> {
  const img = await loadImage(file);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale);
  const h = Math.round(img.naturalHeight * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);

  const seg = await getSegmenter();
  const result = seg.segment(canvas);
  // Mask 0 is the background confidence in the multiclass selfie model
  const bg = result.confidenceMasks![0].getAsFloat32Array();
  const pixels = ctx.getImageData(0, 0, w, h);
  let minX = w, minY = h, maxX = 0, maxY = 0;
  for (let i = 0; i < w * h; i++) {
    // Soft edge: fully keep above 0.65, fade between 0.35 and 0.65
    const fg = Math.min(1, Math.max(0, (1 - bg[i] - 0.35) / 0.3));
    pixels.data[i * 4 + 3] = Math.round(fg * 255);
    if (fg > 0.1) {
      const x = i % w;
      const y = (i - x) / w;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  result.close();
  if (maxX <= minX || maxY <= minY) throw new Error("Couldn't find a person in this photo");
  ctx.putImageData(pixels, 0, 0);

  const pad = Math.round(Math.max(w, h) * 0.03);
  const cx = Math.max(0, minX - pad);
  const cy = Math.max(0, minY - pad);
  const cw = Math.min(w, maxX + pad) - cx;
  const ch = Math.min(h, maxY + pad) - cy;
  const out = document.createElement("canvas");
  out.width = cw;
  out.height = ch;
  out.getContext("2d")!.drawImage(canvas, cx, cy, cw, ch, 0, 0, cw, ch);
  return new Promise((resolve, reject) => out.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create image"))), "image/png"));
}
