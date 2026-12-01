import { z } from "zod";

/**
 * Photos and stickers the user places on a slide. Positions are percentages
 * of the canvas; sizes in px are on the 1080-wide canvas and scale with it.
 */
export const PHOTO_SHAPES = ["rect", "rounded", "circle", "arch"] as const;
export const PHOTO_ENTRANCES = ["none", "fade", "pop", "rise"] as const;
export const PHOTO_LOOPS = ["none", "float", "sway", "pulse"] as const;

export const photoItemSchema = z.object({
  id: z.string().max(40),
  kind: z.enum(["photo", "sticker"]).default("photo"),
  /** "/api/photos/…" for uploads, or a file in /public such as "stickers/pin.svg". */
  src: z.string().max(300),
  /** The upload before its background was removed, so edits can be undone. */
  original: z.string().max(300).optional(),
  /** Natural width / height of the source, so "original" framing keeps its shape. */
  srcAspect: z.number().positive().default(1),
  x: z.number().min(-50).max(150).default(50),
  y: z.number().min(-50).max(150).default(50),
  /** Width as % of the canvas width. */
  width: z.number().min(2).max(200).default(50),
  rotation: z.number().min(-180).max(180).default(0),
  /** Higher draws on top. */
  z: z.number().int().default(0),
  /** Draw above the slide's text instead of below it. */
  front: z.boolean().default(false),
  /** Frame: width / height of the visible box; null keeps the photo's own shape. */
  aspect: z.number().positive().nullable().default(null),
  shape: z.enum(PHOTO_SHAPES).default("rect"),
  /** Corner radius for "rounded", as % of the shorter side. */
  radius: z.number().min(0).max(50).default(8),
  /** Zoom and pan inside the frame (crop). Pan is -50…50 % of the overflow. */
  zoom: z.number().min(1).max(5).default(1),
  panX: z.number().min(-50).max(50).default(0),
  panY: z.number().min(-50).max(50).default(0),
  flipX: z.boolean().default(false),
  border: z.object({ width: z.number().min(0).max(60).default(0), color: z.string().max(30).default("#FFFFFF") }).default({ width: 0, color: "#FFFFFF" }),
  /** Outline that follows a cut-out's edge (or the frame). */
  outline: z.object({ width: z.number().min(0).max(30).default(0), color: z.string().max(30).default("#FFFFFF") }).default({ width: 0, color: "#FFFFFF" }),
  shadow: z.boolean().default(false),
  opacity: z.number().min(0).max(1).default(1),
  brightness: z.number().min(0.3).max(2).default(1),
  contrast: z.number().min(0.3).max(2).default(1),
  saturation: z.number().min(0).max(2).default(1),
  entrance: z.enum(PHOTO_ENTRANCES).default("pop"),
  /** Frames after the slide starts. */
  delay: z.number().int().min(0).max(300).default(20),
  loop: z.enum(PHOTO_LOOPS).default("none"),
});
export type PhotoItem = z.infer<typeof photoItemSchema>;

let n = 0;
export function newPhotoItem(src: string, srcAspect: number, kind: "photo" | "sticker" = "photo", z = 0): PhotoItem {
  n += 1;
  return photoItemSchema.parse({
    id: `${kind}-${Date.now().toString(36)}-${n}`,
    kind,
    src,
    srcAspect,
    z,
    width: kind === "sticker" ? 22 : 56,
    front: kind === "sticker",
    shadow: kind === "photo",
    border: kind === "photo" ? { width: 14, color: "#FFFFFF" } : { width: 0, color: "#FFFFFF" },
    entrance: kind === "sticker" ? "pop" : "rise",
    delay: kind === "sticker" ? 40 : 20,
  });
}
