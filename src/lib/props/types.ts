/** One entry of public/props/manifest.json (written by scripts/props/build.mjs). */
export type PropEntry = {
  id: string;
  category: string;
  subcategory: string;
  file: string;
  width: number;
  height: number;
  bytes: number;
  tags: string[];
  events: string[];
  density: "light" | "medium" | "rich";
  orientation: "square" | "horizontal" | "vertical";
  layerRole: "background" | "middle" | "foreground" | "overlay";
  anchor: string;
  colorRoles: ("metal" | "primary" | "accent" | "soft")[];
  recolourable: boolean;
  animatable: boolean;
  source: { type: string; generator: string; params: unknown };
  licence: string;
};

export type ReviewStatus = "approved" | "rejected";
export type ReviewDecisions = Record<string, ReviewStatus>;

/** Theme colours that recolour every prop. */
export type PropColors = { metal?: string; primary?: string; accent?: string; soft?: string };

export const THEME_PRESETS: { name: string; colors: Required<PropColors> }[] = [
  { name: "Royal maroon", colors: { metal: "#D4AF37", primary: "#8E1B2A", accent: "#E8577A", soft: "#F6E7C8" } },
  { name: "Emerald", colors: { metal: "#E2C275", primary: "#0F5132", accent: "#2E8B57", soft: "#E8F3EC" } },
  { name: "Pastel", colors: { metal: "#C49A6C", primary: "#F4B6C2", accent: "#A8D5E2", soft: "#FFF5EE" } },
  { name: "Ivory silver", colors: { metal: "#A7A9AC", primary: "#5B6770", accent: "#C7B8EA", soft: "#FAF7F0" } },
  { name: "Midnight", colors: { metal: "#F1C40F", primary: "#1B2A4A", accent: "#E67E22", soft: "#DDE6F5" } },
  { name: "Haldi", colors: { metal: "#B7791F", primary: "#F6C915", accent: "#F28C28", soft: "#FFF8DC" } },
];
