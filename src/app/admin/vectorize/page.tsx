"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Download, ImagePlus, Loader2, Save, Wand2 } from "lucide-react";
import { THEME_PRESETS, type PropColors } from "@/lib/props/types";
import { applyRoles, PROMPT_PALETTE, ROLES, type Role } from "@/lib/vectorize/roles";

type Result = { svg: string; width: number; height: number; colors: { hex: string; share: number }[]; roles: Record<string, Role>; paths: number; bytes: number; ms: number; background: string | null };
type Source = { kind: "inbox"; path: string } | { kind: "file"; file: File; url: string };

const CATEGORIES = ["icon", "corner", "border", "toran", "frame", "arch", "divider", "hanging", "mandala", "paisley", "rangoli", "character", "deity", "scene"];
const ROLE_LABEL: Record<Role, string> = { primary: "Main colour", accent: "Accent", metal: "Gold / metal", soft: "Soft / light", keep: "Keep as is" };

function Slider({ label, hint, value, min, max, onChange }: { label: string; hint: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="flex justify-between">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-stone-500">{value}</span>
      </span>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="accent-[#7a1230]" />
      <span className="text-xs text-stone-500">{hint}</span>
    </label>
  );
}

/** Image to recolourable SVG, for flat art (e.g. Gemini). Local tool: add a login before launch. */
export default function VectorizePage() {
  const [inbox, setInbox] = useState<{ path: string; bytes: number }[]>([]);
  const [source, setSource] = useState<Source | null>(null);
  const [colors, setColors] = useState(6);
  const [speckle, setSpeckle] = useState(12);
  const [corners, setCorners] = useState(60);
  const [removeBg, setRemoveBg] = useState(true);
  const [clearHoles, setClearHoles] = useState(true);
  const [snap, setSnap] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [roles, setRoles] = useState<Record<string, Role>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<PropColors | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("icon");
  const [saved, setSaved] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const loadInbox = useCallback(() => fetch("/api/admin/vectorize/inbox").then((r) => r.json()).then(setInbox).catch(() => {}), []);
  useEffect(() => {
    loadInbox();
  }, [loadInbox]);

  const convert = useCallback(async () => {
    if (!source) return;
    setBusy(true);
    setError(null);
    setSaved(null);
    const form = new FormData();
    if (source.kind === "file") form.set("file", source.file);
    else form.set("inbox", source.path);
    form.set("colors", String(colors));
    form.set("speckle", String(speckle));
    form.set("corners", String(corners));
    form.set("removeBackground", String(removeBg));
    form.set("clearHoles", String(clearHoles));
    if (snap) form.set("palette", PROMPT_PALETTE.map((p) => p.hex).join(","));
    const res = await fetch("/api/admin/vectorize", { method: "POST", body: form });
    const body = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(body.error ?? "Conversion failed");
    setResult(body);
    setRoles(body.roles);
  }, [source, colors, speckle, corners, removeBg, clearHoles, snap]);

  // Re-convert shortly after any setting changes.
  useEffect(() => {
    const t = setTimeout(convert, 350);
    return () => clearTimeout(t);
  }, [convert]);

  const themed = useMemo(() => (result ? applyRoles(result.svg, roles) : ""), [result, roles]);
  const vars = theme ? (Object.fromEntries(Object.entries(theme).map(([k, v]) => [`--${k}`, v])) as React.CSSProperties) : undefined;
  const originalUrl = source?.kind === "file" ? source.url : source ? `/api/admin/vectorize/inbox/${source.path.split("/").map(encodeURIComponent).join("/")}` : "";
  const checker = "bg-[repeating-conic-gradient(#f1f1f1_0%_25%,#fff_0%_50%)] bg-[length:20px_20px]";

  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 p-6 text-stone-900">
      <header>
        <h1 className="text-2xl font-semibold">Image to SVG</h1>
        <p className="text-sm text-stone-500">For flat illustrations: removes the background, reduces colours, traces clean vectors and maps colours to theme roles so the art recolours with each template. Painterly art is better kept as an image.</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="flex flex-col gap-4">
          <section className="flex flex-col gap-2 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
            <h2 className="text-sm font-medium">From art-inbox ({inbox.length})</h2>
            {inbox.length === 0 ? (
              <p className="text-xs text-stone-500">Save images into send_invitation/art-inbox/ and they appear here.</p>
            ) : (
              <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto">
                {inbox.map((f) => (
                  <li key={f.path}>
                    <button
                      type="button"
                      onClick={() => {
                        setSource({ kind: "inbox", path: f.path });
                        setName(f.path.split("/").pop()!.replace(/\.[a-z]+$/i, ""));
                      }}
                      className={`w-full truncate rounded-lg px-2 py-1.5 text-left text-sm hover:bg-stone-100 ${source?.kind === "inbox" && source.path === f.path ? "bg-[#7a1230]/10 font-medium" : ""}`}
                    >
                      {f.path}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" onClick={loadInbox} className="self-start text-xs text-stone-500 underline underline-offset-4">
              Refresh
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              id="vec-file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setSource({ kind: "file", file: f, url: URL.createObjectURL(f) });
                setName(f.name.replace(/\.[a-z]+$/i, ""));
              }}
            />
            <label htmlFor="vec-file" className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm ring-1 ring-stone-300 hover:bg-stone-50">
              <ImagePlus className="size-4" aria-hidden /> Or choose a file
            </label>
          </section>

          <section className="flex flex-col gap-4 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
            <h2 className="text-sm font-medium">Settings</h2>
            <Slider label="Colours" hint="Fewer = cleaner shapes" value={colors} min={2} max={12} onChange={setColors} />
            <Slider label="Remove specks" hint="Higher drops tiny bits" value={speckle} min={1} max={64} onChange={setSpeckle} />
            <Slider label="Corner sharpness" hint="Lower = rounder curves" value={corners} min={10} max={170} onChange={setCorners} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={removeBg} onChange={(e) => setRemoveBg(e.target.checked)} className="accent-[#7a1230]" /> Remove background
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={clearHoles} onChange={(e) => setClearHoles(e.target.checked)} disabled={!removeBg} className="accent-[#7a1230]" /> Clear holes inside the art
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} className="accent-[#7a1230]" /> Snap to the prompt pack&apos;s 5 colours
            </label>
          </section>
        </aside>

        <div className="flex min-w-0 flex-col gap-4">
          {!source ? (
            <div className="flex h-96 flex-col items-center justify-center gap-2 rounded-2xl bg-white text-stone-500 ring-1 ring-stone-200">
              <Wand2 className="size-8" aria-hidden />
              Pick an image on the left.
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <figure className="flex flex-col gap-2">
                  <figcaption className="text-xs font-medium tracking-wide text-stone-500 uppercase">Original</figcaption>
                  {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
                  <img src={originalUrl} alt="Original" className={`h-[460px] w-full rounded-2xl object-contain ring-1 ring-stone-200 ${checker}`} />
                </figure>
                <figure className="flex flex-col gap-2">
                  <figcaption className="flex items-center gap-2 text-xs font-medium tracking-wide text-stone-500 uppercase">
                    Vector {busy && <Loader2 className="size-3.5 animate-spin" aria-label="Converting" />}
                    {result && !busy && (
                      <span className="font-normal normal-case">
                        · {result.paths} shapes · {(result.bytes / 1024).toFixed(0)} KB · {result.ms} ms
                      </span>
                    )}
                  </figcaption>
                  <div
                    className={`flex h-[460px] w-full items-center justify-center overflow-hidden rounded-2xl p-2 ring-1 ring-stone-200 ${checker} [&>svg]:max-h-full [&>svg]:max-w-full`}
                    style={vars}
                    // The SVG comes from our own converter (no scripts or links).
                    dangerouslySetInnerHTML={{ __html: themed }}
                  />
                </figure>
              </div>
              {error && (
                <p role="alert" className="text-sm text-red-700">
                  {error}
                </p>
              )}

              {result && (
                <div className="grid gap-4 lg:grid-cols-2">
                  <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
                    <h2 className="text-sm font-medium">Colours and theme roles</h2>
                    <ul className="flex flex-col gap-2">
                      {result.colors.map((c) => (
                        <li key={c.hex} className="flex items-center gap-3 text-sm">
                          <span className="size-7 shrink-0 rounded-md ring-1 ring-stone-300" style={{ background: c.hex }} aria-hidden />
                          <span className="w-20 font-mono text-xs">{c.hex}</span>
                          <span className="w-12 text-right text-xs tabular-nums text-stone-500">{Math.round(c.share * 100)}%</span>
                          <select
                            value={roles[c.hex] ?? "keep"}
                            onChange={(e) => setRoles((r) => ({ ...r, [c.hex]: e.target.value as Role }))}
                            aria-label={`Role for ${c.hex}`}
                            className="ml-auto rounded-lg bg-stone-50 px-2 py-1 text-sm ring-1 ring-stone-200"
                          >
                            {[...ROLES, "keep" as const].map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABEL[r]}
                              </option>
                            ))}
                          </select>
                        </li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-3">
                      <span className="text-xs text-stone-500">Preview a theme:</span>
                      <button type="button" onClick={() => setTheme(null)} className={`rounded-full px-3 py-1 text-xs ring-1 ${!theme ? "bg-stone-900 text-white ring-stone-900" : "ring-stone-300"}`}>
                        Original
                      </button>
                      {THEME_PRESETS.map((t) => (
                        <button
                          key={t.name}
                          type="button"
                          onClick={() => setTheme(t.colors)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs ring-1 ${theme === t.colors ? "bg-stone-900 text-white ring-stone-900" : "ring-stone-300"}`}
                        >
                          <span className="size-2.5 rounded-full" style={{ background: t.colors.primary }} aria-hidden />
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-stone-200">
                    <h2 className="text-sm font-medium">Save</h2>
                    <label className="flex flex-col gap-1 text-sm">
                      Name
                      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="rounded-lg bg-stone-50 px-3 py-2 ring-1 ring-stone-200" />
                    </label>
                    <label className="flex flex-col gap-1 text-sm">
                      Category
                      <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg bg-stone-50 px-3 py-2 ring-1 ring-stone-200">
                        {CATEGORIES.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={name.trim().length < 2}
                        onClick={async () => {
                          const res = await fetch("/api/admin/vectorize/save", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              name,
                              category,
                              svg: result.svg,
                              roles,
                              width: result.width,
                              height: result.height,
                              source: source.kind === "inbox" ? source.path : source.file.name,
                              events: ["wedding"],
                            }),
                          });
                          const body = await res.json().catch(() => ({}));
                          if (res.ok) setSaved(body.id);
                          else setError(body.error ?? "Couldn't save");
                        }}
                        className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#7a1230] px-4 text-sm font-medium text-white disabled:opacity-50"
                      >
                        <Save className="size-4" aria-hidden /> Save to prop library
                      </button>
                      <a
                        href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(themed)}`}
                        download={`${name || "traced"}.svg`}
                        className="inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm ring-1 ring-stone-300 hover:bg-stone-50"
                      >
                        <Download className="size-4" aria-hidden /> Download SVG
                      </a>
                    </div>
                    {saved && (
                      <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-800">
                        <Check className="size-4" aria-hidden /> Saved as {saved}. Templates can now use it.
                      </p>
                    )}
                  </section>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
