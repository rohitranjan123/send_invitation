import { readJson, shortId, writeJson } from "@/lib/growth/store";

/**
 * "Remind us next year": a host's consented request for one message before
 * the first anniversary (or next birthday, and so on) of their event.
 * The automation in scripts/automation.mjs sends it.
 */
export const REMINDER_CONSENT = "Send me one reminder before the date next year. I can stop it any time.";

export type Reminder = {
  id: string;
  slug: string;
  occasion: string;
  names: string;
  /** YYYY-MM-DD of the original event; the reminder is for a year later. */
  eventDate: string;
  name: string;
  phone: string;
  email: string;
  channels: ("whatsapp" | "email")[];
  consentText: string;
  createdAt: number;
  unsubscribed?: boolean;
};

export function getReminder(slug: string): Reminder | undefined {
  return readJson<Reminder[]>("reminders.json", []).find((r) => r.slug === slug && !r.unsubscribed);
}

export function saveReminder(r: Omit<Reminder, "id" | "createdAt">): Reminder {
  const all = readJson<Reminder[]>("reminders.json", []);
  const existing = all.find((x) => x.slug === r.slug);
  const full: Reminder = { ...r, id: existing?.id ?? shortId(12), createdAt: existing?.createdAt ?? Date.now() };
  writeJson("reminders.json", [...all.filter((x) => x.slug !== r.slug), full]);
  return full;
}

export function cancelReminder(slug: string) {
  const all = readJson<Reminder[]>("reminders.json", []);
  for (const r of all) if (r.slug === slug) r.unsubscribed = true;
  writeJson("reminders.json", all);
}
