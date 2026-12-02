/**
 * A second watermark over the live preview, drawn by the page rather than by
 * the video itself: switching one off in the browser's tools still leaves
 * the other. Purely visual; downloads are watermarked by the server.
 */
const PATTERN = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='140'><g transform='rotate(-28 110 70)' font-family='Helvetica,Arial,sans-serif' font-weight='600' font-size='12' letter-spacing='3'><text x='-20' y='60' fill='rgba(255,255,255,0.16)'>PREVIEW · INVITE STUDIO</text><text x='60' y='130' fill='rgba(255,255,255,0.12)'>PREVIEW</text></g></svg>`,
)}")`;

export function PreviewShield() {
  return <div aria-hidden className="pointer-events-none absolute inset-0 z-10 select-none" style={{ backgroundImage: PATTERN, backgroundSize: "160px 100px" }} />;
}
