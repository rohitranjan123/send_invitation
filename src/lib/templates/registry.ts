import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { templateSchema, type Template } from "@/remotion/schema";
import { TEMPLATES as BUILT_IN } from "@/remotion/templates";

/**
 * Every design the site offers: the ones in the code, plus designs added in
 * the control panel (data/templates/custom/<id>.json), with the control
 * panel's changes to names, badges, catalogue details and visibility
 * (data/templates/overrides.json) applied on top. Server only.
 */
const DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "data/templates");
const OVERRIDES = path.join(DIR, "overrides.json");
const CUSTOM = path.join(DIR, "custom");

export const OVERRIDABLE = ["name", "description", "featured", "tradition", "style", "occasions", "addedAt", "formats"] as const;
export type Override = Partial<Pick<Template, (typeof OVERRIDABLE)[number]>> & { hidden?: boolean };

let cache: { key: string; all: Template[]; hidden: Set<string>; custom: Set<string> } | null = null;

function stamp() {
  const m = (p: string) => (existsSync(p) ? statSync(p).mtimeMs : 0);
  const customFiles = existsSync(CUSTOM) ? readdirSync(CUSTOM).filter((f) => f.endsWith(".json")) : [];
  return `${m(OVERRIDES)}:${m(CUSTOM)}:${customFiles.map((f) => `${f}@${m(path.join(CUSTOM, f))}`).join(",")}`;
}

export function readOverrides(): Record<string, Override> {
  try {
    return JSON.parse(readFileSync(OVERRIDES, "utf8"));
  } catch {
    return {};
  }
}

function load() {
  const key = stamp();
  if (cache?.key === key) return cache;
  const custom: Template[] = [];
  if (existsSync(CUSTOM)) {
    for (const f of readdirSync(CUSTOM).filter((x) => x.endsWith(".json"))) {
      try {
        custom.push(templateSchema.parse(JSON.parse(readFileSync(path.join(CUSTOM, f), "utf8"))));
      } catch (e) {
        console.error(`[templates] skipping ${f}:`, e);
      }
    }
  }
  const overrides = readOverrides();
  const ids = new Set<string>();
  const all = [...BUILT_IN, ...custom]
    .filter((t) => (ids.has(t.id) ? false : (ids.add(t.id), true)))
    .map((t) => {
      const o = overrides[t.id];
      if (!o) return t;
      const { hidden: _hidden, ...rest } = o;
      void _hidden;
      return templateSchema.parse({ ...t, ...rest });
    });
  cache = { key, all, hidden: new Set(Object.entries(overrides).filter(([, o]) => o.hidden).map(([id]) => id)), custom: new Set(custom.map((t) => t.id)) };
  return cache;
}

/** Designs shown to customers (hidden ones left out); `all` includes hidden ones, for the control panel. */
export function listTemplates(opts: { all?: boolean } = {}): Template[] {
  const c = load();
  return opts.all ? c.all : c.all.filter((t) => !c.hidden.has(t.id));
}

/** One design by id. Hidden designs still open by direct link, so past buyers keep access. */
export function getTemplate(id: string): Template | undefined {
  return load().all.find((t) => t.id === id);
}

export const isHidden = (id: string) => load().hidden.has(id);
export const isCustom = (id: string) => load().custom.has(id);
export const isBuiltIn = (id: string) => BUILT_IN.some((t) => t.id === id);

function writeAtomic(file: string, data: unknown) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 1));
  renameSync(`${file}.tmp`, file);
  cache = null;
}

/** Change catalogue details or visibility of a design. */
export function saveOverride(id: string, patch: Override) {
  const all = readOverrides();
  const next = { ...(all[id] ?? {}), ...patch };
  // Validate the result before saving.
  const base = getTemplate(id);
  if (!base) throw new Error("Unknown template");
  const { hidden: _h, ...meta } = next;
  void _h;
  templateSchema.parse({ ...base, ...meta });
  all[id] = next;
  writeAtomic(OVERRIDES, all);
}

/** Add (or replace) a design added in the control panel. Built-in designs can't be replaced, only overridden. */
export function saveCustomTemplate(json: unknown): Template {
  const t = templateSchema.parse(json);
  if (!/^[a-z0-9-]{3,60}$/.test(t.id)) throw new Error("Template id: 3 to 60 lowercase letters, digits and dashes");
  if (isBuiltIn(t.id)) throw new Error("That id belongs to a built-in design; choose another id");
  writeAtomic(path.join(CUSTOM, `${t.id}.json`), json);
  return t;
}

export function deleteCustomTemplate(id: string) {
  const f = path.join(CUSTOM, `${id}.json`);
  if (!existsSync(f)) throw new Error("Only designs added in the control panel can be deleted; hide built-in ones instead");
  unlinkSync(f);
  cache = null;
}

/** Copy a design under a new id and name, as a starting point. */
export function duplicateTemplate(fromId: string, id: string, name: string): Template {
  const src = getTemplate(fromId);
  if (!src) throw new Error("Unknown template");
  if (getTemplate(id)) throw new Error("That id is already used");
  return saveCustomTemplate({ ...src, id, name, featured: false, addedAt: new Date().toISOString().slice(0, 10) });
}
