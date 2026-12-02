"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, ImageIcon, Loader2, Trash2 } from "lucide-react";
import { api, Card, Page, SaveBar, TextField, Toggle } from "@/components/admin/kit";
import { STYLES, TRADITIONS } from "@/lib/catalog/shared";
import { OCCASION_IDS, OCCASIONS } from "@/remotion/occasions";
import type { Template } from "@/remotion/schema";

type Data = { template: Template; override: Record<string, unknown> & { hidden?: boolean }; builtIn: boolean };

/** One design: catalogue details, visibility, poster, and (for added designs) the full JSON. */
export default function TemplateAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [d, setD] = useState<Data | null>(null);
  const [meta, setMeta] = useState<Partial<Template> & { hidden?: boolean }>({});
  const [json, setJson] = useState("");
  const [state, setState] = useState<{ busy?: boolean; saved?: boolean; error?: string }>({});
  const [poster, setPoster] = useState<string | null>(null);

  const load = () =>
    api<Data>(`/api/admin/templates/${id}`).then((x) => {
      setD(x);
      const t = x.template;
      setMeta({ name: t.name, description: t.description, featured: t.featured, tradition: t.tradition, style: t.style, occasions: t.occasions, addedAt: t.addedAt, formats: t.formats, hidden: !!x.override.hidden });
      setJson(JSON.stringify(t, null, 2));
    });
  useEffect(() => {
    load().catch((e) => setState({ error: e.message }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once per id
  }, [id]);

  const save = async () => {
    setState({ busy: true });
    try {
      const body: Record<string, unknown> = { override: meta };
      if (d && !d.builtIn && json.trim() !== JSON.stringify(d.template, null, 2)) body.template = JSON.parse(json);
      await api(`/api/admin/templates/${id}`, { method: "PATCH", json: body });
      await load();
      setState({ saved: true });
    } catch (e) {
      setState({ error: e instanceof Error ? e.message : String(e) });
    }
  };

  const makePoster = async () => {
    setPoster("Starting…");
    try {
      const { jobId } = await api<{ jobId: string }>(`/api/admin/templates/${id}/poster`, { method: "POST" });
      for (let i = 0; i < 120; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const s = await api<{ stage: string; error?: string }>(`/api/render/${jobId}`);
        if (s.stage === "done") return setPoster(`done:${Date.now()}`);
        if (s.stage === "error") return setPoster(`Failed: ${s.error}`);
        setPoster(`Rendering (${s.stage})…`);
      }
    } catch (e) {
      setPoster(`Failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  if (!d) return <Page title="Template">{state.error && <p className="text-destructive">{state.error}</p>}</Page>;
  const list = (k: "style" | "occasions", v: string) => {
    const cur = (meta[k] as string[] | undefined) ?? [];
    setMeta({ ...meta, [k]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
  };

  return (
    <Page
      title={d.template.name}
      intro={`${id} · ${d.builtIn ? "built-in design (layouts live in the code; copy it to edit layouts here)" : "added in the control panel"}`}
      actions={
        <div className="flex gap-2">
          <Link href="/admin/templates" className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm ring-1 ring-stone-900/10">
            <ArrowLeft className="size-4" aria-hidden /> All templates
          </Link>
          <a href={`/templates/${id}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm ring-1 ring-stone-900/10">
            <ExternalLink className="size-4" aria-hidden /> View
          </a>
        </div>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <Card title="Catalogue details">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Name" value={meta.name ?? ""} onChange={(v) => setMeta({ ...meta, name: v })} />
            <TextField label="Added on (YYYY-MM-DD, “New” for 30 days)" value={meta.addedAt ?? ""} onChange={(v) => setMeta({ ...meta, addedAt: v })} />
          </div>
          <TextField label="Description" multiline value={meta.description ?? ""} onChange={(v) => setMeta({ ...meta, description: v })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Toggle label="Featured (badge and home page)" checked={!!meta.featured} onChange={(v) => setMeta({ ...meta, featured: v })} />
            <Toggle label="Hidden from the catalogue" checked={!!meta.hidden} onChange={(v) => setMeta({ ...meta, hidden: v })} />
          </div>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-stone-700">Tradition</span>
            <select value={meta.tradition} onChange={(e) => setMeta({ ...meta, tradition: e.target.value as Template["tradition"] })} className="h-10 rounded-lg bg-stone-50 px-2 ring-1 ring-stone-900/10">
              {Object.entries(TRADITIONS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-1 text-sm font-medium text-stone-700">Style</legend>
            {Object.entries(STYLES).map(([v, l]) => (
              <label key={v} className="flex items-center gap-1.5 rounded-full bg-stone-50 px-3 py-1 text-sm ring-1 ring-stone-900/10">
                <input type="checkbox" checked={!!meta.style?.includes(v as never)} onChange={() => list("style", v)} /> {l}
              </label>
            ))}
          </fieldset>
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-1 text-sm font-medium text-stone-700">Occasions (the first is the default)</legend>
            {OCCASION_IDS.map((o) => (
              <label key={o} className="flex items-center gap-1.5 rounded-full bg-stone-50 px-3 py-1 text-sm ring-1 ring-stone-900/10">
                <input type="checkbox" checked={!!meta.occasions?.includes(o)} onChange={() => list("occasions", o)} /> {OCCASIONS[o].label}
              </label>
            ))}
          </fieldset>
          <p className="text-xs text-stone-500">Prices for this design are under Prices and sales.</p>
        </Card>
        <Card title="Poster">
          {/* eslint-disable-next-line @next/next/no-img-element -- poster */}
          <img src={`/thumbs/${id}.webp?v=${poster ?? "0"}`} alt="" className="w-full rounded-lg bg-stone-100" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
          <button onClick={makePoster} className="inline-flex h-10 items-center justify-center gap-2 rounded-full text-sm ring-1 ring-stone-900/15 hover:bg-stone-50">
            {poster && !poster.startsWith("done") && !poster.startsWith("Failed") ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <ImageIcon className="size-4" aria-hidden />} Make poster
          </button>
          {poster && !poster.startsWith("done") && <p className="text-xs text-stone-600">{poster}</p>}
        </Card>
      </div>
      {!d.builtIn && (
        <Card title="Design JSON (layouts, fields, pages)">
          <textarea value={json} onChange={(e) => setJson(e.target.value)} rows={18} spellCheck={false} className="rounded-lg bg-stone-50 p-3 font-mono text-xs ring-1 ring-stone-900/10" />
          <button
            onClick={async () => {
              if (!confirm(`Delete ${d.template.name}? Past buyers lose access to editing it.`)) return;
              await api(`/api/admin/templates/${id}`, { method: "DELETE" });
              location.assign("/admin/templates");
            }}
            className="inline-flex items-center gap-1.5 self-start text-sm text-red-700 hover:underline"
          >
            <Trash2 className="size-4" aria-hidden /> Delete this design
          </button>
        </Card>
      )}
      <SaveBar onSave={save} state={state} />
    </Page>
  );
}
