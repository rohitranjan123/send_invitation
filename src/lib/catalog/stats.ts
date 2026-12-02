import { readJson, writeJson } from "@/lib/growth/store";

/**
 * Likes and shares per design. A like belongs to a browser (its anonymous
 * id) or an account, so it can be taken back and never counts twice.
 */
type Stats = Record<string, { likes: string[]; shares: number }>;
const FILE = "template-stats.json";
const read = () => readJson<Stats>(FILE, {});

export type PublicStats = { likes: number; shares: number; liked: boolean };

export function statsFor(ids: string[], who: string | null): Record<string, PublicStats> {
  const all = read();
  return Object.fromEntries(ids.map((id) => [id, { likes: all[id]?.likes.length ?? 0, shares: all[id]?.shares ?? 0, liked: !!who && !!all[id]?.likes.includes(who) }]));
}

export function toggleLike(id: string, who: string): PublicStats {
  const all = read();
  const s = (all[id] ??= { likes: [], shares: 0 });
  s.likes = s.likes.includes(who) ? s.likes.filter((x) => x !== who) : [...s.likes, who];
  writeJson(FILE, all);
  return { likes: s.likes.length, shares: s.shares, liked: s.likes.includes(who) };
}

export function countShare(id: string): number {
  const all = read();
  const s = (all[id] ??= { likes: [], shares: 0 });
  s.shares += 1;
  writeJson(FILE, all);
  return s.shares;
}
