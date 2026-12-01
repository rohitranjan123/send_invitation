"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import type { Template } from "@/remotion/schema";

const LivePreview = dynamic(() => import("./LivePreview"), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full animate-pulse bg-stone-300/60" />,
});

/** Three phones playing real templates, fanned out. */
export function HeroShowcase({ templates }: { templates: Template[] }) {
  const reduced = useReducedMotion();
  const picks = templates.slice(0, 3);
  const pose = [
    "z-10 hidden sm:block -rotate-6 translate-x-10 translate-y-8 scale-[0.86] opacity-95",
    "z-20 rotate-0",
    "z-10 hidden sm:block rotate-6 -translate-x-10 translate-y-8 scale-[0.86] opacity-95",
  ];
  return (
    <div className="relative flex min-w-0 items-center justify-center" aria-hidden>
      <div className="absolute inset-x-6 top-1/2 h-2/3 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(184,134,11,0.28),transparent)] blur-2xl" />
      {picks.map((t, i) => (
        <div key={t.id} className={`relative w-[190px] shrink-0 transition-transform duration-500 sm:w-[210px] ${pose[i] ?? ""}`}>
          <div className="overflow-hidden rounded-[30px] bg-black shadow-[0_30px_60px_-20px_rgba(60,20,10,0.45)] ring-[7px] ring-stone-900">
            <LivePreview template={t} playing={!reduced} occasion={t.occasions[0]} />
          </div>
        </div>
      ))}
    </div>
  );
}
