import { slideValues } from "@/remotion/build";
import { directionsUrl, safeMapLink } from "@/remotion/maps";
import { LANGUAGES } from "@/remotion/i18n";
import { OCCASIONS } from "@/remotion/occasions";
import type { Template } from "@/remotion/schema";
import type { Project } from "@/remotion/slides";

export type EventDetail = {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  dateLabel: string;
  timeLabel: string;
  venue: string;
  address: string;
  note: string;
  message: string;
  /** A Google Maps link the host pasted, if any. */
  mapLink: string;
  /** Milliseconds since epoch, India time; NaN when no date. */
  startsAt: number;
};

/** Everything a guest page needs, worked out from the invite's slides. */
export function inviteDetails(template: Template, project: Project) {
  const lang = LANGUAGES[project.language];
  const first = project.slides[0];
  const v0 = slideValues(template, project, first);
  const occasion = OCCASIONS[project.occasion];
  const events: EventDetail[] = project.slides
    .filter((s) => s.type === "event")
    .map((s) => {
      const v = slideValues(template, project, s);
      const startsAt = v.date ? Date.parse(`${v.date}T${v.time || "18:00"}:00+05:30`) : NaN;
      const fmt = (o: Intl.DateTimeFormatOptions) => {
        try {
          return new Intl.DateTimeFormat(lang.locale, { timeZone: "Asia/Kolkata", ...o }).format(startsAt);
        } catch {
          return "";
        }
      };
      return {
        id: s.id,
        title: v.title,
        date: v.date,
        time: v.time,
        dateLabel: Number.isNaN(startsAt) ? "" : fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
        timeLabel: Number.isNaN(startsAt) || !v.time ? "" : fmt({ hour: "numeric", minute: "2-digit" }),
        venue: v.venue,
        address: v.address,
        note: v.note,
        message: v.message,
        mapLink: safeMapLink(v.mapLink),
        startsAt,
      };
    })
    .sort((a, b) => (a.startsAt || 0) - (b.startsAt || 0));

  return {
    names: v0.names,
    couple: occasion.couple && !!v0.name2,
    occasionLabel: occasion.label,
    language: project.language,
    dir: lang.dir,
    events,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");
/** "20270214T193000" in India time, for calendar links. */
function calStamp(ms: number) {
  const d = new Date(ms + 5.5 * 3600_000);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00`;
}

export function googleCalendarUrl(e: EventDetail, names: string) {
  const end = e.startsAt + 3 * 3600_000;
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `${e.title} · ${names}`,
    dates: `${calStamp(e.startsAt)}/${calStamp(end)}`,
    ctz: "Asia/Kolkata",
    location: [e.venue, e.address].filter(Boolean).join(", "),
    details: e.message,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function icsFile(e: EventDetail, names: string, url: string) {
  const esc = (s: string) => s.replace(/[\\,;]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
  const end = e.startsAt + 3 * 3600_000;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Invite Studio//EN",
    "BEGIN:VEVENT",
    `UID:${e.id}-${e.startsAt}@invite-studio`,
    // Fixed stamp so the server and browser build the same file.
    `DTSTAMP:${new Date(e.startsAt).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;TZID=Asia/Kolkata:${calStamp(e.startsAt)}`,
    `DTEND;TZID=Asia/Kolkata:${calStamp(end)}`,
    `SUMMARY:${esc(`${e.title} · ${names}`)}`,
    `LOCATION:${esc([e.venue, e.address].filter(Boolean).join(", "))}`,
    `DESCRIPTION:${esc(`${e.message}\n${url}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export { safeMapLink } from "@/remotion/maps";

/** Directions: the host's own Maps link, or a search for the venue and address. */
export const mapUrl = (e: Pick<EventDetail, "mapLink" | "venue" | "address">) => directionsUrl(e);
