import { getFontSet, type FontSet } from "./font-sets";
import { LANGUAGES, type EventType } from "./i18n";
import { resolveStrings } from "./interpolate";
import { themeDefaults, type FieldValues, type Scene, type Template } from "./schema";
import { OCCASIONS, type OccasionId } from "./occasions";
import { fieldValue, globalFields, SLIDE_DEFS, type Project, type Slide } from "./slides";

/** A colour per event, available to layouts as {{eventAccent}}. */
export const EVENT_ACCENTS: Partial<Record<EventType, string>> = {
  haldi: "#E8A800",
  mehendi: "#4E8B3A",
  sangeet: "#7B3FA0",
  wedding: "#B3122E",
  reception: "#1F4E79",
  engagement: "#C2185B",
  tilak: "#E67E22",
  baraat: "#D35400",
  cocktail: "#2C3E50",
  custom: "#8E1B2A",
};

/** Every placeholder value one slide can use. */
export function slideValues(template: Template, project: Project, slide: Slide): FieldValues {
  const lang = project.language;
  const L = LANGUAGES[lang];
  const values: FieldValues = { ...themeDefaults(template) };
  for (const [k, v] of Object.entries(project.globals)) if (v !== undefined) values[k] = v;
  const occasion = project.occasion ?? "wedding";
  for (const f of globalFields(occasion)) values[f.key] = project.globals[f.key] ?? f.default(lang, slide.eventType, occasion);
  // A couple reads "A & B"; anything else is a name with an optional subtitle.
  const couple = OCCASIONS[occasion].couple && !!values.name2;
  values.amp = couple ? "&" : "";
  values.names = couple ? `${values.name1} & ${values.name2}` : values.name1;
  values.bride = values.name1; // older templates
  values.groom = values.name2;
  for (const f of SLIDE_DEFS[slide.type].fields) values[f.key] = fieldValue(slide, f, lang, occasion);
  // A photo chosen on this slide wins over the invite-wide one.
  if (slide.values.photo) values.photo = slide.values.photo === "none" ? "" : slide.values.photo;
  for (const [k, v] of Object.entries(L.phrases)) values[`t.${k}`] = v;
  values.eventName = L.events[slide.eventType];
  values.eventAccent = EVENT_ACCENTS[slide.eventType] ?? "#8E1B2A";
  return values;
}

export function slideDuration(template: Template, slide: Slide) {
  return layoutFor(template, slide).durationInFrames ?? SLIDE_DEFS[slide.type].durationInFrames;
}

export function totalDuration(template: Template, project: Project): number {
  const sum = project.slides.reduce((acc, s) => acc + slideDuration(template, s), 0);
  return Math.max(1, sum - template.transitionFrames * (project.slides.length - 1));
}

/** Frame where each slide starts. */
export function slideStarts(template: Template, project: Project): number[] {
  let t = 0;
  return project.slides.map((s) => {
    const start = t;
    t += slideDuration(template, s) - template.transitionFrames;
    return start;
  });
}

/** Turn the template's layouts and the invite's slides into ready-to-draw scenes. */
/** The template's layout for a slide (a page type the template lacks falls back to the names layout). */
export function layoutFor(template: Template, slide: Slide) {
  return template.layouts[slide.type] ?? template.layouts.couple;
}

export function buildScenes(template: Template, project: Project): { scenes: Scene[]; fontSet: FontSet; dir: "ltr" | "rtl" } {
  const lang = LANGUAGES[project.language];
  const scenes = project.slides.map((slide) => {
    const layout = layoutFor(template, slide);
    const resolved = resolveStrings(layout, slideValues(template, project, slide), lang.locale);
    return {
      id: slide.id,
      name: SLIDE_DEFS[slide.type].label,
      durationInFrames: slideDuration(template, slide),
      photos: slide.photos ?? [],
      camera: resolved.camera,
      layers: resolved.layers,
    } satisfies Scene;
  });
  return { scenes, fontSet: getFontSet(project.language, project.fontSet), dir: lang.dir };
}

/** A starting project for a template. */
export function defaultProject(template: Template, occasion?: OccasionId): Project {
  const occ = occasion ?? template.occasions[0] ?? "wedding";
  const project: Project = { occasion: occ, language: "en", fontSet: undefined, globals: {}, slides: template.defaultSlides.map((s) => ({ ...s, values: { ...s.values } })) };
  return withOccasion(project, occ);
}

/** Switch occasion: event slides move to an event of the new occasion. */
export function withOccasion(project: Project, occasion: OccasionId): Project {
  const events = OCCASIONS[occasion].events;
  return {
    ...project,
    occasion,
    slides: project.slides.map((s) => (s.type === "event" && !events.includes(s.eventType) ? { ...s, eventType: events[0], values: {} } : s)),
  };
}
