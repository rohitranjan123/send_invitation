import { create } from "qrcode";

/**
 * A QR code as plain SVG (no canvas, no effects), so it renders the same in
 * the browser, in the video renderer and in PDFs.
 */
export function QrCode({ value, size = 160, color = "#1c1917", background = "#ffffff", title }: { value: string; size?: number; color?: string; background?: string; title?: string }) {
  const qr = create(value, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const quiet = 2;
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(x, y)) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
  return (
    <svg viewBox={`0 0 ${n + quiet * 2} ${n + quiet * 2}`} width={size} height={size} role={title ? "img" : undefined} aria-label={title} shapeRendering="crispEdges">
      <rect width="100%" height="100%" fill={background} />
      <path d={d} fill={color} />
    </svg>
  );
}
