import { z } from "zod";
import { EVENT_TYPES, eventMessage, LANGUAGE_CODES, LANGUAGES, type EventType, type LanguageCode } from "./i18n";
import { defaultNames, OCCASION_IDS, OCCASIONS, type OccasionId } from "./occasions";
import { photoItemSchema } from "./photos";

/**
 * An invite is a list of slides. Each slide has a type, and the type decides
 * which fields the user fills in and which layout the template draws.
 * Values the user hasn't typed fall back to defaults in the invite's
 * language, so switching language updates every untouched field.
 */

export const SLIDE_TYPES = ["invocation", "couple", "photo", "event", "saveTheDate", "blessings", "closing"] as const;
export type SlideType = (typeof SLIDE_TYPES)[number];

export type SlideField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "date" | "time";
  maxLength?: number;
  help?: string;
  /** Default in the invite's language. */
  default: (lang: LanguageCode, eventType: EventType, occasion: OccasionId) => string;
};

const P = (lang: LanguageCode) => LANGUAGES[lang].phrases;
const S = (lang: LanguageCode) => LANGUAGES[lang].samples;
const date = () => "2027-02-14";

const EVENT_TIMES: Partial<Record<EventType, string>> = {
  haldi: "10:00", mehendi: "16:00", sangeet: "19:00", wedding: "19:30", reception: "20:00", engagement: "18:00", tilak: "11:00", roka: "12:00",
  baraat: "18:30", cocktail: "20:00", birthday: "19:00", firstBirthday: "17:00", babyShower: "11:00", namingCeremony: "11:00", annaprashan: "11:00",
  mundan: "09:00", housewarming: "09:30", inauguration: "10:30", shopOpening: "10:30", puja: "10:00", kirtan: "18:00", satyanarayan: "17:00",
  threadCeremony: "09:00", anniversary: "19:30", retirement: "17:00", farewell: "17:00", diwali: "19:00", holi: "11:00", navratri: "20:00",
  eid: "19:00", christmas: "19:00", newYear: "21:00", getTogether: "19:00",
};

export const SLIDE_DEFS: Record<SlideType, { label: string; description: string; durationInFrames: number; fields: SlideField[] }> = {
  invocation: {
    label: "Invocation",
    description: "Opening blessing and a welcome line",
    durationInFrames: 150,
    fields: [
      {
        key: "blessing",
        label: "Opening line",
        type: "text",
        maxLength: 32,
        default: (l, _e, o) =>
          !OCCASIONS[o].auspicious
            ? LANGUAGES[l].events[OCCASIONS[o].events[0]]
            : o === "wedding" || o === "engagement"
              ? P(l).invocation
              : (P(l).invocationGeneral ?? P(l).invocation),
        help: "A blessing such as ॥ श्री गणेशाय नमः ॥, or a title",
      },
      { key: "message", label: "Welcome line", type: "text", maxLength: 48, default: (l) => P(l).together },
    ],
  },
  couple: {
    label: "Names",
    description: "The couple, or whoever the invite is for",
    durationInFrames: 190,
    fields: [
      {
        key: "heading",
        label: "Heading",
        type: "text",
        maxLength: 28,
        default: (l, _e, o) => (o === "wedding" ? P(l).weddingOf : o === "engagement" || o === "anniversary" ? LANGUAGES[l].events[OCCASIONS[o].events[0]] : P(l).joinUs),
      },
      { key: "message", label: "Message", type: "text", maxLength: 60, default: (l) => P(l).requestPleasure },
    ],
  },
  photo: {
    label: "Photo",
    description: "Your photo in a decorative frame",
    durationInFrames: 160,
    fields: [{ key: "caption", label: "Caption", type: "text", maxLength: 48, default: () => "", help: "Optional, shown under the names" }],
  },
  event: {
    label: "Event",
    description: "Haldi, Mehendi, Sangeet, Wedding and more",
    durationInFrames: 190,
    fields: [
      { key: "title", label: "Event name", type: "text", maxLength: 24, default: (l, e) => LANGUAGES[l].events[e] },
      { key: "date", label: "Date", type: "date", default: date },
      { key: "time", label: "Time", type: "time", default: (_, e) => EVENT_TIMES[e] ?? "18:00" },
      { key: "venue", label: "Venue", type: "text", maxLength: 36, default: (l) => S(l).venue },
      { key: "address", label: "Address", type: "textarea", maxLength: 80, default: (l) => S(l).address },
      {
        key: "mapLink",
        label: "Google Maps link (optional)",
        type: "text",
        maxLength: 200,
        default: () => "",
        help: "For directions and the map QR code. In Google Maps, tap Share and paste the link. Without it, we search for the venue and address.",
      },
      { key: "message", label: "Message", type: "textarea", maxLength: 80, default: (l, e) => eventMessage(l, e) },
      { key: "note", label: "Note (dress code etc.)", type: "text", maxLength: 40, default: () => "" },
    ],
  },
  saveTheDate: {
    label: "Save the date",
    description: "A big date to remember",
    durationInFrames: 160,
    fields: [
      { key: "heading", label: "Heading", type: "text", maxLength: 28, default: (l) => P(l).saveTheDate },
      { key: "date", label: "Date", type: "date", default: date },
      { key: "message", label: "Message", type: "text", maxLength: 60, default: (l) => P(l).lookForward },
    ],
  },
  blessings: {
    label: "Blessings",
    description: "Families and their blessings",
    durationInFrames: 170,
    fields: [
      { key: "heading", label: "Heading", type: "text", maxLength: 32, default: (l) => P(l).withBlessings },
      { key: "families", label: "Families", type: "textarea", maxLength: 100, default: (l) => S(l).families, help: "One family per line" },
      { key: "message", label: "Closing line", type: "text", maxLength: 48, default: (l) => P(l).presenceBlessing },
    ],
  },
  closing: {
    label: "RSVP",
    description: "Thank you and contact details",
    durationInFrames: 150,
    fields: [
      { key: "message", label: "Message", type: "text", maxLength: 60, default: (l) => P(l).lookForward },
      { key: "contact", label: "RSVP contact", type: "text", maxLength: 40, default: () => "+91 98765 43210" },
      { key: "contact2", label: "Second contact", type: "text", maxLength: 40, default: () => "" },
    ],
  },
};

/** The name fields shared by every slide; labels and defaults follow the occasion. */
export function globalFields(occasion: OccasionId): SlideField[] {
  const o = OCCASIONS[occasion];
  return [
    { key: "name1", label: o.name1Label, type: "text", maxLength: 32, default: (l) => defaultNames(occasion, l).name1 },
    { key: "name2", label: o.name2Label, type: "text", maxLength: 32, default: (l) => defaultNames(occasion, l).name2 },
  ];
}

export const slideSchema = z.object({
  id: z.string().max(40),
  type: z.enum(SLIDE_TYPES),
  eventType: z.enum(EVENT_TYPES).default("wedding"),
  values: z.record(z.string(), z.string().max(400)).default({}),
  /** Photos and stickers placed on this slide. */
  photos: z.array(photoItemSchema).max(10).default([]),
});
export type Slide = z.infer<typeof slideSchema>;

export const projectSchema = z.object({
  occasion: z.enum(OCCASION_IDS).default("wedding"),
  language: z.enum(LANGUAGE_CODES).default("en"),
  fontSet: z.string().optional(),
  /** Names and template colours. */
  globals: z.record(z.string(), z.string().max(200)).default({}),
  slides: z.array(slideSchema).min(1).max(12),
});
export type Project = z.infer<typeof projectSchema>;

/** The value a slide shows for a field: what the user typed, or the default. */
export function fieldValue(slide: Slide, field: SlideField, lang: LanguageCode, occasion: OccasionId): string {
  return slide.values[field.key] ?? field.default(lang, slide.eventType, occasion);
}

let counter = 0;
export function newSlide(type: SlideType, eventType: EventType = "wedding"): Slide {
  counter += 1;
  return { id: `${type}-${Date.now().toString(36)}-${counter}`, type, eventType, values: {}, photos: [] };
}
