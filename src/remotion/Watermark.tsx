import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";

/**
 * Preview watermark: a light diagonal "PREVIEW" pattern and a footer band.
 * Shown until the invite is bought, so buyers see exactly what they pay to remove.
 */
export const Watermark: React.FC<{ label?: string }> = ({ label = "Invite Studio" }) => {
  const { width, height } = useVideoConfig();
  const unit = width / 1080;
  const rows = 7;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ transform: "rotate(-30deg) scale(1.5)", display: "flex", flexDirection: "column", justifyContent: "space-around" }}>
        {Array.from({ length: rows }, (_, i) => (
          <div
            key={i}
            style={{
              whiteSpace: "nowrap",
              textAlign: "center",
              fontFamily: "Helvetica, Arial, sans-serif",
              fontWeight: 700,
              fontSize: 64 * unit,
              letterSpacing: 18 * unit,
              color: "rgba(255,255,255,0.22)",
              WebkitTextStroke: `${1.5 * unit}px rgba(0,0,0,0.12)`,
              transform: `translateX(${(i % 2 ? -1 : 1) * 120 * unit}px)`,
            }}
          >
            PREVIEW · PREVIEW · PREVIEW · PREVIEW
          </div>
        ))}
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: height * 0.05,
          background: "rgba(20,10,10,0.62)",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "Helvetica, Arial, sans-serif",
          fontSize: 30 * unit,
          letterSpacing: 2 * unit,
        }}
      >
        Preview made with {label}
      </div>
    </AbsoluteFill>
  );
};
