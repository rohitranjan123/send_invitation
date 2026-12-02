import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * Preview watermark: quiet to look at, hard to clean up.
 *  - a fine, evenly spaced grid of small light text across the whole frame,
 *    so every part of the design (names, faces, art) is covered;
 *  - it drifts slowly, so no two frames carry the same pattern, which is
 *    what defeats AI clean-up tools (they rely on repeating, still marks);
 *  - a very faint hatch underneath, and one thin "PREVIEW" mark that glides
 *    through the middle;
 *  - a slim footer line.
 * Thin type and low contrast keep the invite pleasant to watch in a preview.
 */
export const Watermark: React.FC<{ label?: string }> = ({ label = "Invite Studio" }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const u = width / 1080;
  const t = frame / fps;

  const rows = 16;
  const drift = ((t * 14) % 260) * u; // slow, continuous movement

  const hatch = useMemo(() => {
    const step = 34 * u;
    let d = "";
    for (let x = -height; x < width + height; x += step) d += `M${x} 0L${x + height} ${height}`;
    return d;
  }, [width, height, u]);

  const line: React.CSSProperties = {
    whiteSpace: "nowrap",
    fontFamily: "Helvetica, Arial, sans-serif",
    fontWeight: 600,
    fontSize: 22 * u,
    letterSpacing: 7 * u,
    color: "rgba(255,255,255,0.17)",
    textShadow: `0 0 ${2 * u}px rgba(0,0,0,0.12)`,
  };

  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {/* Very faint hatch */}
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, opacity: 0.05 }}>
        <path d={hatch} stroke="#fff" strokeWidth={1 * u} />
      </svg>

      {/* Fine drifting text grid */}
      <AbsoluteFill style={{ transform: "rotate(-30deg) scale(1.75)", display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} style={{ ...line, transform: `translateX(${(i % 2 ? -130 : 0) * u + (i % 2 ? -drift : drift)}px)` }}>
            {"INVITE STUDIO · PREVIEW · ".repeat(6)}
          </div>
        ))}
      </AbsoluteFill>

      {/* One thin mark gliding through the middle, over the names */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: height * (0.42 + 0.08 * Math.sin(t * 0.6)),
          transform: `translateX(-50%) rotate(-8deg)`,
          padding: `${8 * u}px ${26 * u}px`,
          border: `${1.5 * u}px solid rgba(255,255,255,0.28)`,
          borderRadius: 999,
          fontFamily: "Helvetica, Arial, sans-serif",
          fontWeight: 500,
          fontSize: 30 * u,
          letterSpacing: 14 * u,
          color: "rgba(255,255,255,0.3)",
          textShadow: `0 0 ${3 * u}px rgba(0,0,0,0.2)`,
        }}
      >
        PREVIEW
      </div>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: height * 0.035,
          background: "linear-gradient(to top, rgba(15,8,8,0.55), rgba(15,8,8,0.25))",
          color: "rgba(255,255,255,0.85)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Helvetica, Arial, sans-serif",
          fontSize: 22 * u,
          letterSpacing: 3 * u,
        }}
      >
        Preview · {label}
      </div>
    </AbsoluteFill>
  );
};
