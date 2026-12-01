import { readJson, writeJson, type Lead } from "@/lib/growth/store";
import type { Reminder } from "@/lib/invites/reminders";

/** One-tap opt-out from reminder messages. */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const leads = readJson<Lead[]>("leads.json", []);
  const lead = leads.find((l) => l.id === id);
  if (lead) {
    lead.unsubscribed = true;
    writeJson("leads.json", leads);
  }
  // The same link stops a "remind us next year" message.
  const reminders = readJson<Reminder[]>("reminders.json", []);
  const reminder = reminders.find((r) => r.id === id);
  if (reminder) {
    reminder.unsubscribed = true;
    writeJson("reminders.json", reminders);
  }
  return new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Unsubscribed</title><body style="font-family:system-ui;max-width:32rem;margin:15vh auto;padding:0 1rem;color:#1c1917"><h1 style="font-weight:600">You're unsubscribed</h1><p>We won't send you any more reminders about this invite. Your links still work.</p></body>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}
