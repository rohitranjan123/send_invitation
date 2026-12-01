import React from "react";
import { Img, staticFile } from "remotion";
import type { PhotoItem } from "./photos";

export const photoSrc = (src: string) => (/^(https?:|data:|blob:|\/)/.test(src) ? src : staticFile(src));

// eslint-disable-next-line @next/next/no-img-element -- also used inside Remotion, where next/image doesn't apply
const PlainImg = (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img alt="" {...props} />;

/** The visible box's width / height. */
export const frameAspect = (item: PhotoItem) => item.aspect ?? item.srcAspect;

/**
 * One photo or sticker exactly as it looks on the slide, without position or
 * animation. Shared by the video and the editor, so what you edit is what you
 * get. `unit` is screen pixels per canvas pixel (1 at 1080 wide).
 */
export function PhotoBox({ item, unit, style, outsideVideo }: { item: PhotoItem; unit: number; style?: React.CSSProperties; /** In the editor (no Remotion player around it), use a plain image. */ outsideVideo?: boolean }) {
  const Image = outsideVideo ? PlainImg : Img;
  const aspect = frameAspect(item);
  const radius =
    item.shape === "circle" ? "50%" : item.shape === "arch" ? "50% 50% 6% 6% / 34% 34% 4% 4%" : item.shape === "rounded" ? `${item.radius}%` : "0";
  const cutoutLike = item.kind === "sticker" || (item.aspect === null && item.shape === "rect" && item.border.width === 0);
  const filters = [
    item.brightness !== 1 && `brightness(${item.brightness})`,
    item.contrast !== 1 && `contrast(${item.contrast})`,
    item.saturation !== 1 && `saturate(${item.saturation})`,
  ]
    .filter(Boolean)
    .join(" ");
  // Outline and shadow follow the visible pixels (drop-shadow), so cut-outs get a sticker-like edge.
  const o = item.outline.width * unit;
  const edge = [
    ...(o > 0 ? [`drop-shadow(${o}px 0 0 ${item.outline.color})`, `drop-shadow(-${o}px 0 0 ${item.outline.color})`, `drop-shadow(0 ${o}px 0 ${item.outline.color})`, `drop-shadow(0 -${o}px 0 ${item.outline.color})`] : []),
    ...(item.shadow ? [`drop-shadow(0 ${14 * unit}px ${22 * unit}px rgba(0,0,0,0.45))`] : []),
  ].join(" ");

  // Image size inside the frame: cover the frame, then zoom; pan moves within the overflow.
  const coverW = aspect > item.srcAspect ? 100 : (item.srcAspect / aspect) * 100;
  const coverH = aspect > item.srcAspect ? (aspect / item.srcAspect) * 100 : 100;
  const w = coverW * item.zoom;
  const h = coverH * item.zoom;
  const left = (100 - w) / 2 - (item.panX / 50) * ((w - 100) / 2);
  const top = (100 - h) / 2 - (item.panY / 50) * ((h - 100) / 2);

  return (
    <div style={{ width: "100%", aspectRatio: `${aspect}`, filter: edge || undefined, opacity: item.opacity, ...style }}>
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          overflow: "hidden",
          borderRadius: radius,
          boxSizing: "border-box",
          border: item.border.width > 0 ? `${item.border.width * unit}px solid ${item.border.color}` : undefined,
          background: item.border.width > 0 && !cutoutLike ? item.border.color : undefined,
        }}
      >
        <Image
          alt=""
          src={photoSrc(item.src)}
          style={{
            position: "absolute",
            left: `${left}%`,
            top: `${top}%`,
            width: `${w}%`,
            height: `${h}%`,
            maxWidth: "none",
            objectFit: "fill",
            transform: item.flipX ? "scaleX(-1)" : undefined,
            filter: filters || undefined,
          }}
        />
      </div>
    </div>
  );
}
