"use client";

import { useRef } from "react";

type Props = {
  peaks: number[];
  duration: number;
  height?: number;
  /** Selected range in seconds; omit for a plain waveform. */
  selection?: { start: number; end: number };
  onSelectionChange?: (start: number, end: number) => void;
  /** Playhead in seconds. */
  playhead?: number | null;
  minLength?: number;
};

/**
 * Waveform with an optional draggable selection: drag either edge to trim,
 * or the middle to slide the whole window.
 */
export function Waveform({ peaks, duration, height = 56, selection, onSelectionChange, playhead, minLength = 3 }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const W = peaks.length;

  const toSeconds = (clientX: number) => {
    const r = ref.current!.getBoundingClientRect();
    return Math.max(0, Math.min(duration, ((clientX - r.left) / r.width) * duration));
  };

  const beginDrag = (mode: "start" | "end" | "move", e: React.PointerEvent) => {
    if (!selection || !onSelectionChange) return;
    e.preventDefault();
    e.stopPropagation();
    const origin = toSeconds(e.clientX);
    const { start, end } = selection;
    const move = (ev: PointerEvent) => {
      const t = toSeconds(ev.clientX);
      if (mode === "start") onSelectionChange(Math.min(t, end - minLength), end);
      else if (mode === "end") onSelectionChange(start, Math.max(t, start + minLength));
      else {
        const len = end - start;
        const s = Math.max(0, Math.min(duration - len, start + (t - origin)));
        onSelectionChange(s, s + len);
      }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const sx = selection ? (selection.start / duration) * W : 0;
  const ex = selection ? (selection.end / duration) * W : W;

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} 100`}
      preserveAspectRatio="none"
      className="block w-full touch-none select-none"
      style={{ height }}
      onPointerDown={(e) => {
        // Clicking outside the selection moves it there
        if (!selection || !onSelectionChange) return;
        const t = toSeconds(e.clientX);
        const len = selection.end - selection.start;
        const s = Math.max(0, Math.min(duration - len, t - len / 2));
        onSelectionChange(s, s + len);
      }}
    >
      {peaks.map((p, i) => {
        const h = Math.max(2, p * 92);
        const inside = !selection || (i >= sx && i <= ex);
        return <rect key={i} x={i + 0.15} y={50 - h / 2} width={0.7} height={h} className={inside ? "fill-[#9b2335]" : "fill-stone-300"} />;
      })}
      {selection && (
        <>
          <rect x={sx} y={0} width={ex - sx} height={100} className="cursor-grab fill-[#9b2335]/10" onPointerDown={(e) => beginDrag("move", e)} />
          {[sx, ex].map((x, i) => (
            <g key={i} className="cursor-ew-resize" onPointerDown={(e) => beginDrag(i === 0 ? "start" : "end", e)}>
              <rect x={x - 4} y={0} width={8} height={100} fill="transparent" />
              <rect x={x - 0.6} y={0} width={1.2} height={100} className="fill-stone-900" />
            </g>
          ))}
        </>
      )}
      {playhead != null && <rect x={(playhead / duration) * W - 0.4} y={0} width={0.8} height={100} className="fill-sky-600" />}
    </svg>
  );
}
