import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { PropEntry, ReviewDecisions, ReviewStatus } from "./types";

const ROOT = /* turbopackIgnore: true */ process.cwd();
const MANIFEST = path.join(ROOT, "public/props/manifest.json");
const REVIEW = path.join(ROOT, "data/props-review.json");

let manifestCache: { mtime: number; entries: PropEntry[]; byId: Map<string, PropEntry> } | null = null;

/** Props traced from artwork (see /admin/vectorize), kept apart so a props rebuild never drops them. */
const TRACED = path.join(ROOT, "public/props/traced.json");

export function readManifest() {
  const mtimeOf = (f: string) => (existsSync(f) ? statSync(f).mtimeMs : 0);
  const mtimeMs = mtimeOf(MANIFEST) + mtimeOf(TRACED);
  if (!mtimeMs) return { entries: [] as PropEntry[], byId: new Map<string, PropEntry>() };
  if (!manifestCache || manifestCache.mtime !== mtimeMs) {
    const read = (f: string) => (existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as PropEntry[]) : []);
    const entries = [...read(MANIFEST), ...read(TRACED)];
    manifestCache = { mtime: mtimeMs, entries, byId: new Map(entries.map((e) => [e.id, e])) };
  }
  return manifestCache;
}

export function readPropSvg(entry: PropEntry): string {
  return readFileSync(path.join(ROOT, "public", entry.file), "utf8");
}

export function readReview(): ReviewDecisions {
  try {
    return JSON.parse(readFileSync(REVIEW, "utf8")) as ReviewDecisions;
  } catch {
    return {};
  }
}

export function updateReview(ids: string[], status: ReviewStatus | null): ReviewDecisions {
  const decisions = readReview();
  for (const id of ids) {
    if (status) decisions[id] = status;
    else delete decisions[id];
  }
  mkdirSync(path.dirname(REVIEW), { recursive: true });
  // Sorted keys keep the file's git diffs small.
  const sorted = Object.fromEntries(Object.entries(decisions).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(`${REVIEW}.tmp`, JSON.stringify(sorted, null, 1));
  renameSync(`${REVIEW}.tmp`, REVIEW);
  return sorted;
}

export type PropQuery = {
  category?: string;
  /** Every tag must match. */
  tags?: string[];
  event?: string;
  /** Picks among the matches, so the same template always gets the same prop. */
  seed?: string;
  /** Only use approved props (default: anything not rejected). */
  approvedOnly?: boolean;
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function queryProps(q: PropQuery): PropEntry[] {
  const { entries } = readManifest();
  const review = readReview();
  return entries.filter(
    (e) =>
      (!q.category || e.category === q.category) &&
      (!q.event || e.events.includes(q.event)) &&
      (!q.tags || q.tags.every((t) => e.tags.includes(t))) &&
      (q.approvedOnly ? review[e.id] === "approved" : review[e.id] !== "rejected"),
  );
}

/**
 * Deterministic single pick for a query. Uses rendezvous hashing (highest
 * score of seed + id wins), so approving or rejecting other props never
 * changes the pick; only rejecting the picked prop itself moves it on.
 */
export function pickProp(q: PropQuery): PropEntry | undefined {
  const seed = q.seed ?? JSON.stringify(q);
  let best: PropEntry | undefined;
  let bestScore = -1;
  for (const e of queryProps(q)) {
    const score = hash(`${seed}|${e.id}`);
    if (score > bestScore) {
      bestScore = score;
      best = e;
    }
  }
  return best;
}
