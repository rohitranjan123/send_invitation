"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, RotateCcw } from "lucide-react";
import type { Settings } from "@/lib/settings/live";

/** Small building blocks for the control panel's screens. */

export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
    cache: "no-store",
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
  return body as T;
}

/** Load all settings; edit a draft of one section; save it. */
export function useSettingsSection<K extends keyof Settings>(key: K) {
  const [draft, setDraft] = useState<Settings[K] | null>(null);
  const [state, setState] = useState<{ busy?: boolean; saved?: boolean; error?: string }>({});
  const load = useCallback(() => api<Settings>("/api/admin/settings").then((s) => setDraft(s[key])), [key]);
  useEffect(() => {
    load().catch((e) => setState({ error: e.message }));
  }, [load]);
  const save = async () => {
    setState({ busy: true });
    try {
      const s = await api<Settings>("/api/admin/settings", { method: "PUT", json: { [key]: draft } });
      setDraft(s[key]);
      setState({ saved: true });
      setTimeout(() => setState((x) => (x.saved ? {} : x)), 2500);
    } catch (e) {
      setState({ error: e instanceof Error ? e.message : String(e) });
    }
  };
  const reset = async () => {
    if (!confirm("Put this section back to the original values?")) return;
    setState({ busy: true });
    try {
      const s = await api<Settings>("/api/admin/settings/reset", { method: "POST", json: { section: key } });
      setDraft(s[key]);
      setState({ saved: true });
    } catch (e) {
      setState({ error: e instanceof Error ? e.message : String(e) });
    }
  };
  return { draft, setDraft, save, reset, state };
}

export function Page({ title, intro, children, actions }: { title: string; intro?: string; children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl text-stone-900">{title}</h1>
          {intro && <p className="max-w-2xl text-sm text-stone-600">{intro}</p>}
        </div>
        {actions}
      </header>
      {children}
    </div>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col gap-4 rounded-2xl bg-white p-5 ring-1 ring-stone-900/5 ${className}`}>
      {title && <h2 className="font-medium text-stone-900">{title}</h2>}
      {children}
    </section>
  );
}

const INPUT = "h-10 w-full rounded-lg bg-stone-50 px-3 text-sm ring-1 ring-stone-900/10 outline-none focus:bg-white focus:ring-2 focus:ring-[#b8860b]";

export function TextField({ label, value, onChange, help, multiline, placeholder, id }: { label: string; value: string; onChange: (v: string) => void; help?: string; multiline?: boolean; placeholder?: string; id?: string }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-stone-700">{label}</span>
      {multiline ? (
        <textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={3} className={`${INPUT} h-auto py-2`} />
      ) : (
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={INPUT} />
      )}
      {help && <span className="text-xs text-stone-500">{help}</span>}
    </label>
  );
}

export function NumberField({ label, value, onChange, help, suffix, step = 1, min = 0, id }: { label: string; value: number; onChange: (v: number) => void; help?: string; suffix?: string; step?: number; min?: number; id?: string }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="font-medium text-stone-700">{label}</span>
      <span className="flex items-center gap-2">
        <input id={id} type="number" value={Number.isFinite(value) ? value : 0} min={min} step={step} onChange={(e) => onChange(Number(e.target.value))} className={INPUT} />
        {suffix && <span className="shrink-0 text-stone-500">{suffix}</span>}
      </span>
      {help && <span className="text-xs text-stone-500">{help}</span>}
    </label>
  );
}

/** A percentage stored as a fraction (0.15) and edited as 15. */
export function PercentField({ label, value, onChange, help, max = 30 }: { label: string; value: number; onChange: (v: number) => void; help?: string; max?: number }) {
  return <NumberField label={label} value={Math.round(value * 1000) / 10} onChange={(v) => onChange(Math.min(max, Math.max(0, v)) / 100)} suffix="%" step={1} help={help} />;
}

export function Toggle({ label, checked, onChange, help }: { label: string; checked: boolean; onChange: (v: boolean) => void; help?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl px-1 py-2">
      <span className="text-sm">
        <span className="font-medium text-stone-800">{label}</span>
        {help && <span className="block text-xs text-stone-500">{help}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-emerald-600" : "bg-stone-300"}`}
      >
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition ${checked ? "left-5.5" : "left-0.5"}`} />
      </button>
    </label>
  );
}

export function SaveBar({ onSave, onReset, state }: { onSave: () => void; onReset?: () => void; state: { busy?: boolean; saved?: boolean; error?: string } }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-3 border-t border-stone-200 bg-[#fbf7f1]/95 px-1 py-3 backdrop-blur">
      <button onClick={onSave} disabled={state.busy} className="inline-flex h-10 items-center gap-2 rounded-full bg-stone-900 px-5 text-sm font-medium text-white hover:bg-stone-800 disabled:opacity-60">
        {state.busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : state.saved ? <Check className="size-4" aria-hidden /> : null} {state.saved ? "Saved" : "Save changes"}
      </button>
      {onReset && (
        <button onClick={onReset} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm text-stone-600 hover:bg-stone-100">
          <RotateCcw className="size-4" aria-hidden /> Reset to original
        </button>
      )}
      <p role="status" aria-live="polite" className="text-sm">
        {state.error ? <span className="text-destructive">{state.error}</span> : state.saved ? <span className="text-emerald-700">Live on the site now.</span> : null}
      </p>
    </div>
  );
}

export const inrs = (n: number) => `₹${n.toLocaleString("en-IN")}`;
export const when = (t: number) => new Date(t).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
