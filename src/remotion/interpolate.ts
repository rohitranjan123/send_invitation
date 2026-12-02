import type { FieldValues } from "./schema";

/** Parse YYYY-MM-DD as a calendar date (no time-zone drift). */
function parseDate(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
  return Number.isNaN(d.getTime()) ? null : d;
}

function parseTime(value: string): Date | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(value);
  if (!m) return null;
  return new Date(Date.UTC(2000, 0, 1, Number(m[1]), Number(m[2])));
}

const fmt = (locale: string, opts: Intl.DateTimeFormatOptions) => {
  try {
    return new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...opts });
  } catch {
    return new Intl.DateTimeFormat("en-IN", { timeZone: "UTC", ...opts });
  }
};

function makeFilters(locale: string): Record<string, (v: string) => string> {
  return {
    upper: (v) => v.toLocaleUpperCase(locale),
    lower: (v) => v.toLocaleLowerCase(locale),
    /** "Sunday, 14 February 2027" in the invite's language */
    longDate: (v) => {
      const d = parseDate(v);
      return d ? fmt(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d) : v;
    },
    /** "14 February 2027" */
    date: (v) => {
      const d = parseDate(v);
      return d ? fmt(locale, { day: "numeric", month: "long", year: "numeric" }).format(d) : v;
    },
    /** "14 · 02 · 2027" */
    dotDate: (v) => {
      const d = parseDate(v);
      if (!d) return v;
      const dd = String(d.getUTCDate()).padStart(2, "0");
      const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
      return `${dd} · ${mm} · ${d.getUTCFullYear()}`;
    },
    weekday: (v) => {
      const d = parseDate(v);
      return d ? fmt(locale, { weekday: "long" }).format(d) : v;
    },
    month: (v) => {
      const d = parseDate(v);
      return d ? fmt(locale, { month: "long" }).format(d) : v;
    },
    day: (v) => {
      const d = parseDate(v);
      return d ? String(d.getUTCDate()) : v;
    },
    /** "18:30" -> "6:30 pm" in the invite's language */
    time12: (v) => {
      const t = parseTime(v);
      return t ? fmt(locale, { hour: "numeric", minute: "2-digit", hour12: true }).format(t) : v;
    },
    year: (v) => {
      const d = parseDate(v);
      return d ? String(d.getUTCFullYear()) : v;
    },
    initial: (v) => Array.from(v.trim())[0] ?? "",
  };
}

const cache = new Map<string, Record<string, (v: string) => string>>();

/**
 * Replace {{key}}, {{t.key}} and {{key|filter}} with values. Dates and times
 * are formatted in `locale`. Unknown keys become empty strings.
 */
export function interpolate(input: string, values: FieldValues, locale = "en-IN"): string {
  if (!input.includes("{{")) return input;
  if (!cache.has(locale)) cache.set(locale, makeFilters(locale));
  const filters = cache.get(locale)!;
  return input.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*(?:\|\s*([a-zA-Z0-9_]+)\s*)?\}\}/g, (_, key, filter) => {
    const raw = values[key] ?? "";
    const fn = filter ? filters[filter] : undefined;
    return fn && raw ? fn(raw) : raw;
  });
}

/** Deep-resolve every string inside a layer object. */
export function resolveStrings<T>(obj: T, values: FieldValues, locale?: string): T {
  if (typeof obj === "string") return interpolate(obj, values, locale) as T;
  if (Array.isArray(obj)) return obj.map((v) => resolveStrings(v, values, locale)) as T;
  if (obj && typeof obj === "object") {
    return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, k === "svg" ? v : resolveStrings(v, values, locale)])) as T;
  }
  return obj;
}
