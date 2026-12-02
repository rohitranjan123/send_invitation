import React, { useMemo } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { FP_COLS, FP_ROWS, fingerprintPattern } from "./fp-pattern";

/** The order's invisible fingerprint over the whole frame (see fingerprint.ts). */
export const Fingerprint: React.FC<{ id: string }> = ({ id }) => {
  const { width, height } = useVideoConfig();
  const [light, dark] = useMemo(() => {
    const p = fingerprintPattern(id);
    const cw = width / FP_COLS;
    const ch = height / FP_ROWS;
    let l = "";
    let d = "";
    for (let r = 0; r < FP_ROWS; r++)
      for (let c = 0; c < FP_COLS; c++) {
        const cell = `M${(c * cw).toFixed(1)} ${(r * ch).toFixed(1)}h${cw.toFixed(1)}v${ch.toFixed(1)}h${(-cw).toFixed(1)}z`;
        if (p[r * FP_COLS + c] > 0) l += cell;
        else d += cell;
      }
    return [l, d];
  }, [id, width, height]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }} shapeRendering="crispEdges">
        <path d={light} fill="#fff" fillOpacity={0.022} />
        <path d={dark} fill="#000" fillOpacity={0.022} />
      </svg>
    </AbsoluteFill>
  );
};
