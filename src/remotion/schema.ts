import { z } from "zod";
import { OCCASION_IDS } from "./occasions";
import { photoItemSchema } from "./photos";
import { CORE_SLIDE_TYPES, SLIDE_TYPES, slideSchema, type Project, type SlideType } from "./slides";

/**
 * Template schema.
 *
 * A template is plain JSON: canvas settings, the editable fields the user
 * fills in, and a list of timed scenes. Each scene stacks layers (background,
 * ornaments, images, particles, text). Any string property may reference a
 * field with {{fieldKey}}, which is resolved from the user's values at render
 * time, so colours and copy are both editable.
 */

/** A font role ("script", "heading", "body", "accent") filled by the invite's font set, or a font key from fonts.ts. */
export const fontRefSchema = z.string();

export const ORNAMENT_KEYS = [
  "mandala",
  "floralCorner",
  "arch",
  "lotusDivider",
  "paisley",
  "hangingBells",
  "frame",
] as const;
export const ornamentKeySchema = z.enum(ORNAMENT_KEYS);
export type OrnamentKey = z.infer<typeof ornamentKeySchema>;

/* ----------------------------- fields ----------------------------- */

export const fieldSchema = z.object({
  key: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]*$/),
  label: z.string(),
  type: z.enum(["text", "textarea", "date", "time", "color"]),
  default: z.string(),
  placeholder: z.string().optional(),
  maxLength: z.number().int().positive().optional(),
  group: z.string().default("Details"),
  help: z.string().optional(),
});
export type FieldDef = z.infer<typeof fieldSchema>;

/* --------------------------- animations --------------------------- */

const timing = {
  /** Frames after the scene starts. */
  delay: z.number().int().nonnegative().default(0),
  /** Frames the entrance takes. */
  duration: z.number().int().positive().default(30),
};

export const textAnimationSchema = z.object({
  type: z.enum(["fadeUp", "letterStagger", "typewriter", "scaleIn", "blurIn", "none"]),
  ...timing,
});
export type TextAnimation = z.infer<typeof textAnimationSchema>;

export const ornamentAnimationSchema = z.object({
  type: z.enum(["draw", "fadeIn", "scaleIn", "spinIn", "none"]),
  ...timing,
  /** Continuous motion after the entrance. */
  loop: z.enum(["none", "rotate", "float", "sway", "pulse"]).default("none"),
});
export type OrnamentAnimation = z.infer<typeof ornamentAnimationSchema>;

/* ----------------------------- layers ----------------------------- */

/** Positions and sizes are percentages of the canvas (0-100). */
const placement = {
  x: z.number(),
  y: z.number(),
  /**
   * Parallax depth. 0 sits still with the background; higher values move
   * more with the camera drift, so foreground layers feel closer.
   */
  depth: z.number().default(0),
  opacity: z.number().min(0).max(1).default(1),
};

export const backgroundLayerSchema = z.object({
  kind: z.literal("background"),
  id: z.string(),
  colors: z.array(z.string()).min(1),
  style: z.enum(["radial", "linear"]).default("radial"),
  /** Subtle code-generated texture drawn over the gradient. */
  texture: z.enum(["none", "lattice", "dots"]).default("none"),
  textureColor: z.string().default("rgba(255,255,255,0.06)"),
  vignette: z.boolean().default(true),
});

export const ornamentLayerSchema = z.object({
  kind: z.literal("ornament"),
  id: z.string(),
  ornament: ornamentKeySchema,
  ...placement,
  width: z.number(),
  rotation: z.number().default(0),
  flipX: z.boolean().default(false),
  flipY: z.boolean().default(false),
  color: z.string(),
  secondaryColor: z.string().optional(),
  animation: ornamentAnimationSchema.default({ type: "fadeIn", delay: 0, duration: 30, loop: "none" }),
});

export const imageLayerSchema = z.object({
  kind: z.literal("image"),
  id: z.string(),
  /** A file in /public (e.g. "ornaments/rose.png") or an https URL. */
  src: z.string(),
  ...placement,
  width: z.number(),
  rotation: z.number().default(0),
  animation: ornamentAnimationSchema.default({ type: "fadeIn", delay: 0, duration: 30, loop: "none" }),
});

/**
 * The customer's own photo, in a decorative frame. `src` is usually
 * "{{photo}}"; with no photo the layer draws nothing. Cut-out photos
 * (transparent background) are shown unframed with a soft shadow.
 */
export const photoLayerSchema = z.object({
  kind: z.literal("photo"),
  id: z.string(),
  src: z.string(),
  ...placement,
  width: z.number(),
  /** Height divided by width of the frame. */
  aspect: z.number().positive().default(1.2),
  shape: z.enum(["circle", "arch", "rounded"]).default("arch"),
  ringColor: z.string().default("#D4AF37"),
  animation: ornamentAnimationSchema.default({ type: "scaleIn", delay: 10, duration: 40, loop: "none" }),
});

/**
 * A prop from the library (public/props). Point at one by id, or describe it
 * with a query and let the server pick a matching, non-rejected prop. The
 * server fills in `svg` before the template reaches the player or renderer.
 */
export const propLayerSchema = z.object({
  kind: z.literal("prop"),
  id: z.string(),
  prop: z.string().optional(),
  query: z
    .object({
      category: z.string().optional(),
      tags: z.array(z.string()).optional(),
      event: z.string().optional(),
      seed: z.string().optional(),
    })
    .optional(),
  svg: z.string().optional(),
  /** Recolours the prop; values may use {{field}} placeholders. */
  colors: z
    .object({ metal: z.string().optional(), primary: z.string().optional(), accent: z.string().optional(), soft: z.string().optional() })
    .default({}),
  ...placement,
  width: z.number(),
  rotation: z.number().default(0),
  flipX: z.boolean().default(false),
  flipY: z.boolean().default(false),
  animation: ornamentAnimationSchema.default({ type: "draw", delay: 0, duration: 40, loop: "none" }),
});

export const particleLayerSchema = z.object({
  kind: z.literal("particles"),
  id: z.string(),
  particle: z.enum(["petal", "sparkle"]),
  count: z.number().int().positive().max(200),
  colors: z.array(z.string()).min(1),
  /** Size range in px on a 1080-wide canvas. */
  minSize: z.number().default(18),
  maxSize: z.number().default(38),
  /** Fall speed in canvas heights per second. */
  speed: z.number().default(0.12),
  seed: z.string().default("particles"),
  depth: z.number().default(1),
  opacity: z.number().min(0).max(1).default(1),
  delay: z.number().int().nonnegative().default(0),
});

export const textLayerSchema = z.object({
  kind: z.literal("text"),
  id: z.string(),
  /** Copy, with {{field}} placeholders. */
  text: z.string(),
  ...placement,
  /** Max width as % of canvas. */
  width: z.number().default(86),
  font: fontRefSchema,
  /** Text shrinks until it fits in this many lines. */
  maxLines: z.number().int().positive().default(2),
  /** Never shrink below this fraction of `size`. */
  minScale: z.number().min(0.2).max(1).default(0.45),
  /** px on a 1080-wide canvas. */
  size: z.number(),
  weight: z.number().default(400),
  color: z.string(),
  align: z.enum(["left", "center", "right"]).default("center"),
  letterSpacing: z.number().default(0),
  lineHeight: z.number().default(1.2),
  uppercase: z.boolean().default(false),
  italic: z.boolean().default(false),
  /** Soft glow behind gold text. */
  glow: z.string().optional(),
  animation: textAnimationSchema.default({ type: "fadeUp", delay: 0, duration: 30 }),
});

export const layerSchema = z.discriminatedUnion("kind", [
  backgroundLayerSchema,
  ornamentLayerSchema,
  imageLayerSchema,
  photoLayerSchema,
  propLayerSchema,
  particleLayerSchema,
  textLayerSchema,
]);
export type Layer = z.infer<typeof layerSchema>;
export type BackgroundLayer = z.infer<typeof backgroundLayerSchema>;
export type OrnamentLayer = z.infer<typeof ornamentLayerSchema>;
export type ImageLayer = z.infer<typeof imageLayerSchema>;
export type PhotoLayer = z.infer<typeof photoLayerSchema>;
export type PropLayer = z.infer<typeof propLayerSchema>;
export type ParticleLayer = z.infer<typeof particleLayerSchema>;
export type TextLayer = z.infer<typeof textLayerSchema>;

/* ----------------------------- scenes ----------------------------- */

export const sceneSchema = z.object({
  id: z.string(),
  name: z.string(),
  durationInFrames: z.number().int().positive(),
  /** The user's photos and stickers for this slide. */
  photos: z.array(photoItemSchema).default([]),
  /** Camera move applied to every layer, scaled by each layer's depth. */
  camera: z
    .object({
      driftX: z.number().default(0),
      driftY: z.number().default(-12),
      zoomFrom: z.number().default(1),
      zoomTo: z.number().default(1.06),
    })
    .default({ driftX: 0, driftY: -12, zoomFrom: 1, zoomTo: 1.06 }),
  layers: z.array(layerSchema),
});
export type Scene = z.infer<typeof sceneSchema>;

/* ---------------------------- template ---------------------------- */

/** Background music: a slice of a track, faded in and out, looped if shorter than the video. */
export const musicSchema = z.object({
  /** "/music/tracks/x.mp3", "/api/music/uploads/x.mp3", or an absolute URL to one of those (renders). */
  src: z.string(),
  trackId: z.string(),
  title: z.string().default(""),
  /** Seconds into the track. */
  start: z.number().min(0),
  end: z.number().positive(),
  fadeIn: z.number().min(0).max(10).default(1),
  fadeOut: z.number().min(0).max(10).default(2),
  volume: z.number().min(0).max(1).default(0.8),
});
export type MusicSettings = z.infer<typeof musicSchema>;

/** How a template draws one slide type: a scene without id or name. */
export const layoutSchema = sceneSchema.omit({ id: true, name: true }).extend({
  durationInFrames: z.number().int().positive().optional(),
});
export type Layout = z.infer<typeof layoutSchema>;

export const templateSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  category: z.enum(["wedding", "engagement", "birthday", "housewarming", "other"]),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  fps: z.number().int().positive(),
  /** Frames that neighbouring slides overlap for a cross-fade. */
  transitionFrames: z.number().int().nonnegative().default(18),
  /** Video, PDF or both. */
  formats: z.array(z.enum(["video", "pdf", "website"])).default(["video", "website"]),
  /** Occasions this design suits; the first is the default. */
  occasions: z.array(z.enum(OCCASION_IDS)).min(1).default(["wedding"]),
  /** Theme fields shared by every slide (colours). */
  fields: z.array(fieldSchema),
  /** One layout per slide type. */
  layouts: z.object({
    ...(Object.fromEntries(CORE_SLIDE_TYPES.map((t) => [t, layoutSchema])) as Record<(typeof CORE_SLIDE_TYPES)[number], typeof layoutSchema>),
    ...(Object.fromEntries(SLIDE_TYPES.filter((t) => !(CORE_SLIDE_TYPES as readonly string[]).includes(t)).map((t) => [t, layoutSchema.optional()])) as Record<
      Exclude<(typeof SLIDE_TYPES)[number], (typeof CORE_SLIDE_TYPES)[number]>,
      z.ZodOptional<typeof layoutSchema>
    >),
  }),
  /** The slides a new invite starts with. */
  defaultSlides: z.array(slideSchema).min(1),
  /** Catalogue details, for the templates page filters and badges. */
  tradition: z.enum(["hindu", "muslim", "sikh", "christian", "jain", "general"]).default("general"),
  style: z.array(z.enum(["elegant", "minimal", "floral", "royal", "traditional", "modern", "playful", "illustrated"])).default(["elegant"]),
  /** Hand-picked for the home page and the "Featured" badge. */
  featured: z.boolean().default(false),
  /** When it joined the catalogue (YYYY-MM-DD); "New" for 30 days. */
  addedAt: z.string().default("2026-11-01"),
  /** Track the template starts with; users can change or remove it. */
  defaultMusic: z.object({ trackId: z.string(), start: z.number().min(0).default(0) }).optional(),
});
export type Template = z.infer<typeof templateSchema>;
export type TemplateInput = z.input<typeof templateSchema>;

export type FieldValues = Record<string, string>;

export type InvitationProps = {
  template: Template;
  project: Project;
  music?: MusicSettings | null;
  /** Unpaid previews and exports carry a watermark. */
  watermark?: boolean;
  /** Personal invite links greet the guest by name. */
  guestName?: string;
  /** Paid files: the order id, drawn as an invisible fingerprint. */
  fingerprint?: string;
  /** Show a map QR code on each function (the add-on, or a labelled preview of it). */
  mapQr?: "on" | "preview" | null;
};

/** Default values of the template's own fields (colours). */
export function themeDefaults(template: Template): FieldValues {
  return Object.fromEntries(template.fields.map((f) => [f.key, f.default]));
}

/** Slide types a template can draw (PDF cards add their own pages). */
export function slideTypesOf(template: Template): SlideType[] {
  return SLIDE_TYPES.filter((t) => !!template.layouts[t]);
}
