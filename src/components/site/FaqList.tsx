"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import type { FaqGroup } from "@/lib/site/faq";

/** One question, opened and closed with the keyboard or a tap (native details/summary). */
export function FaqItem({ q, a }: { q: string; a: string }) {
  return (
    <details className="group rounded-2xl bg-white ring-1 ring-stone-900/10 open:shadow-[0_12px_30px_-18px_rgba(60,30,10,0.35)]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 font-medium text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b8860b] [&::-webkit-details-marker]:hidden">
        {q}
        <ChevronDown className="size-5 shrink-0 text-stone-500 transition group-open:rotate-180" aria-hidden />
      </summary>
      <p className="px-5 pb-5 leading-relaxed text-stone-700">{a}</p>
    </details>
  );
}

/** The full FAQ: search, jump to a topic, every answer. */
export function FaqList({ groups }: { groups: FaqGroup[] }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return groups;
    return groups.map((g) => ({ ...g, items: g.items.filter((f) => words.every((w) => `${f.q} ${f.a}`.toLowerCase().includes(w))) })).filter((g) => g.items.length);
  }, [groups, query]);
  const count = shown.reduce((n, g) => n + g.items.length, 0);

  return (
    <div className="grid gap-10 lg:grid-cols-[220px_1fr]">
      <nav aria-label="Topics" className="hidden lg:block">
        <ul className="sticky top-24 flex flex-col gap-1 text-sm">
          {groups.map((g) => (
            <li key={g.id}>
              <a href={`#${g.id}`} className="block rounded-lg px-3 py-2 text-stone-600 hover:bg-white hover:text-stone-900">
                {g.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex flex-col gap-10">
        <label className="relative block">
          <span className="sr-only">Search the questions</span>
          <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-stone-400" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search: refund, guest replies, Hindi, QR code…"
            className="h-12 w-full rounded-full bg-white pr-4 pl-12 text-base ring-1 ring-stone-900/10 outline-none focus:ring-2 focus:ring-[#b8860b]"
          />
        </label>
        <p className="sr-only" aria-live="polite">
          {count} answers
        </p>
        {shown.map((g) => (
          <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className="flex scroll-mt-24 flex-col gap-3">
            <h2 id={`${g.id}-title`} className="font-display text-3xl text-stone-900">
              {g.title}
            </h2>
            {g.items.map((f) => (
              <FaqItem key={f.q} q={f.q} a={f.a} />
            ))}
          </section>
        ))}
        {count === 0 && (
          <p className="rounded-2xl bg-white p-6 text-center text-stone-600 ring-1 ring-stone-900/10">
            No answer matches that. <Link href="/contact" className="font-medium text-[#7a1230] underline underline-offset-4">Ask us directly</Link>; we reply 24×7 on WhatsApp.
          </p>
        )}
      </div>
    </div>
  );
}
