import React from "react";
import type { OrnamentKey } from "./schema";

/**
 * Code-generated ornaments. Every shape is computed here, so there are no
 * third-party art files and no licence to track. Each ornament draws its
 * strokes as `progress` goes 0 -> 1, and fades its fills in over the second
 * half, which gives the "line drawing" reveal.
 */

export type OrnamentProps = {
  color: string;
  secondary: string;
  progress: number;
};

const clamp = (v: number) => Math.max(0, Math.min(1, v));

function stroke(progress: number, color: string, width: number) {
  return {
    fill: "none",
    stroke: color,
    strokeWidth: width,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    pathLength: 1,
    strokeDasharray: 1,
    strokeDashoffset: 1 - clamp(progress),
  };
}

const fillOpacity = (progress: number) => clamp((progress - 0.45) / 0.55);

/** Point and tangent angle on a cubic bezier. */
function bezier(
  p0: [number, number], p1: [number, number], p2: [number, number], p3: [number, number], t: number,
) {
  const mt = 1 - t;
  const x = mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0];
  const y = mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1];
  const dx = 3 * mt ** 2 * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t ** 2 * (p3[0] - p2[0]);
  const dy = 3 * mt ** 2 * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t ** 2 * (p3[1] - p2[1]);
  return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/** Almond-shaped petal pointing along +y, base at origin. */
const petalPath = (len: number, wid: number) =>
  `M0 0 C ${wid} ${len * 0.3}, ${wid} ${len * 0.7}, 0 ${len} C ${-wid} ${len * 0.7}, ${-wid} ${len * 0.3}, 0 0 Z`;

/* ---------------------------------------------------------------- */

const Mandala: React.FC<OrnamentProps> = ({ color, secondary, progress }) => {
  const p1 = clamp(progress * 1.6);
  const p2 = clamp(progress * 1.6 - 0.25);
  const p3 = clamp(progress * 1.6 - 0.5);
  const fo = fillOpacity(progress);
  return (
    <svg viewBox="-100 -100 200 200" width="100%" style={{ overflow: "visible", display: "block" }}>
      <circle r={96} {...stroke(p1, color, 0.8)} />
      <circle r={90} {...stroke(p1, color, 0.4)} />
      {Array.from({ length: 32 }, (_, i) => (
        <g key={`o${i}`} transform={`rotate(${(i * 360) / 32}) translate(0 -93)`}>
          <circle r={1.6} fill={color} opacity={fo} />
        </g>
      ))}
      {Array.from({ length: 24 }, (_, i) => (
        <g key={`a${i}`} transform={`rotate(${(i * 360) / 24}) translate(0 -88) rotate(180)`}>
          <path d={petalPath(20, 6)} {...stroke(p2, color, 0.7)} />
          <path d={petalPath(20, 6)} fill={secondary} opacity={fo * 0.35} />
        </g>
      ))}
      <circle r={66} {...stroke(p2, color, 0.6)} />
      {Array.from({ length: 16 }, (_, i) => (
        <g key={`b${i}`} transform={`rotate(${(i * 360) / 16 + 11.25}) translate(0 -64) rotate(180)`}>
          <path d={petalPath(30, 9)} {...stroke(p2, color, 0.8)} />
          <path d={petalPath(18, 4)} transform="translate(0 6)" fill={color} opacity={fo * 0.55} />
        </g>
      ))}
      <circle r={36} {...stroke(p3, color, 0.7)} />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={`c${i}`} transform={`rotate(${(i * 360) / 8}) translate(0 -34) rotate(180)`}>
          <path d={petalPath(26, 11)} {...stroke(p3, color, 0.9)} />
          <path d={petalPath(26, 11)} fill={secondary} opacity={fo * 0.4} />
        </g>
      ))}
      <circle r={9} {...stroke(p3, color, 1)} />
      <circle r={4} fill={color} opacity={fo} />
    </svg>
  );
};

/* ---------------------------------------------------------------- */

const FloralCorner: React.FC<OrnamentProps> = ({ color, secondary, progress }) => {
  const fo = fillOpacity(progress);
  const vines: [number, number][][] = [
    [[6, 6], [70, 4], [120, 30], [196, 18]],
    [[6, 6], [4, 70], [30, 120], [18, 196]],
    [[30, 30], [70, 34], [96, 60], [140, 58]],
    [[30, 30], [34, 70], [60, 96], [58, 140]],
  ];
  const leaves = vines.flatMap((v, vi) =>
    [0.25, 0.45, 0.65, 0.85].map((t, li) => {
      const pt = bezier(v[0], v[1], v[2], v[3], t);
      const side = (li + vi) % 2 === 0 ? 1 : -1;
      return { ...pt, side, key: `${vi}-${li}`, size: vi < 2 ? 16 : 11 };
    }),
  );
  const rosette = (cx: number, cy: number, r: number, k: string, pr: number) => (
    <g key={k} transform={`translate(${cx} ${cy})`}>
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 60})`}>
          <path d={petalPath(r, r * 0.42)} {...stroke(pr, color, 0.9)} />
          <path d={petalPath(r, r * 0.42)} fill={secondary} opacity={fo * 0.55} />
        </g>
      ))}
      <circle r={r * 0.28} fill={color} opacity={fo} />
    </g>
  );
  return (
    <svg viewBox="0 0 200 200" width="100%" style={{ overflow: "visible", display: "block" }}>
      {vines.map((v, i) => (
        <path
          key={i}
          d={`M${v[0][0]} ${v[0][1]} C ${v[1][0]} ${v[1][1]}, ${v[2][0]} ${v[2][1]}, ${v[3][0]} ${v[3][1]}`}
          {...stroke(clamp(progress * 1.4), color, i < 2 ? 1.4 : 1)}
        />
      ))}
      {leaves.map((l) => (
        <g key={l.key} transform={`translate(${l.x} ${l.y}) rotate(${l.angle + (l.side > 0 ? -50 : -130)})`}>
          <path d={petalPath(l.size, l.size * 0.35)} {...stroke(clamp(progress * 1.4 - 0.2), color, 0.8)} />
          <path d={petalPath(l.size, l.size * 0.35)} fill={color} opacity={fo * 0.5} />
        </g>
      ))}
      {rosette(30, 30, 18, "main", clamp(progress * 1.4 - 0.1))}
      {rosette(196, 18, 9, "end1", clamp(progress * 1.4 - 0.4))}
      {rosette(18, 196, 9, "end2", clamp(progress * 1.4 - 0.4))}
      {rosette(140, 58, 6, "end3", clamp(progress * 1.4 - 0.4))}
      {rosette(58, 140, 6, "end4", clamp(progress * 1.4 - 0.4))}
    </svg>
  );
};

/* ---------------------------------------------------------------- */

/** Cusped, pointed arch frame (jharokha style). */
const Arch: React.FC<OrnamentProps> = ({ color, secondary, progress }) => {
  const fo = fillOpacity(progress);
  const outer = "M10 340 L10 150 C10 90, 60 70, 100 24 C140 70, 190 90, 190 150 L190 340";
  const inner = "M24 340 L24 154 C24 104, 68 86, 100 46 C132 86, 176 104, 176 154 L176 340";
  // Scallops along the inner arch
  const left: [[number, number], [number, number], [number, number], [number, number]] = [[24, 154], [24, 104], [68, 86], [100, 46]];
  const right: [[number, number], [number, number], [number, number], [number, number]] = [[176, 154], [176, 104], [132, 86], [100, 46]];
  const scallops = [left, right].flatMap((c, ci) =>
    Array.from({ length: 7 }, (_, i) => {
      const pt = bezier(c[0], c[1], c[2], c[3], (i + 0.5) / 7);
      return <circle key={`${ci}-${i}`} cx={pt.x} cy={pt.y} r={4.2} {...stroke(clamp(progress * 1.3 - 0.3), color, 0.7)} />;
    }),
  );
  const pillarDots = [0, 1].flatMap((side) =>
    Array.from({ length: 9 }, (_, i) => (
      <circle key={`${side}-${i}`} cx={side ? 183 : 17} cy={170 + i * 19} r={1.8} fill={color} opacity={fo} />
    )),
  );
  return (
    <svg viewBox="0 0 200 340" width="100%" style={{ overflow: "visible", display: "block" }}>
      <path d={`${outer} L10 340 Z`} fill={secondary} opacity={fo * 0.12} />
      <path d={outer} {...stroke(progress, color, 2.2)} />
      <path d={inner} {...stroke(clamp(progress * 1.2 - 0.1), color, 1)} />
      {scallops}
      {pillarDots}
      {/* Finial */}
      <g transform="translate(100 24)">
        <path d={petalPath(18, 6)} transform="rotate(180)" {...stroke(clamp(progress * 1.4 - 0.4), color, 1)} />
        <path d={petalPath(18, 6)} transform="rotate(180)" fill={color} opacity={fo} />
        <circle cy={-22} r={2.4} fill={color} opacity={fo} />
      </g>
    </svg>
  );
};

/* ---------------------------------------------------------------- */

const LotusDivider: React.FC<OrnamentProps> = ({ color, secondary, progress }) => {
  const fo = fillOpacity(progress);
  const line = clamp(progress * 1.3);
  return (
    <svg viewBox="0 0 400 70" width="100%" style={{ overflow: "visible", display: "block" }}>
      <path d="M160 48 L8 48" {...stroke(line, color, 1.2)} />
      <path d="M240 48 L392 48" {...stroke(line, color, 1.2)} />
      <path d="M150 54 L60 54" {...stroke(line, color, 0.6)} />
      <path d="M250 54 L340 54" {...stroke(line, color, 0.6)} />
      {[20, 60, 100, 300, 340, 380].map((x) => (
        <rect key={x} x={x - 3} y={45} width={6} height={6} transform={`rotate(45 ${x} 48)`} fill={color} opacity={fo} />
      ))}
      <g transform="translate(200 52)">
        {[-64, -32, 0, 32, 64].map((a, i) => (
          <g key={a} transform={`rotate(${180 + a})`}>
            <path d={petalPath(i === 2 ? 44 : 34, i === 2 ? 12 : 10)} {...stroke(clamp(progress * 1.3 - 0.2), color, 1)} />
            <path d={petalPath(i === 2 ? 44 : 34, i === 2 ? 12 : 10)} fill={i % 2 ? secondary : color} opacity={fo * 0.5} />
          </g>
        ))}
        <path d="M-28 0 Q0 10 28 0" {...stroke(clamp(progress * 1.3 - 0.2), color, 1.2)} />
      </g>
    </svg>
  );
};

/* ---------------------------------------------------------------- */

const Paisley: React.FC<OrnamentProps> = ({ color, secondary, progress }) => {
  const fo = fillOpacity(progress);
  const outer = "M50 135 C10 130, 4 80, 24 52 C44 24, 86 22, 92 52 C96 72, 80 86, 66 78 C56 72, 60 58, 70 60";
  const inner = "M50 122 C22 118, 18 84, 32 64 C46 44, 74 42, 78 58";
  return (
    <svg viewBox="0 0 100 140" width="100%" style={{ overflow: "visible", display: "block" }}>
      <path d={outer} {...stroke(progress, color, 1.6)} />
      <path d={inner} {...stroke(clamp(progress * 1.2 - 0.15), color, 0.9)} />
      <path d="M50 135 C10 130, 4 80, 24 52 C44 24, 86 22, 92 52 C96 72, 80 86, 66 78 C56 90, 60 120, 50 135 Z" fill={secondary} opacity={fo * 0.25} />
      {[[40, 100], [34, 86], [42, 72], [54, 62], [48, 88]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2.4} fill={color} opacity={fo} />
      ))}
    </svg>
  );
};

/* ---------------------------------------------------------------- */

/** A hanging string of beads ending in a small bell. */
const HangingBells: React.FC<OrnamentProps> = ({ color, secondary, progress }) => {
  const fo = fillOpacity(progress);
  return (
    <svg viewBox="0 0 60 300" width="100%" style={{ overflow: "visible", display: "block" }}>
      <path d="M30 0 L30 232" {...stroke(progress, color, 1)} />
      {Array.from({ length: 9 }, (_, i) => (
        <g key={i} transform={`translate(30 ${18 + i * 24})`} opacity={clamp(progress * 9 - i)}>
          {i % 3 === 2 ? (
            <path d={petalPath(16, 6)} transform="translate(0 -8)" fill={secondary} />
          ) : (
            <circle r={4} fill={color} />
          )}
        </g>
      ))}
      <g transform="translate(30 232)" opacity={fo}>
        <path d="M-16 40 C-16 14, -10 2, 0 0 C10 2, 16 14, 16 40 Z" fill={color} />
        <path d="M-20 40 L20 40" stroke={color} strokeWidth={3} strokeLinecap="round" />
        <circle cy={46} r={4} fill={secondary} />
      </g>
    </svg>
  );
};

/* ---------------------------------------------------------------- */

/** Double rule border with corner diamonds, sized for a 9:16 canvas. */
const Frame: React.FC<OrnamentProps> = ({ color, secondary, progress }) => {
  const fo = fillOpacity(progress);
  const corners: [number, number][] = [[30, 30], [870, 30], [30, 1570], [870, 1570]];
  return (
    <svg viewBox="0 0 900 1600" width="100%" style={{ overflow: "visible", display: "block" }}>
      <rect x={30} y={30} width={840} height={1540} rx={6} {...stroke(progress, color, 3)} />
      <rect x={48} y={48} width={804} height={1504} rx={4} {...stroke(clamp(progress * 1.2 - 0.1), color, 1.2)} />
      {corners.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(45)`} opacity={fo}>
          <rect x={-14} y={-14} width={28} height={28} fill={color} />
          <rect x={-7} y={-7} width={14} height={14} fill={secondary} />
        </g>
      ))}
    </svg>
  );
};

export const ORNAMENTS: Record<OrnamentKey, React.FC<OrnamentProps>> = {
  mandala: Mandala,
  floralCorner: FloralCorner,
  arch: Arch,
  lotusDivider: LotusDivider,
  paisley: Paisley,
  hangingBells: HangingBells,
  frame: Frame,
};
