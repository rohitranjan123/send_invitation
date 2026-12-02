import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Preview watermark, built to resist AI clean-up tools:
 *  - two crossing layers of text at different angles and sizes, drifting
 *    slowly in opposite directions, so no frame shows the same pattern;
 *  - light text with a dark outline, so it shows on light and dark art;
 *  - a fine diagonal hatch across the whole frame, which inpainting can't
 *    "fill from the surroundings" because the surroundings are hatched too;
 *  - "PREVIEW" seals that travel through the middle, over the names;
 *  - the footer band.
 * Removing it would mean repainting every frame; buying is easier.
 */
export const Watermark: React.FC<{ label?: string }> = ({ label = "Invite Studio" }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const u = width / 1080;
  const t = frame / fps;

  const text = (size: number, opacity: number, spacing: number): React.CSSProperties => ({
    whiteSpace: "nowrap" as const,
    fontFamily: "Helvetica, Arial, sans-serif",
    fontWeight: 800,
    fontSize: size * u,
    letterSpacing: spacing * u,
    color: `rgba(255,255,255,${opacity})`,
    WebkitTextStroke: `${1.6 * u}px rgba(0,0,0,${opacity * 0.6})`,
  });

  const rowsA = 11;
  const rowsB = 8;
  const hatch = useMemo(() => {
    const step = 26 * u;
    let d = "";
    for (let x = -height; x < width + height; x += step) d += `M${x} 0L${x + height} ${height}`;
    return d;
  }, [width, height, u]);

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* Fine hatch over everything */}
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, opacity: 0.11 }}>
        <path d={hatch} stroke="#fff" strokeWidth={1.4 * u} />
        <path d={hatch} stroke="#000" strokeWidth={0.7 * u} transform={`translate(${6 * u} 0)`} />
      </svg>

      {/* Layer A: dense rows at -30°, drifting right */}
      <AbsoluteFill style={{ transform: "rotate(-30deg) scale(1.7)", display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
        {Array.from({ length: rowsA }, (_, i) => {
          const style = text(i % 3 === 0 ? 54 : 40, 0.2 + (i % 4) * 0.04, 10);
          return (
            <div key={i} style={{ ...style, transform: `translateX(${((i % 2 ? -1 : 1) * 160 + ((t * 18 * (i % 2 ? 1 : -1)) % 320)) * u}px)` }}>
              PREVIEW · INVITE STUDIO · PREVIEW · INVITE STUDIO · PREVIEW
            </div>
          );
        })}
      </AbsoluteFill>

      {/* Layer B: sparser rows at +22°, drifting the other way */}
      <AbsoluteFill style={{ transform: "rotate(22deg) scale(1.6)", display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
        {Array.from({ length: rowsB }, (_, i) => {
          return (
            <div key={i} style={{ ...text(30, 0.16, 14), transform: `translateX(${((-t * 24 + i * 90) % 400) * u}px)` }}>
              NOT FOR SHARING · PREVIEW · NOT FOR SHARING
            </div>
          );
        })}
      </AbsoluteFill>

      {/* Seals travelling through the middle, where the names usually are */}
      {[0, 1, 2].map((k) => {
        const x = (((t * 70 + k * 380) * u) % (width + 360 * u)) - 180 * u;
        const y = height * (0.32 + k * 0.14) + Math.sin(t * 1.3 + k) * 40 * u;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: 300 * u,
              height: 300 * u,
              marginLeft: -150 * u,
              marginTop: -150 * u,
              borderRadius: "50%",
              border: `${6 * u}px solid rgba(255,255,255,0.32)`,
              boxShadow: `0 0 0 ${3 * u}px rgba(0,0,0,0.18), inset 0 0 0 ${3 * u}px rgba(0,0,0,0.18)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `rotate(${-18 + k * 12}deg)`,
              fontFamily: "Helvetica, Arial, sans-serif",
              fontWeight: 900,
              fontSize: 56 * u,
              letterSpacing: 6 * u,
              color: "rgba(255,255,255,0.4)",
              WebkitTextStroke: `${2 * u}px rgba(0,0,0,0.25)`,
            }}
          >
            PREVIEW
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: height * 0.05,
          background: "rgba(20,10,10,0.66)",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Helvetica, Arial, sans-serif",
          fontSize: 30 * u,
          letterSpacing: 2 * u,
        }}
      >
        Preview made with {label} · buy to remove
      </div>
    </AbsoluteFill>
  );
};
