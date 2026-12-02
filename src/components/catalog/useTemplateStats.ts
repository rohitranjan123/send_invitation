"use client";

import { useCallback, useEffect, useState } from "react";
import { anonId } from "@/lib/growth/client";

export type Stats = { likes: number; shares: number; liked: boolean };

/** Likes and shares for the designs on screen, with like and share actions. */
export function useTemplateStats(ids: string[]) {
  const [stats, setStats] = useState<Record<string, Stats>>({});
  const key = ids.join(",");
  useEffect(() => {
    if (!key) return;
    let live = true;
    fetch(`/api/templates/stats?ids=${encodeURIComponent(key)}&anonId=${anonId()}`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((s) => live && setStats((prev) => ({ ...prev, ...s })))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [key]);

  const like = useCallback(async (id: string) => {
    // Show it straight away; the server's answer settles the count.
    setStats((s) => {
      const cur = s[id] ?? { likes: 0, shares: 0, liked: false };
      return { ...s, [id]: { ...cur, liked: !cur.liked, likes: cur.likes + (cur.liked ? -1 : 1) } };
    });
    const res = await fetch(`/api/templates/${id}/like`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ anonId: anonId() }) });
    if (res.ok) {
      const next = (await res.json()) as Stats;
      setStats((s) => ({ ...s, [id]: next }));
    }
  }, []);

  const shared = useCallback(async (id: string) => {
    const res = await fetch(`/api/templates/${id}/share`, { method: "POST" });
    if (res.ok) {
      const { shares } = await res.json();
      setStats((s) => ({ ...s, [id]: { ...(s[id] ?? { likes: 0, liked: false }), shares } }));
    }
  }, []);

  return { stats, like, shared };
}
