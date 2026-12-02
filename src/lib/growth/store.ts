import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

/**
 * Simple file storage for growth data (drafts, leads, events, outbox).
 * Swap for a database before launch; the shapes stay the same.
 */
const DATA = path.join(/* turbopackIgnore: true */ process.cwd(), "data");

export function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(path.join(DATA, file), "utf8"));
  } catch {
    return fallback;
  }
}

export function writeJson(file: string, value: unknown) {
  const p = path.join(DATA, file);
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(`${p}.tmp`, JSON.stringify(value, null, 1));
  renameSync(`${p}.tmp`, p);
}

/** Short, unguessable id for links (62^10). */
export function shortId(len = 10) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  return Array.from(randomBytes(len), (b) => abc[b % abc.length]).join("");
}

/* ------------------------------ drafts ------------------------------ */

export type Draft = {
  id: string;
  templateId: string;
  format: "video" | "pdf" | "website";
  project: unknown;
  music: unknown;
  createdAt: number;
  updatedAt: number;
};

const draftFile = (id: string) => path.join(DATA, "drafts", `${id}.json`);
export const validDraftId = (id: string) => /^[A-Za-z0-9]{10}$/.test(id);

export function saveDraft(d: Omit<Draft, "id" | "createdAt" | "updatedAt"> & { id?: string }): Draft {
  const now = Date.now();
  const existing = d.id && validDraftId(d.id) ? getDraft(d.id) : undefined;
  const draft: Draft = { ...d, id: existing?.id ?? shortId(), createdAt: existing?.createdAt ?? now, updatedAt: now };
  mkdirSync(path.dirname(draftFile(draft.id)), { recursive: true });
  writeFileSync(draftFile(draft.id), JSON.stringify(draft));
  return draft;
}

export function getDraft(id: string): Draft | undefined {
  if (!validDraftId(id) || !existsSync(draftFile(id))) return undefined;
  return JSON.parse(readFileSync(draftFile(id), "utf8"));
}

/* ------------------------------ leads ------------------------------- */

export const CONSENT_TEXT = "Send me my draft link and reminders about this invite. I can stop them any time.";

export type Lead = {
  id: string;
  draftId: string;
  templateId: string;
  name: string;
  phone: string; // digits with country code, e.g. 919876543210
  email: string;
  channels: ("whatsapp" | "email")[];
  consentText: string;
  eventDate: string | null; // YYYY-MM-DD
  occasion: string;
  createdAt: number;
  convertedAt?: number;
  unsubscribed?: boolean;
};

export function addLead(lead: Omit<Lead, "id" | "createdAt">): Lead {
  const all = readJson<Lead[]>("leads.json", []);
  const existing = all.find((l) => l.draftId === lead.draftId);
  const full: Lead = { ...lead, id: existing?.id ?? shortId(12), createdAt: existing?.createdAt ?? Date.now() };
  writeJson("leads.json", [...all.filter((l) => l.draftId !== lead.draftId), full]);
  return full;
}

export function markLeadConverted(draftId: string) {
  const all = readJson<Lead[]>("leads.json", []);
  let changed = false;
  for (const l of all) {
    if (l.draftId === draftId && !l.convertedAt) {
      l.convertedAt = Date.now();
      changed = true;
    }
  }
  if (changed) writeJson("leads.json", all);
}

/* ------------------------------ events ------------------------------ */

export const FUNNEL_EVENTS = [
  "home_view",
  "start_landing",
  "design_chosen",
  "start_occasion",
  "start_details",
  "start_previews",
  "editor_open",
  "draft_shared",
  "lead_captured",
  "checkout_open",
  "payment_success",
  "export_done",
  "service_request",
] as const;
export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];

export function track(anonId: string, event: FunnelEvent, props: Record<string, string | number> = {}) {
  mkdirSync(DATA, { recursive: true });
  appendFileSync(path.join(DATA, "events.jsonl"), JSON.stringify({ t: Date.now(), anonId, event, props }) + "\n");
}

export function readEvents(): { t: number; anonId: string; event: FunnelEvent; props: Record<string, string | number> }[] {
  try {
    return readFileSync(path.join(DATA, "events.jsonl"), "utf8")
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l));
  } catch {
    return [];
  }
}
