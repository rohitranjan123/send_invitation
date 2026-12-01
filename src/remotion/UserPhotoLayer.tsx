import React from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { PhotoBox } from "./PhotoBox";
import type { PhotoItem } from "./photos";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** A user's photo or sticker on the slide, with its entrance and gentle loop. */
export const UserPhotoLayer: React.FC<{ item: PhotoItem; camera: { x: number; y: number } }> = ({ item, camera }) => {
  const frame = useCurrentFrame();
  const { width, fps } = useVideoConfig();
  const unit = width / 1080;
  const t = frame - item.delay;
  const p = interpolate(t, [0, 24], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const entrance = item.entrance;
  const opacity = entrance === "none" ? 1 : p;
  const scale = entrance === "pop" ? interpolate(t, [0, 14, 24], [0.6, 1.06, 1], clamp) : 1;
  const rise = entrance === "rise" ? (1 - p) * 60 * unit : 0;
  const s = Math.max(0, frame - item.delay) / fps;
  const loop =
    item.loop === "float"
      ? `translateY(${Math.sin(s * 1.4) * 10 * unit}px)`
      : item.loop === "sway"
        ? `rotate(${Math.sin(s * 1.8) * 3}deg)`
        : item.loop === "pulse"
          ? `scale(${1 + Math.sin(s * 2.2) * 0.025})`
          : "";
  const depth = item.front ? 0.6 : 0.4;
  return (
    <div
      style={{
        position: "absolute",
        left: `${item.x}%`,
        top: `${item.y}%`,
        width: `${item.width}%`,
        transform: `translate(-50%, -50%) translate(${camera.x * depth}px, ${camera.y * depth + rise}px) rotate(${item.rotation}deg) scale(${scale}) ${loop}`,
        opacity,
      }}
    >
      <PhotoBox item={item} unit={unit} />
    </div>
  );
};
