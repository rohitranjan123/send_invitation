import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";

/**
 * "Dear Sharma ji and family" over the opening seconds, for personal
 * invite links. Uses the template's look only through a soft dark band.
 */
export const GuestGreeting: React.FC<{ name: string }> = ({ name }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const unit = width / 1080;
  const opacity = interpolate(frame, [0, 0.6 * fps, 3.6 * fps, 4.4 * fps], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (opacity <= 0) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", justifyContent: "flex-start", alignItems: "center", paddingTop: 140 * unit, opacity }}>
      <div
        style={{
          padding: `${18 * unit}px ${44 * unit}px`,
          borderRadius: 999,
          background: "rgba(20,8,10,0.55)",
          color: "#fdf3dc",
          fontFamily: "Georgia, serif",
          fontSize: 44 * unit,
          letterSpacing: 1 * unit,
          maxWidth: "86%",
          textAlign: "center",
          boxShadow: `0 ${10 * unit}px ${30 * unit}px rgba(0,0,0,0.3)`,
        }}
      >
        Dear {name},
      </div>
    </AbsoluteFill>
  );
};
