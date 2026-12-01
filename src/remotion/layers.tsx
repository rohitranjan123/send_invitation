import React, { useMemo } from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";
import { useTypography } from "./context";
import { fontStack, glyphWidth, resolveFont, type FontKey } from "./fonts";
import { ORNAMENTS } from "./ornaments";
import type {
  BackgroundLayer,
  ImageLayer,
  OrnamentAnimation,
  OrnamentLayer,
  ParticleLayer,
  PhotoLayer,
  PropLayer,
  TextLayer,
} from "./schema";

/** Camera offset for the current scene, passed down so each layer can apply its own depth. */
export type Camera = { x: number; y: number };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Scripts whose letters join or stack, so they can't be animated letter by letter. */
const COMPLEX_SCRIPT = /[\u0600-\u06FF\u0900-\u0DFF]/;

const segmenter = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const graphemes = (s: string) => (segmenter ? Array.from(segmenter.segment(s)).length : Array.from(s).length);

/**
 * Largest font size (up to `base`) at which the text wraps into at most
 * `maxLines` lines of `width` px. Uses average glyph widths rather than
 * measuring, so the player and the renderer always agree.
 */
function fitFontSize(text: string, font: FontKey, base: number, width: number, maxLines: number, minScale: number, spacing: number) {
  const em = glyphWidth(font, text);
  const lines = text.split("\n");
  const limit = Math.max(maxLines, lines.length);
  let size = base;
  while (size > base * minScale) {
    let count = 0;
    for (const line of lines) {
      let cur = 0;
      let n = 1;
      for (const word of line.split(/\s+/).filter(Boolean)) {
        const w = graphemes(word) * (em * size + spacing);
        if (w > width) {
          n += Math.ceil(w / width) - 1; // a single word too wide counts as overflow
          cur = width;
          continue;
        }
        if (cur === 0) cur = w;
        else if (cur + size * 0.3 + w <= width) cur += size * 0.3 + w;
        else {
          n++;
          cur = w;
        }
      }
      count += n;
    }
    if (count <= limit) break;
    size *= 0.94;
  }
  return Math.max(size, base * minScale);
}

/** 1 for a 1080-wide canvas. */
function useUnit() {
  const { width } = useVideoConfig();
  return width / 1080;
}

function parallax(camera: Camera, depth: number) {
  return `translate(${camera.x * depth}px, ${camera.y * depth}px)`;
}

/* --------------------------- background --------------------------- */

export const BackgroundLayerView: React.FC<{ layer: BackgroundLayer }> = ({ layer }) => {
  const { width, height } = useVideoConfig();
  const [c1, c2 = c1, c3 = c2] = layer.colors;
  const gradient =
    layer.style === "radial"
      ? `radial-gradient(ellipse at 50% 40%, ${c1} 0%, ${c2} 55%, ${c3} 100%)`
      : `linear-gradient(180deg, ${c1} 0%, ${c2} 55%, ${c3} 100%)`;
  return (
    <AbsoluteFill style={{ background: gradient }}>
      {layer.texture !== "none" && (
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          <defs>
            {layer.texture === "lattice" ? (
              <pattern id={`tex-${layer.id}`} width={72} height={72} patternUnits="userSpaceOnUse">
                <path d="M36 0 L72 36 L36 72 L0 36 Z" fill="none" stroke={layer.textureColor} strokeWidth={1.5} />
                <circle cx={36} cy={36} r={3} fill={layer.textureColor} />
              </pattern>
            ) : (
              <pattern id={`tex-${layer.id}`} width={40} height={40} patternUnits="userSpaceOnUse">
                <circle cx={20} cy={20} r={2} fill={layer.textureColor} />
              </pattern>
            )}
          </defs>
          <rect width="100%" height="100%" fill={`url(#tex-${layer.id})`} />
        </svg>
      )}
      {layer.vignette && (
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.45) 100%)" }} />
      )}
    </AbsoluteFill>
  );
};

/* ---------------------------- ornaments --------------------------- */

function useOrnamentMotion(anim: OrnamentAnimation) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = frame - anim.delay;
  const progress = interpolate(local, [0, anim.duration], [0, 1], {
    ...clamp,
    easing: Easing.inOut(Easing.cubic),
  });
  const pop = spring({ frame: local, fps, config: { damping: 14, stiffness: 90 }, durationInFrames: anim.duration });

  let opacity = 1;
  let scale = 1;
  let rotate = 0;
  let drawProgress = 1;
  switch (anim.type) {
    case "draw":
      drawProgress = progress;
      opacity = interpolate(local, [0, 6], [0, 1], clamp);
      break;
    case "fadeIn":
      opacity = progress;
      break;
    case "scaleIn":
      opacity = interpolate(local, [0, anim.duration * 0.4], [0, 1], clamp);
      scale = interpolate(pop, [0, 1], [0.4, 1]);
      break;
    case "spinIn":
      opacity = progress;
      scale = interpolate(pop, [0, 1], [0.6, 1]);
      rotate = interpolate(progress, [0, 1], [-90, 0]);
      break;
    case "none":
      break;
  }

  const t = frame / fps;
  let loopTransform = "";
  switch (anim.loop) {
    case "rotate":
      loopTransform = `rotate(${t * 6}deg)`;
      break;
    case "float":
      loopTransform = `translateY(${Math.sin(t * 1.4) * 10}px)`;
      break;
    case "sway":
      loopTransform = `rotate(${Math.sin(t * 1.8) * 4}deg)`;
      break;
    case "pulse":
      loopTransform = `scale(${1 + Math.sin(t * 2.2) * 0.03})`;
      break;
    case "none":
      break;
  }
  return { opacity, scale, rotate, drawProgress, loopTransform };
}

export const OrnamentLayerView: React.FC<{ layer: OrnamentLayer; camera: Camera }> = ({ layer, camera }) => {
  const Ornament = ORNAMENTS[layer.ornament];
  const m = useOrnamentMotion(layer.animation);
  const flip = `scale(${layer.flipX ? -1 : 1}, ${layer.flipY ? -1 : 1})`;
  return (
    <div
      style={{
        position: "absolute",
        left: `${layer.x}%`,
        top: `${layer.y}%`,
        width: `${layer.width}%`,
        opacity: m.opacity * layer.opacity,
        transform: `translate(-50%, -50%) ${parallax(camera, layer.depth)} rotate(${layer.rotation + m.rotate}deg) scale(${m.scale}) ${m.loopTransform} ${flip}`,
        transformOrigin: layer.animation.loop === "sway" ? "50% 0%" : "50% 50%",
      }}
    >
      <Ornament color={layer.color} secondary={layer.secondaryColor ?? layer.color} progress={m.drawProgress} />
    </div>
  );
};

export const ImageLayerView: React.FC<{ layer: ImageLayer; camera: Camera }> = ({ layer, camera }) => {
  const m = useOrnamentMotion(layer.animation);
  const src = /^https?:\/\//.test(layer.src) ? layer.src : staticFile(layer.src);
  return (
    <div
      style={{
        position: "absolute",
        left: `${layer.x}%`,
        top: `${layer.y}%`,
        width: `${layer.width}%`,
        opacity: m.opacity * layer.opacity,
        transform: `translate(-50%, -50%) ${parallax(camera, layer.depth)} rotate(${layer.rotation + m.rotate}deg) scale(${m.scale}) ${m.loopTransform}`,
      }}
    >
      <Img src={src} style={{ width: "100%", display: "block" }} />
    </div>
  );
};

/* ------------------------------ photo ----------------------------- */

export const PhotoLayerView: React.FC<{ layer: PhotoLayer; camera: Camera }> = ({ layer, camera }) => {
  const m = useOrnamentMotion(layer.animation);
  const unit = useUnit();
  if (!layer.src.trim()) return null;
  const src = /^(https?:)?\//.test(layer.src) ? layer.src : staticFile(layer.src);
  const cutout = /-cutout\.png($|\?)/.test(layer.src);
  const radius = layer.shape === "circle" ? "50%" : layer.shape === "arch" ? "50% 50% 6% 6% / 34% 34% 4% 4%" : `${24 * unit}px`;
  const ring = 10 * unit;
  return (
    <div
      style={{
        position: "absolute",
        left: `${layer.x}%`,
        top: `${layer.y}%`,
        width: `${layer.width}%`,
        aspectRatio: `1 / ${layer.aspect}`,
        opacity: m.opacity * layer.opacity,
        transform: `translate(-50%, -50%) ${parallax(camera, layer.depth)} scale(${m.scale}) ${m.loopTransform}`,
      }}
    >
      {cutout ? (
        <Img src={src} style={{ width: "100%", height: "100%", objectFit: "contain", filter: `drop-shadow(0 ${12 * unit}px ${24 * unit}px rgba(0,0,0,0.35))` }} />
      ) : (
        <div
          style={{
            width: "100%",
            height: "100%",
            padding: ring,
            borderRadius: radius,
            background: `linear-gradient(145deg, ${layer.ringColor}, #fff7e0 45%, ${layer.ringColor})`,
            boxShadow: `0 ${16 * unit}px ${40 * unit}px rgba(0,0,0,0.35)`,
          }}
        >
          <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: radius, display: "block" }} />
        </div>
      )}
    </div>
  );
};

/* ------------------------------ props ----------------------------- */

/**
 * A library prop, inlined so its CSS colour variables can be themed. Its
 * stroked shapes (class "s") draw on and its fills (class "f") fade in.
 */
export const PropLayerView: React.FC<{ layer: PropLayer; camera: Camera }> = ({ layer, camera }) => {
  const m = useOrnamentMotion(layer.animation);
  if (!layer.svg) return null;
  const cls = `prop-${layer.id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const draw = m.drawProgress;
  const fillOpacity = Math.max(0, Math.min(1, (draw - 0.4) / 0.6));
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(layer.colors)) if (v) vars[`--${k}`] = v;
  const flip = `scale(${layer.flipX ? -1 : 1}, ${layer.flipY ? -1 : 1})`;
  return (
    <div
      className={cls}
      style={{
        ...vars,
        position: "absolute",
        left: `${layer.x}%`,
        top: `${layer.y}%`,
        width: `${layer.width}%`,
        opacity: m.opacity * layer.opacity,
        transform: `translate(-50%, -50%) ${parallax(camera, layer.depth)} rotate(${layer.rotation + m.rotate}deg) scale(${m.scale}) ${m.loopTransform} ${flip}`,
        transformOrigin: layer.animation.loop === "sway" ? "50% 0%" : "50% 50%",
      }}
    >
      {draw < 1 && (
        <style>{`.${cls} svg{overflow:visible}.${cls} .s{stroke-dasharray:1;stroke-dashoffset:${1 - draw}}.${cls} .f{opacity:${fillOpacity}}`}</style>
      )}
      <div
        style={{ width: "100%", lineHeight: 0 }}
        // SVG comes from this repo's prop generators via the server resolver.
        dangerouslySetInnerHTML={{ __html: layer.svg.replace("<svg ", '<svg width="100%" ') }}
      />
    </div>
  );
};

/* ---------------------------- particles --------------------------- */

const Petal: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size * 1.3} viewBox="0 0 20 26" style={{ display: "block", overflow: "visible" }}>
    <path d="M10 0 C20 6, 18 20, 10 26 C2 20, 0 6, 10 0 Z" fill={color} />
    <path d="M10 3 C14 9, 13 18, 10 23" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={1} />
  </svg>
);

const Sparkle: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="-10 -10 20 20" style={{ display: "block", overflow: "visible" }}>
    <path d="M0 -10 Q1.2 -1.2 10 0 Q1.2 1.2 0 10 Q-1.2 1.2 -10 0 Q-1.2 -1.2 0 -10 Z" fill={color} />
  </svg>
);

export const ParticleLayerView: React.FC<{ layer: ParticleLayer; camera: Camera }> = ({ layer, camera }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const unit = useUnit();

  const particles = useMemo(
    () =>
      Array.from({ length: layer.count }, (_, i) => {
        const r = (k: string) => random(`${layer.seed}-${i}-${k}`);
        return {
          x: r("x"),
          y: r("y"),
          size: layer.minSize + r("s") * (layer.maxSize - layer.minSize),
          speed: layer.speed * (0.6 + r("v") * 0.8),
          sway: 20 + r("w") * 50,
          swaySpeed: 0.6 + r("ws") * 1.2,
          spin: (r("r") - 0.5) * 240,
          tumble: 0.8 + r("t") * 2,
          color: layer.colors[Math.floor(r("c") * layer.colors.length)],
          phase: r("p") * Math.PI * 2,
        };
      }),
    [layer],
  );

  const t = Math.max(0, frame - layer.delay) / fps;
  const appear = interpolate(frame - layer.delay, [0, 20], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ transform: parallax(camera, layer.depth), opacity: appear * layer.opacity }}>
      {particles.map((p, i) => {
        const size = p.size * unit;
        if (layer.particle === "sparkle") {
          const twinkle = (Math.sin(t * 3 * p.swaySpeed + p.phase) + 1) / 2;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: p.x * width,
                top: p.y * height,
                opacity: twinkle,
                transform: `translate(-50%, -50%) scale(${0.4 + twinkle * 0.6}) rotate(${t * 20}deg)`,
              }}
            >
              <Sparkle size={size} color={p.color} />
            </div>
          );
        }
        // Petals fall, sway, spin and tumble (scaleX flip fakes 3D).
        const travel = (p.y + t * p.speed) % 1.2;
        const y = (travel - 0.1) * height;
        const x = p.x * width + Math.sin(t * p.swaySpeed + p.phase) * p.sway * unit;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              transform: `translate(-50%, -50%) rotate(${p.spin * t + p.phase * 50}deg) scaleX(${Math.cos(t * p.tumble + p.phase)})`,
            }}
          >
            <Petal size={size} color={p.color} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------ text ------------------------------ */

export const TextLayerView: React.FC<{ layer: TextLayer; camera: Camera }> = ({ layer, camera }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const unit = useUnit();
  const { animation: anim } = layer;
  const local = frame - anim.delay;
  const { fontSet, dir } = useTypography();
  const { width: canvasWidth } = useVideoConfig();
  const text = layer.uppercase ? layer.text.toUpperCase() : layer.text;
  const isDevanagari = COMPLEX_SCRIPT.test(text);
  const fontKey = resolveFont(layer.font, fontSet);
  const fontSize = useMemo(
    () =>
      fitFontSize(text, fontKey, layer.size * unit, (layer.width / 100) * canvasWidth * 0.92, layer.maxLines, layer.minScale, layer.letterSpacing * unit),
    [text, fontKey, layer.size, layer.width, layer.maxLines, layer.minScale, layer.letterSpacing, unit, canvasWidth],
  );

  const baseStyle: React.CSSProperties = {
    position: "absolute",
    left: `${layer.x}%`,
    top: `${layer.y}%`,
    width: `${layer.width}%`,
    transform: `translate(-50%, -50%) ${parallax(camera, layer.depth)}`,
    fontFamily: fontStack(fontKey),
    fontSize,
    direction: dir,
    fontWeight: layer.weight,
    fontStyle: layer.italic ? "italic" : "normal",
    color: layer.color,
    textAlign: layer.align,
    // Spacing letters apart breaks joined scripts (Devanagari, Tamil, Urdu...)
    letterSpacing: isDevanagari ? 0 : layer.letterSpacing * unit,
    lineHeight: layer.lineHeight,
    whiteSpace: "pre-wrap",
    opacity: layer.opacity,
    textShadow: layer.glow ? `0 0 ${18 * unit}px ${layer.glow}, 0 ${2 * unit}px ${6 * unit}px rgba(0,0,0,0.35)` : undefined,
  };

  if (!text.trim()) return null;

  const progress = interpolate(local, [0, anim.duration], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pop = spring({ frame: local, fps, config: { damping: 12, stiffness: 100 }, durationInFrames: anim.duration });

  switch (anim.type) {
    case "none":
      return <div style={baseStyle}>{text}</div>;

    case "fadeUp":
      return (
        <div style={baseStyle}>
          <div style={{ opacity: progress, transform: `translateY(${(1 - progress) * 40 * unit}px)` }}>{text}</div>
        </div>
      );

    case "scaleIn":
      return (
        <div style={baseStyle}>
          <div
            style={{
              opacity: interpolate(local, [0, anim.duration * 0.35], [0, 1], clamp),
              transform: `scale(${interpolate(pop, [0, 1], [0.55, 1])})`,
            }}
          >
            {text}
          </div>
        </div>
      );

    case "blurIn":
      return (
        <div style={baseStyle}>
          <div
            style={{
              opacity: progress,
              filter: `blur(${(1 - progress) * 16 * unit}px)`,
              letterSpacing: isDevanagari ? 0 : (layer.letterSpacing + (1 - progress) * 18) * unit,
            }}
          >
            {text}
          </div>
        </div>
      );

    case "typewriter": {
      // Devanagari conjuncts can't be split, so it gets a left-to-right wipe instead.
      if (isDevanagari) {
        return (
          <div style={baseStyle}>
            <div style={{ clipPath: `inset(-20% ${(1 - progress) * 100}% -20% 0)` }}>{text}</div>
          </div>
        );
      }
      const chars = Array.from(text);
      const shown = Math.floor(progress * chars.length);
      return (
        <div style={baseStyle}>
          <span>{chars.slice(0, shown).join("")}</span>
          <span style={{ opacity: 0 }}>{chars.slice(shown).join("")}</span>
        </div>
      );
    }

    case "letterStagger": {
      // Stagger letters for Latin; whole words for Devanagari so shaping stays intact.
      // Letters are grouped per word so lines still wrap between words.
      // Devanagari animates per word, since its conjuncts can't be split.
      type Token = { text: string; space: boolean; parts: { ch: string; order: number }[] };
      const tokens: Token[] = [];
      let order = 0;
      for (const w of text.split(/(\s+)/)) {
        if (!w) continue;
        const space = /^\s+$/.test(w);
        const pieces = space ? [] : isDevanagari ? [w] : Array.from(w);
        tokens.push({ text: w, space, parts: pieces.map((ch) => ({ ch, order: order++ })) });
      }
      const per = anim.duration / Math.max(1, order);
      return (
        <div style={baseStyle}>
          {tokens.map((tok, ti) =>
            tok.space ? (
              <span key={ti}>{tok.text}</span>
            ) : (
              <span key={ti} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
                {tok.parts.map(({ ch, order: o }) => {
                  const s = spring({ frame: local - o * per * 0.6, fps, config: { damping: 13, stiffness: 120 } });
                  return (
                    <span
                      key={o}
                      style={{
                        display: "inline-block",
                        opacity: interpolate(s, [0, 0.6], [0, 1], clamp),
                        transform: `translateY(${(1 - s) * 50 * unit}px) rotate(${(1 - s) * -8}deg)`,
                        whiteSpace: "pre",
                      }}
                    >
                      {ch}
                    </span>
                  );
                })}
              </span>
            ),
          )}
        </div>
      );
    }
  }
};
