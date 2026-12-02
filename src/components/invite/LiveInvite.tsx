"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, Camera, Check, ChevronRight, Clock, Loader2, MapPin, Megaphone, Minus, Plus, Sparkles } from "lucide-react";
import { googleCalendarUrl, icsFile, inviteDetails, mapUrl, type EventDetail } from "@/lib/invites/details";
import { QrCode } from "@/remotion/QrCode";
import { MusicButton, OpeningCover, Parallax, Petals, Reveal, ScratchReveal, useInviteMusic } from "./SiteParts";
import type { InviteUpdate } from "@/lib/invites/store";
import type { MusicSettings, Template } from "@/remotion/schema";
import type { Project } from "@/remotion/slides";

const InvitePlayer = dynamic(() => import("./InvitePlayer"), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full animate-pulse bg-stone-800" />,
});
const SlideThumb = dynamic(() => import("@/components/editor/SlideThumb"), { ssr: false, loading: () => <div className="h-full w-full bg-[#4a0a18]" /> });

/** The current time, ticking every 30 seconds (null until mounted, so server and browser markup match). */
function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock only exists in the browser
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

function countdownLabel(target: number, now: number | null) {
  if (now === null || Number.isNaN(target)) return null;
  const ms = target - now;
  if (ms <= 0) return "Today";
  const days = Math.floor(ms / 86_400_000);
  const hours = Math.floor((ms % 86_400_000) / 3_600_000);
  return days > 0 ? `${days} day${days === 1 ? "" : "s"} ${hours} hr to go` : `${hours} hr ${Math.floor((ms % 3_600_000) / 60_000)} min to go`;
}

function EventCard({ e, names, pageUrl, qr, index }: { e: EventDetail; names: string; pageUrl: string; qr: boolean; index: number }) {
  const hasDate = !Number.isNaN(e.startsAt);
  return (
    <li className="relative flex flex-col gap-3 rounded-3xl bg-white/95 p-6 shadow-[0_20px_50px_-30px_rgba(60,20,10,0.6)] ring-1 ring-stone-900/5 backdrop-blur">
      <span className="absolute -top-3 left-6 rounded-full bg-[#7a1230] px-3 py-0.5 text-xs font-semibold text-amber-50">{String(index + 1).padStart(2, "0")}</span>
      <h3 className="font-display text-3xl leading-tight text-stone-900">{e.title}</h3>
      <dl className="flex flex-col gap-1.5 text-sm text-stone-700">
        {hasDate && (
          <div className="flex items-start gap-2">
            <dt className="sr-only">When</dt>
            <Clock className="mt-0.5 size-4 shrink-0 text-[#9b2335]" aria-hidden />
            <dd>
              {e.dateLabel}
              {e.timeLabel && ` · ${e.timeLabel}`}
            </dd>
          </div>
        )}
        {(e.venue || e.address) && (
          <div className="flex items-start gap-2">
            <dt className="sr-only">Where</dt>
            <MapPin className="mt-0.5 size-4 shrink-0 text-[#9b2335]" aria-hidden />
            <dd>
              <span className="font-medium text-stone-900">{e.venue}</span>
              {e.address && <span className="block text-stone-600">{e.address}</span>}
            </dd>
          </div>
        )}
      </dl>
      {e.message && <p className="font-display text-lg text-stone-700 italic">{e.message}</p>}
      {e.note && <p className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">{e.note}</p>}
      {qr && (e.venue || e.address || e.mapLink) && (
        <div className="flex items-center gap-4 rounded-2xl bg-stone-50 p-3 ring-1 ring-stone-900/5">
          <QrCode value={mapUrl(e)} size={96} title={`QR code: directions to ${e.venue || e.title}`} />
          <p className="text-sm text-stone-700">
            <span className="block font-medium text-stone-900">Scan for directions</span>
            Point another phone&apos;s camera here to open Google Maps.
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        {(e.venue || e.address) && (
          <a href={mapUrl(e)} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-full bg-stone-900 px-4 text-sm font-medium text-white hover:bg-stone-800">
            <MapPin className="size-4" aria-hidden /> Directions
          </a>
        )}
        {hasDate && (
          <>
            <a
              href={googleCalendarUrl(e, names)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-medium text-stone-900 ring-1 ring-stone-900/15 hover:bg-stone-50"
            >
              <CalendarPlus className="size-4" aria-hidden /> Google Calendar
            </a>
            <a
              href={`data:text/calendar;charset=utf-8,${encodeURIComponent(icsFile(e, names, pageUrl))}`}
              download={`${e.title}.ics`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-medium text-stone-900 ring-1 ring-stone-900/15 hover:bg-stone-50"
            >
              <CalendarPlus className="size-4" aria-hidden /> Apple / Outlook
            </a>
          </>
        )}
      </div>
    </li>
  );
}

function RsvpForm({ slug, events, couple, invitedAs }: { slug: string; events: EventDetail[]; couple: boolean; invitedAs: string }) {
  const [name, setName] = useState(invitedAs);
  const [phone, setPhone] = useState("");
  const [attending, setAttending] = useState<string[]>(events.map((e) => e.id));
  const [guests, setGuests] = useState(2);
  const [side, setSide] = useState("");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "yes" | "no">("idle");
  const [error, setError] = useState<string | null>(null);

  async function send(coming: boolean) {
    setError(null);
    setState("sending");
    const res = await fetch(`/api/invites/${slug}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, guests: coming ? guests : 0, attending: coming ? attending : [], side, message, invitedAs }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error ?? "Couldn't send. Please try again.");
      setState("idle");
      return;
    }
    setState(coming ? "yes" : "no");
  }

  if (state === "yes" || state === "no") {
    return (
      <div className="flex flex-col items-center gap-2 rounded-3xl bg-white p-8 text-center ring-1 ring-stone-900/5" role="status">
        <span className="flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
          <Check className="size-6" aria-hidden />
        </span>
        <p className="font-display text-3xl text-stone-900">{state === "yes" ? `Thank you, ${name.trim()}!` : "Thank you for letting us know"}</p>
        <p className="text-stone-600">{state === "yes" ? "Your RSVP is saved. We can't wait to celebrate with you." : "You'll be missed. Your message has been passed on."}</p>
        <button onClick={() => setState("idle")} className="mt-2 text-sm text-stone-500 underline underline-offset-4">
          Change my answer
        </button>
      </div>
    );
  }

  const sides = couple
    ? [
        ["bride", "Bride's side"],
        ["groom", "Groom's side"],
        ["friend", "Friend"],
      ]
    : [
        ["host", "Family"],
        ["friend", "Friend"],
      ];

  return (
    <form
      className="flex flex-col gap-4 rounded-3xl bg-white p-6 ring-1 ring-stone-900/5 sm:p-8"
      onSubmit={(e) => {
        e.preventDefault();
        send(true);
      }}
    >
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
        Your name
        <input required value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" className="h-12 rounded-xl bg-stone-50 px-4 text-base font-normal ring-1 ring-stone-900/10 outline-none focus:bg-white focus:ring-2 focus:ring-[#b8860b]" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
        Phone <span className="-mt-1 text-xs font-normal text-stone-500">Optional, so the family can reach you</span>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" maxLength={20} autoComplete="tel" className="h-12 rounded-xl bg-stone-50 px-4 text-base font-normal ring-1 ring-stone-900/10 outline-none focus:bg-white focus:ring-2 focus:ring-[#b8860b]" />
      </label>
      {events.length > 1 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-medium text-stone-700">Which functions will you attend?</legend>
          {events.map((e) => (
            <label key={e.id} className="flex items-center gap-3 rounded-xl bg-stone-50 px-4 py-3 ring-1 ring-stone-900/5">
              <input
                type="checkbox"
                checked={attending.includes(e.id)}
                onChange={(ev) => setAttending((a) => (ev.target.checked ? [...a, e.id] : a.filter((x) => x !== e.id)))}
                className="size-4 accent-[#7a1230]"
              />
              <span className="flex-1 text-sm">
                <span className="font-medium text-stone-900">{e.title}</span>
                {e.dateLabel && <span className="block text-xs text-stone-500">{e.dateLabel}</span>}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
        <span id="guests-label">How many people, including you?</span>
        <div className="flex items-center gap-3" role="group" aria-labelledby="guests-label">
          <button type="button" aria-label="Fewer people" onClick={() => setGuests((g) => Math.max(1, g - 1))} className="flex size-11 items-center justify-center rounded-full bg-stone-100 hover:bg-stone-200">
            <Minus className="size-4" />
          </button>
          <span className="w-8 text-center text-xl tabular-nums" aria-live="polite">
            {guests}
          </span>
          <button type="button" aria-label="More people" onClick={() => setGuests((g) => Math.min(30, g + 1))} className="flex size-11 items-center justify-center rounded-full bg-stone-100 hover:bg-stone-200">
            <Plus className="size-4" />
          </button>
        </div>
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-sm font-medium text-stone-700">You are</legend>
        <div className="flex flex-wrap gap-2">
          {sides.map(([v, label]) => (
            <label key={v} className={`cursor-pointer rounded-full px-4 py-2 text-sm ring-1 ${side === v ? "bg-[#7a1230] text-white ring-[#7a1230]" : "bg-white text-stone-700 ring-stone-900/15"}`}>
              <input type="radio" name="side" value={v} checked={side === v} onChange={() => setSide(v)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5 text-sm font-medium text-stone-700">
        A message for the family <span className="-mt-1 text-xs font-normal text-stone-500">Optional</span>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={300} rows={3} className="rounded-xl bg-stone-50 px-4 py-3 text-base font-normal ring-1 ring-stone-900/10 outline-none focus:bg-white focus:ring-2 focus:ring-[#b8860b]" />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="submit"
          disabled={state === "sending" || (events.length > 1 && attending.length === 0)}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-br sm:flex-1 from-[#9b2335] to-[#6b1020] font-medium text-amber-50 shadow-[0_12px_30px_-12px_rgba(107,16,32,0.7)] hover:brightness-110 disabled:opacity-60"
        >
          {state === "sending" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />} Yes, I&apos;ll be there
        </button>
        <button type="button" onClick={() => name.trim() && send(false)} disabled={!name.trim() || state === "sending"} className="inline-flex h-12 items-center justify-center rounded-full px-6 text-stone-700 ring-1 ring-stone-900/15 hover:bg-stone-50 disabled:opacity-50">
          Can&apos;t make it
        </button>
      </div>
    </form>
  );
}

/** The page guests open from WhatsApp: the invite, every function, and RSVP. */
export function LiveInvite({
  slug,
  template,
  project,
  music,
  updates,
  rsvpOpen,
  guest,
  refCode,
  friendDiscount,
  mapQr = false,
  preview = false,
}: {
  /** The map QR add-on (or Event pack) was bought. */
  mapQr?: boolean;
  /** The host's preview while editing: no RSVPs are sent. */
  preview?: boolean;
  refCode: string;
  friendDiscount: number;
  slug: string;
  template: Template;
  project: Project;
  music: MusicSettings | null;
  updates: InviteUpdate[];
  rsvpOpen: boolean;
  guest: string;
}) {
  const d = useMemo(() => inviteDetails(template, project), [template, project]);
  const now = useNow();
  const next = (now !== null ? d.events.find((e) => e.startsAt > now) : undefined) ?? d.events[0];
  const countdown = countdownLabel(next?.startsAt ?? NaN, now);
  const [pageUrl, setPageUrl] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL only exists in the browser
    setPageUrl(window.location.href.split("?")[0]);
  }, []);
  const latest = updates[0];
  const celebrated = now !== null && d.events.length > 0 && d.events[0].startsAt < now;

  const musicPlayer = useInviteMusic(music);
  const firstSlide = project.slides[0];
  const saveDate = d.events.find((e) => e.dateLabel);

  return (
    <div className="min-h-screen bg-[#fbf7f1] text-stone-900" dir="ltr">
      <OpeningCover names={d.names} guest={guest} onOpen={musicPlayer.play} />
      {musicPlayer.has && <MusicButton playing={musicPlayer.playing} onToggle={musicPlayer.toggle} />}
      {preview && (
        <div className="sticky top-0 z-40 bg-amber-300 px-4 py-1.5 text-center text-xs font-semibold text-stone-900">Preview · RSVPs are switched off until you publish</div>
      )}
      {latest && (
        <div role="status" className="sticky top-0 z-30 flex items-center justify-center gap-2 bg-[#7a1230] px-4 py-3 text-center text-sm text-amber-50">
          <Megaphone className="size-4 shrink-0" aria-hidden />
          <span>
            <span className="font-medium">{latest.text}</span>
            <span className="ml-2 text-amber-200/80">{new Date(latest.at).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}</span>
          </span>
        </div>
      )}

      {/* Hero: the design itself as a slow background, names in front, petals between */}
      <header className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-[#2a0610] text-center">
        <Parallax speed={0.45} className="absolute inset-0">
          {/* "cover" the screen with the 9:16 design */}
          <div className="absolute top-1/2 left-1/2 w-[max(100%,calc(100svh*0.5625))] -translate-x-1/2 -translate-y-1/2 opacity-60 blur-[3px]">
            {firstSlide && <SlideThumb template={template} project={project} slide={firstSlide} watermark={preview} />}
          </div>
        </Parallax>
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/45 to-[#fbf7f1]" aria-hidden />
        <Petals />
        <Parallax speed={-0.12} className="relative z-10 flex flex-col items-center gap-5 px-6">
          {guest && <p className="text-sm tracking-wide text-amber-50/90">Dear {guest},</p>}
          <p className="text-xs font-semibold tracking-[0.35em] text-amber-200 uppercase">You are invited</p>
          <h1 className="font-display text-6xl leading-[1.02] text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.5)] sm:text-7xl" dir={d.dir}>
            {d.names}
          </h1>
          {countdown && (
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-4 py-1.5 text-sm text-stone-800 shadow">
              <Sparkles className="size-4 text-[#b8860b]" aria-hidden /> {next?.title} · {countdown}
            </p>
          )}
          <span className="mt-8 animate-bounce text-xs tracking-[0.3em] text-white/80 uppercase motion-reduce:animate-none">Scroll</span>
        </Parallax>
      </header>

      <main className="relative mx-auto flex max-w-xl flex-col gap-16 px-5 pb-16">
        {saveDate && (
          <Reveal>
            <section aria-label="Save the date" className="-mt-10 rounded-3xl bg-white shadow-[0_30px_60px_-30px_rgba(60,20,10,0.5)] ring-1 ring-stone-900/5">
              <ScratchReveal label="Scratch to reveal the date">
                <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Save the date</p>
                <p className="mt-2 font-display text-4xl text-stone-900">{saveDate.dateLabel}</p>
                {saveDate.timeLabel && <p className="text-stone-600">{saveDate.timeLabel}</p>}
              </ScratchReveal>
            </section>
          </Reveal>
        )}

        <Reveal>
          <section aria-labelledby="film-title" className="flex flex-col items-center gap-4">
            <h2 id="film-title" className="font-display text-3xl text-stone-900">
              Our invitation
            </h2>
            <div className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[28px] bg-black shadow-[0_30px_60px_-20px_rgba(60,20,10,0.5)] ring-8 ring-stone-900">
              <InvitePlayer template={template} project={project} music={null} guestName={guest} watermark={preview} />
            </div>
          </section>
        </Reveal>

        {d.events.length > 0 && (
          <section aria-labelledby="events-title" className="flex flex-col gap-6">
            <Reveal>
              <h2 id="events-title" className="text-center font-display text-4xl text-stone-900">
                {d.events.length > 1 ? "The celebrations" : "The celebration"}
              </h2>
            </Reveal>
            <ol className="relative flex flex-col gap-8 border-l-2 border-dashed border-[#e0b050]/60 pl-5" dir={d.dir}>
              {d.events.map((e, i) => (
                <Reveal key={e.id} delay={80}>
                  <EventCard e={e} names={d.names} pageUrl={pageUrl} qr={mapQr} index={i} />
                </Reveal>
              ))}
            </ol>
          </section>
        )}

        <Reveal>
          <section aria-labelledby="rsvp-title" className="flex flex-col gap-4">
            <h2 id="rsvp-title" className="text-center font-display text-4xl text-stone-900">
              Will you join us?
            </h2>
            {preview ? (
              <p className="rounded-3xl bg-white p-6 text-center text-stone-600 ring-1 ring-stone-900/5">Guests answer here once your invite is published.</p>
            ) : rsvpOpen ? (
              <RsvpForm slug={slug} events={d.events} couple={d.couple} invitedAs={guest} />
            ) : (
              <p className="rounded-3xl bg-white p-6 text-center text-stone-600 ring-1 ring-stone-900/5">RSVPs are closed. Please contact the family directly.</p>
            )}
          </section>
        </Reveal>

        {!preview && (
          <Reveal>
            <Link
              href={`/i/${slug}/album`}
              className="group flex items-center gap-4 rounded-3xl bg-white p-5 ring-1 ring-stone-900/5 transition hover:ring-[#9b2335]/40"
            >
              <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[#fbeee6] text-[#9b2335]">
                <Camera className="size-6" aria-hidden />
              </span>
              <span className="flex-1">
                <span className="block font-display text-2xl text-stone-900">Photo album</span>
                <span className="block text-sm text-stone-600">
                  {celebrated ? "Add the photos you took, and see everyone else's." : "During and after the celebration, share your photos with the family here."}
                </span>
              </span>
              <ChevronRight className="size-5 text-stone-400 transition group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </Reveal>
        )}
      </main>

      <footer className="border-t border-stone-900/5 px-5 py-8 text-center text-sm text-stone-600">
        Made with <span className="font-display text-base text-stone-800">Invite Studio</span> ·{" "}
        <Link href={`/?start=1&ref=${refCode}&utm_source=invite-page&utm_medium=footer`} className="font-medium text-[#7a1230] underline underline-offset-4">
          Make your own invitation
        </Link>
        <span className="mt-1 block text-xs text-stone-500">₹{friendDiscount} off for friends of the family, through this link.</span>
        <span className="mt-3 block text-xs text-stone-400">
          <Link href="/privacy" className="hover:text-stone-700">
            Privacy
          </Link>{" "}
          ·{" "}
          <Link href="/terms" className="hover:text-stone-700">
            Terms
          </Link>
        </span>
      </footer>
    </div>
  );
}
