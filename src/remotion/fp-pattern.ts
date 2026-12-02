/**
 * Invisible fingerprint for paid files. Each order gets its own pattern of
 * slightly lighter and slightly darker squares across the whole frame,
 * too faint to see (about 1.5% brightness), but measurable: comparing a
 * leaked video or image with every order's pattern shows which order it
 * came from, even after re-encoding, resizing or a screen recording.
 * The same code draws it (video, PDF) and reads it (scripts/fingerprint.ts).
 */
export const FP_COLS = 54;
export const FP_ROWS = 96;

/** Deterministic ±1 pattern for an order id. */
export function fingerprintPattern(id: string): Int8Array {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  let a = h >>> 0;
  const out = new Int8Array(FP_COLS * FP_ROWS);
  for (let i = 0; i < out.length; i++) {
    // mulberry32
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    out[i] = ((t ^ (t >>> 14)) >>> 0) & 1 ? 1 : -1;
  }
  return out;
}
