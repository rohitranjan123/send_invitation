"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Copy, Eye, EyeOff, Pencil, Plus, Star, Upload } from "lucide-react";
import { api, Card, Page } from "@/components/admin/kit";

type Row = {
  id: string;
  name: string;
  formats: string[];
  occasions: string[];
  featured: boolean;
  hidden: boolean;
  builtIn: boolean;
  poster: string | null;
  orders: number;
  likes: number;
  shares: number;
  addedAt: string;
};

/** Every design: show or hide, feature, edit details, copy, add new. */
export default function TemplatesAdmin() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [jsonOpen, setJsonOpen] = useState(false);
  const [json, setJson] = useState("");
  const load = useCallback(() => api<Row[]>("/api/admin/templates").then(setRows).catch((e) => setError(e.message)), []);
  useEffect(() => {
    load();
  }, [load]);

  const patch = async (id: string, override: Record<string, unknown>) => {
    setError(null);
    try {
      await api(`/api/admin/templates/${id}`, { method: "PATCH", json: { override } });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  const duplicate = async (row: Row) => {
    const id = prompt("Id for the copy (lowercase, dashes):", `${row.id}-2`);
    if (!id) return;
    const name = prompt("Name for the copy:", `${row.name} II`);
    if (!name) return;
    try {
      await api(`/api/admin/templates/${row.id}/duplicate`, { method: "POST", json: { id, name } });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <Page
      title="Templates"
      intro="Hidden designs leave the catalogue and the start window, but past buyers keep access. Added designs can be edited fully; built-in ones can be copied to edit their layouts."
      actions={
        <button onClick={() => setJsonOpen((o) => !o)} className="inline-flex h-10 items-center gap-2 rounded-full bg-stone-900 px-4 text-sm font-medium text-white">
          <Plus className="size-4" aria-hidden /> Add a design
        </button>
      }
    >
      {error && <p className="text-destructive">{error}</p>}
      {jsonOpen && (
        <Card title="Add a design from its JSON">
          <p className="text-sm text-stone-600">Paste a template JSON (the format in src/remotion/schema.ts). The quickest way is to copy an existing design and edit the copy.</p>
          <textarea value={json} onChange={(e) => setJson(e.target.value)} rows={10} className="rounded-lg bg-stone-50 p-3 font-mono text-xs ring-1 ring-stone-900/10" placeholder='{ "id": "my-design", "name": "…", … }' />
          <button
            onClick={async () => {
              try {
                const r = await api<{ id: string }>("/api/admin/templates", { method: "POST", json: JSON.parse(json) });
                setJson("");
                setJsonOpen(false);
                await load();
                location.assign(`/admin/templates/${r.id}`);
              } catch (e) {
                setError(e instanceof Error ? e.message : String(e));
              }
            }}
            className="inline-flex h-10 items-center gap-2 self-start rounded-full bg-[#7a1230] px-4 text-sm font-medium text-white"
          >
            <Upload className="size-4" aria-hidden /> Add design
          </button>
        </Card>
      )}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {rows?.map((r) => (
          <li key={r.id} className={`flex gap-3 rounded-2xl bg-white p-3 ring-1 ring-stone-900/5 ${r.hidden ? "opacity-60" : ""}`}>
            <div className="h-32 w-24 shrink-0 overflow-hidden rounded-lg bg-stone-100">
              {/* eslint-disable-next-line @next/next/no-img-element -- poster */}
              {r.poster && <img src={`${r.poster}?v=${r.addedAt}`} alt="" className="h-full w-full object-cover object-top" />}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="truncate font-medium">{r.name}</p>
              <p className="truncate text-xs text-stone-500">
                {r.id} · {r.formats.join(", ")} · {r.builtIn ? "built-in" : "added"}
              </p>
              <p className="text-xs text-stone-600">
                {r.orders} sold · {r.likes} likes · {r.shares} shares
              </p>
              <div className="mt-auto flex flex-wrap gap-1">
                <Link href={`/admin/templates/${r.id}`} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs ring-1 ring-stone-900/10 hover:bg-stone-50">
                  <Pencil className="size-3.5" aria-hidden /> Edit
                </Link>
                <button onClick={() => patch(r.id, { featured: !r.featured })} aria-pressed={r.featured} className={`inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs ring-1 ${r.featured ? "bg-amber-100 ring-amber-300" : "ring-stone-900/10 hover:bg-stone-50"}`}>
                  <Star className="size-3.5" aria-hidden /> {r.featured ? "Featured" : "Feature"}
                </button>
                <button onClick={() => patch(r.id, { hidden: !r.hidden })} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs ring-1 ring-stone-900/10 hover:bg-stone-50">
                  {r.hidden ? <Eye className="size-3.5" aria-hidden /> : <EyeOff className="size-3.5" aria-hidden />} {r.hidden ? "Show" : "Hide"}
                </button>
                <button onClick={() => duplicate(r)} className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs ring-1 ring-stone-900/10 hover:bg-stone-50">
                  <Copy className="size-3.5" aria-hidden /> Copy
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Page>
  );
}
