/**
 * Message automation: turns leads (people who asked for their draft link)
 * into scheduled messages in data/outbox.json, then sends what is due.
 *
 * Runs inside the render worker every minute. Without a messaging provider
 * configured, messages stay in the outbox marked "needs_provider", so you
 * can see exactly what would have been sent.
 *
 *   Email:    RESEND_API_KEY and EMAIL_FROM (e.g. "Invite Studio <hello@yourdomain.in>")
 *   WhatsApp: business-initiated messages need Meta-approved templates; they
 *             are queued here until a WhatsApp Business API provider is connected.
 */
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./render-lib.mjs";

const DATA = path.join(ROOT, "data");
const APP_URL = process.env.APP_URL ?? "http://localhost:3000";
const DAY = 86_400_000;
const PRICE = { video: 499, eventPack: 999 };

const read = (f, fb) => {
  try {
    return JSON.parse(readFileSync(path.join(DATA, f), "utf8"));
  } catch {
    return fb;
  }
};
const write = (f, v) => {
  mkdirSync(DATA, { recursive: true });
  writeFileSync(path.join(DATA, `${f}.tmp`), JSON.stringify(v, null, 1));
  renameSync(path.join(DATA, `${f}.tmp`), path.join(DATA, f));
};

const dateMs = (d) => (d ? Date.parse(`${d}T09:00:00+05:30`) : NaN);

/** The sequence for one lead: [key, dueAt, text] entries; null when a step doesn't apply. */
function steps(lead) {
  const link = `${APP_URL}/d/${lead.draftId}`;
  const stop = `${APP_URL}/api/leads/unsubscribe?id=${lead.id}`;
  const hi = lead.name ? `Hi ${lead.name}, ` : "Hi, ";
  const event = dateMs(lead.eventDate);
  const out = [
    // Sent straight away: this is what they asked for
    ["draft_link", lead.createdAt, `${hi}here is your invitation draft: ${link}\nOpen it any time to keep editing. Stop messages: ${stop}`],
  ];
  if (!lead.convertedAt) {
    out.push(["reminder_24h", lead.createdAt + DAY, `${hi}your invite is saved and ready when you are: ${link}\nDownload without the watermark from ₹${PRICE.video}. Stop messages: ${stop}`]);
    if (!Number.isNaN(event) && event - 21 * DAY > lead.createdAt + DAY) {
      out.push(["send_window_21d", event - 21 * DAY, `${hi}invites usually go out about three weeks before the day, and yours is in 21 days. Your draft: ${link}\nStop messages: ${stop}`]);
    }
    if (!Number.isNaN(event) && event - 3 * DAY > lead.createdAt + DAY) {
      out.push(["last_call_3d", event - 3 * DAY, `${hi}your event is in 3 days. Your invite is one tap away: ${link}\nStop messages: ${stop}`]);
    }
  } else if (!Number.isNaN(event)) {
    out.push(["thank_you_1d", event + DAY, `${hi}we hope the celebration was wonderful! Want a matching thank-you message for your guests? ${link}\nStop messages: ${stop}`]);
  }
  return out;
}

async function sendEmail(to, text) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject: "Your invitation", text }),
  });
  if (!res.ok) throw new Error(`Email provider ${res.status}`);
}

const NEXT_YEAR_LABEL = { wedding: "first anniversary", anniversary: "anniversary", birthday: "birthday", engagement: "engagement anniversary" };

/** Queue (or cancel) the one-off reminder before the date comes round again. */
function scheduleReminders(outbox, keys, now) {
  let changed = false;
  for (const r of read("reminders.json", [])) {
    for (const channel of r.channels) {
      const key = `reminder:${r.id}:${channel}`;
      const queued = outbox.find((m) => m.key === key);
      if (r.unsubscribed) {
        if (queued?.status === "queued") {
          queued.status = "cancelled";
          changed = true;
        }
        continue;
      }
      if (keys.has(key)) continue;
      const event = dateMs(r.eventDate);
      if (Number.isNaN(event)) continue;
      const next = new Date(event);
      next.setFullYear(next.getFullYear() + 1);
      const label = NEXT_YEAR_LABEL[r.occasion] ?? "celebration";
      const occasion = r.occasion === "wedding" || r.occasion === "engagement" ? "anniversary" : r.occasion;
      const hi = r.name ? `Hi ${r.name}, ` : "Hi, ";
      const text = `${hi}${r.names}'s ${label} is two weeks away. Make an invitation or a wishes video in a minute: ${APP_URL}/start?occasion=${occasion}&from=reminder\nStop messages: ${APP_URL}/api/leads/unsubscribe?id=${r.id}`;
      outbox.push({ id: randomUUID(), key, leadId: r.id, step: "next_year_14d", channel, to: channel === "email" ? r.email : r.phone, text, dueAt: Math.max(now, next.getTime() - 14 * DAY), status: "queued", createdAt: now });
      keys.add(key);
      changed = true;
    }
  }
  return changed;
}

/** Development inbox (same file the app writes; see src/lib/dev/inbox.ts). */
function devInbox(msg) {
  const all = read("dev-inbox.json", []);
  all.unshift({ ...msg, id: randomUUID().slice(0, 12), at: Date.now() });
  write("dev-inbox.json", all.slice(0, 500));
}

export async function runAutomation(now = Date.now()) {
  const leads = read("leads.json", []);
  const outbox = read("outbox.json", []);
  const keys = new Set(outbox.map((m) => m.key));
  let changed = false;

  // 1. Schedule
  for (const lead of leads) {
    if (lead.unsubscribed) continue;
    for (const [step, dueAt, text] of steps(lead)) {
      for (const channel of lead.channels) {
        const key = `${lead.id}:${step}:${channel}`;
        if (keys.has(key)) continue;
        outbox.push({ id: randomUUID(), key, leadId: lead.id, step, channel, to: channel === "email" ? lead.email : lead.phone, text, dueAt, status: "queued", createdAt: now });
        keys.add(key);
        changed = true;
      }
    }
  }

  // 2. Cancel queued reminders for leads who bought or opted out
  const byId = new Map(leads.map((l) => [l.id, l]));
  for (const m of outbox) {
    const lead = byId.get(m.leadId);
    if (m.status !== "queued" || !lead) continue;
    if (lead.unsubscribed || (lead.convertedAt && m.step !== "draft_link" && m.step !== "thank_you_1d")) {
      m.status = "cancelled";
      changed = true;
    }
  }

  // 3. Send what is due
  for (const m of outbox) {
    if (m.status !== "queued" || m.dueAt > now) continue;
    try {
      if (m.channel === "email" && process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
        await sendEmail(m.to, m.text);
        m.status = "sent";
        m.sentAt = now;
      } else if (process.env.NODE_ENV !== "production") {
        // Development: deliver to the local inbox at /dev/inbox instead.
        devInbox({ channel: m.channel, to: m.channel === "whatsapp" ? `+${m.to}` : m.to, kind: m.step.replace(/_/g, " "), text: m.text });
        m.status = "sent";
        m.sentAt = now;
        m.mock = true;
      } else {
        m.status = "needs_provider";
      }
    } catch (e) {
      m.status = "failed";
      m.error = String(e?.message ?? e);
    }
    changed = true;
  }

  // 4. "Remind us next year" requests from hosts (one message, two weeks before)
  changed = scheduleReminders(outbox, keys, now) || changed;

  if (changed) write("outbox.json", outbox);
}
