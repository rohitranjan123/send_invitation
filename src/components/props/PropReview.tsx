"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { propColorStyle, scopeSvgIds } from "@/lib/props/svg";
import { THEME_PRESETS, type PropEntry, type ReviewDecisions, type ReviewStatus } from "@/lib/props/types";

const PAGE_SIZE = 60;
type StatusFilter = "pending" | "approved" | "rejected" | "all";

const svgCache = new Map<string, Promise<string>>();
function loadSvg(entry: PropEntry) {
  if (!svgCache.has(entry.id)) {
    svgCache.set(entry.id, fetch(`/${entry.file}`).then((r) => r.text()).then((t) => scopeSvgIds(t, entry.id)));
  }
  return svgCache.get(entry.id)!;
}

function PropTile({
  entry,
  status,
  focused,
  onClick,
}: {
  entry: PropEntry;
  status?: ReviewStatus;
  focused: boolean;
  onClick: () => void;
}) {
  const [svg, setSvg] = useState<string | null>(null);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    let live = true;
    loadSvg(entry).then((t) => live && setSvg(t));
    return () => {
      live = false;
    };
  }, [entry]);
  useEffect(() => {
    if (focused) ref.current?.scrollIntoView({ block: "nearest" });
  }, [focused]);

  return (
    <button
      ref={ref}
      onClick={onClick}
      className={`group relative flex aspect-square flex-col overflow-hidden rounded-lg bg-[var(--tile)] p-2 text-left ring-2 transition ${
        focused ? "ring-sky-500" : status === "approved" ? "ring-emerald-500/70" : status === "rejected" ? "ring-red-500/70" : "ring-transparent"
      } ${status === "rejected" ? "opacity-40" : ""}`}
    >
      <div
        className="flex min-h-0 flex-1 items-center justify-center [&>svg]:max-h-full [&>svg]:max-w-full"
        // Generated in this repo by scripts/props, so inlining is safe.
        dangerouslySetInnerHTML={{ __html: svg ?? "" }}
      />
      <span className="mt-1 truncate text-[10px] text-stone-500">{entry.subcategory}</span>
      {status && (
        <span
          className={`absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full text-white ${
            status === "approved" ? "bg-emerald-600" : "bg-red-600"
          }`}
        >
          {status === "approved" ? <Check className="size-3" /> : <X className="size-3" />}
        </span>
      )}
    </button>
  );
}

export function PropReview() {
  const [entries, setEntries] = useState<PropEntry[] | null>(null);
  const [decisions, setDecisions] = useState<ReviewDecisions>({});
  const [category, setCategory] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [search, setSearch] = useState("");
  const [theme, setTheme] = useState(0);
  const [page, setPage] = useState(0);
  const [focus, setFocus] = useState(0);
  const [cols, setCols] = useState(6);
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([fetch("/props/manifest.json").then((r) => r.json()), fetch("/api/props/review").then((r) => r.json())]).then(
      ([m, d]) => {
        setEntries(m);
        setDecisions(d);
      },
    );
  }, []);

  // Grid columns, so up/down arrows move by a row.
  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setCols(getComputedStyle(el).gridTemplateColumns.split(" ").length);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [entries]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries ?? []) counts.set(e.category, (counts.get(e.category) ?? 0) + 1);
    return [...counts.entries()];
  }, [entries]);

  const filtered = useMemo(() => {
    const words = search.toLowerCase().split(/\s+/).filter(Boolean);
    return (entries ?? []).filter((e) => {
      if (category !== "all" && e.category !== category) return false;
      const s = decisions[e.id];
      if (statusFilter === "pending" && s) return false;
      if (statusFilter === "approved" && s !== "approved") return false;
      if (statusFilter === "rejected" && s !== "rejected") return false;
      return words.every((w) => e.tags.some((t) => t.includes(w)) || e.subcategory.includes(w) || e.events.includes(w));
    });
    // Decisions are deliberately left out of the deps: approving a prop while
    // viewing "pending" should not make the grid jump under the cursor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries, category, statusFilter, search]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const decide = useCallback(async (ids: string[], status: ReviewStatus | null) => {
    if (ids.length === 0) return;
    setDecisions((prev) => {
      const next = { ...prev };
      for (const id of ids) {
        if (status) next[id] = status;
        else delete next[id];
      }
      return next;
    });
    await fetch("/api/props/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids, status }),
    });
  }, []);

  const goPage = useCallback(
    (p: number) => {
      setPage(Math.max(0, Math.min(pages - 1, p)));
      setFocus(0);
    },
    [pages],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT" || (e.target as HTMLElement).tagName === "SELECT") return;
      const current = pageItems[focus];
      const move = (d: number) => {
        e.preventDefault();
        const next = focus + d;
        if (next >= pageItems.length && page < pages - 1) goPage(page + 1);
        else if (next < 0 && page > 0) goPage(page - 1);
        else setFocus(Math.max(0, Math.min(pageItems.length - 1, next)));
      };
      switch (e.key) {
        case "ArrowRight":
          return move(1);
        case "ArrowLeft":
          return move(-1);
        case "ArrowDown":
          return move(cols);
        case "ArrowUp":
          return move(-cols);
        case "a":
          if (current) decide([current.id], "approved");
          return move(1);
        case "x":
        case "r":
          if (current) decide([current.id], "rejected");
          return move(1);
        case "u":
          if (current) decide([current.id], null);
          return;
        case "A": // approve everything on this page not already rejected
          decide(pageItems.filter((p) => decisions[p.id] !== "rejected").map((p) => p.id), "approved");
          return;
        case "n":
          return goPage(page + 1);
        case "p":
          return goPage(page - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pageItems, focus, cols, page, pages, decide, decisions, goPage]);

  const total = entries?.length ?? 0;
  const approved = Object.values(decisions).filter((s) => s === "approved").length;
  const rejected = Object.values(decisions).filter((s) => s === "rejected").length;
  const colors = THEME_PRESETS[theme].colors;

  return (
    <div className="flex min-h-screen flex-col bg-stone-100 text-stone-900" style={{ ...propColorStyle(colors), ["--tile" as string]: "#fff" }}>
      <header className="sticky top-0 z-10 flex flex-col gap-3 border-b border-stone-200 bg-white/90 px-5 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <h1 className="font-medium">Prop review</h1>
          <p className="text-sm text-stone-500 tabular-nums">
            {total.toLocaleString()} props · <span className="text-emerald-700">{approved.toLocaleString()} approved</span> ·{" "}
            <span className="text-red-700">{rejected.toLocaleString()} rejected</span> · {(total - approved - rejected).toLocaleString()} to review
          </p>
          <p className="ml-auto text-xs text-stone-500">
            <kbd>←↑→↓</kbd> move · <kbd>A</kbd> approve · <kbd>X</kbd> reject · <kbd>U</kbd> undo · <kbd>Shift+A</kbd> approve page ·{" "}
            <kbd>N</kbd>/<kbd>P</kbd> page
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              goPage(0);
            }}
            className="h-8 rounded-lg border border-input bg-white px-2 text-sm"
          >
            <option value="all">All categories</option>
            {categories.map(([c, count]) => (
              <option key={c} value={c}>
                {c} ({count})
              </option>
            ))}
          </select>
          <div className="flex overflow-hidden rounded-lg ring-1 ring-stone-200">
            {(["pending", "approved", "rejected", "all"] as const).map((s) => (
              <button
                key={s}
                onClick={() => {
                  setStatusFilter(s);
                  goPage(0);
                }}
                className={`px-3 py-1 text-sm capitalize ${statusFilter === s ? "bg-stone-900 text-white" : "bg-white hover:bg-stone-50"}`}
              >
                {s}
              </button>
            ))}
          </div>
          <Input
            placeholder="Search tags, e.g. lotus, diwali, symmetry-8"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              goPage(0);
            }}
            className="w-64 bg-white"
          />
          <div className="flex items-center gap-1">
            {THEME_PRESETS.map((t, i) => (
              <button
                key={t.name}
                title={t.name}
                onClick={() => setTheme(i)}
                className={`flex size-7 overflow-hidden rounded-full ring-2 ${theme === i ? "ring-stone-900" : "ring-transparent"}`}
              >
                <span className="flex-1" style={{ background: t.colors.primary }} />
                <span className="flex-1" style={{ background: t.colors.metal }} />
                <span className="flex-1" style={{ background: t.colors.accent }} />
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2 text-sm tabular-nums">
            <Button variant="outline" size="icon-sm" onClick={() => goPage(page - 1)} disabled={page === 0} aria-label="Previous page">
              <ChevronLeft />
            </Button>
            {page + 1} / {pages}
            <Button variant="outline" size="icon-sm" onClick={() => goPage(page + 1)} disabled={page >= pages - 1} aria-label="Next page">
              <ChevronRight />
            </Button>
          </div>
        </div>
      </header>

      {!entries ? (
        <p className="p-8 text-stone-500">Loading props…</p>
      ) : entries.length === 0 ? (
        <p className="p-8 text-stone-500">
          No props yet. Run <code>npm run props:build</code>.
        </p>
      ) : (
        <div ref={gridRef} className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3 p-5">
          {pageItems.map((e, i) => (
            <PropTile key={e.id} entry={e} status={decisions[e.id]} focused={i === focus} onClick={() => setFocus(i)} />
          ))}
          {pageItems.length === 0 && <p className="col-span-full text-stone-500">Nothing here with these filters.</p>}
        </div>
      )}
    </div>
  );
}
