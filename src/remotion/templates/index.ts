import { templateSchema, type Template } from "../schema";
import gendaPhool from "./genda-phool.json";
import gulabiBagh from "./gulabi-bagh.json";
import haldiHues from "./haldi-hues.json";
import ivoryMinimal from "./ivory-minimal.json";
import lavenderHaze from "./lavender-haze.json";
import noorMahal from "./noor-mahal.json";
import panna from "./panna.json";
import ivoryElegance from "./ivory-elegance.json";
import rangMahal from "./rang-mahal.json";
import shubhVivah from "./shubh-vivah.json";

/**
 * Template registry. Templates are JSON and are validated (and given their
 * defaults) by the schema when the app loads, so a typo fails loudly.
 */
export const TEMPLATES: Template[] = [rangMahal, shubhVivah, haldiHues, ivoryElegance, gulabiBagh, panna, noorMahal, ivoryMinimal, gendaPhool, lavenderHaze].map((t) => templateSchema.parse(t));

export function getTemplate(id: string): Template | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
