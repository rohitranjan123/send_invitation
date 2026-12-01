"use client";

import { useCallback, useEffect, useState } from "react";
import { BellRing, Camera, Check, Clapperboard, Copy, ExternalLink, Eye, EyeOff, Heart, Loader2, MessageCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { AlbumPhoto } from "@/lib/invites/album";
import type { Rsvp } from "@/lib/invites/store";

const REMINDER_CONSENT = "Send me one reminder before the date next year. I can stop it any time.";
const NEXT_YEAR: Record<string, string> = { wedding: "first anniversary", engagement: "engagement anniversary", anniversary: "next anniversary", birthday: "next birthday" };

function Card({ icon, title, hint, children, action }: { icon: React.ReactNode; title: string; hint: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-white p-6 ring-1 ring-stone-900/5">
      <div className="flex flex-wrap items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#fbeee6] text-[#9b2335]">{icon}</span>
        <div className="min-w-0 flex-1">
          <h2 className="font-medium">{title}</h2>
          <p className="text-sm text-stone-500">{hint}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Album moderation */
function AlbumCard({ slug, hostKey, albumOpen, onAlbumOpen }: { slug: string; hostKey: string; albumOpen: boolean; onAlbumOpen: (v: boolean) => void }) {
  const [photos, setPhotos] = useState<AlbumPhoto[] | null>(null);
  const load = useCallback(() => {
    fetch(`/api/invites/${slug}/album?key=${encodeURIComponent(hostKey)}`)
      .then((r) => r.json())
      .then((b) => setPhotos(b.photos ?? []))
      .catch(() => {});
  }, [slug, hostKey]);
  useEffect(() => {
    load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [load]);

  const act = async (id: string, body: Record<string, unknown>) => {
    await fetch(`/api/invites/${slug}/album`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: hostKey, id, ...body }) });
    load();
  };
  const visible = photos?.filter((p) => !p.hidden).length ?? 0;

  return (
    <Card
      icon={<Camera className="size-5" aria-hidden />}
      title={`Photo album${photos ? ` (${photos.length})` : ""}`}
      hint="Guests add photos from the guest page. Hide any you'd rather not share; only you can see hidden ones."
      action={
        <div className="flex flex-wrap items-center gap-3">
          <a href={`/i/${slug}/album`} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-sm ring-1 ring-stone-900/15 hover:bg-stone-50">
            <ExternalLink className="size-4" aria-hidden /> Open album
          </a>
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <input
              type="checkbox"
              checked={albumOpen}
              onChange={async (e) => {
                const v = e.target.checked;
                await fetch(`/api/invites/${slug}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: hostKey, albumOpen: v }) });
                onAlbumOpen(v);
              }}
              className="accent-[#7a1230]"
            />
            Accepting photos
          </label>
        </div>
      }
    >
      {photos === null ? (
        <p className="text-sm text-stone-500">Loading…</p>
      ) : photos.length === 0 ? (
        <p className="text-sm text-stone-500">No photos yet.</p>
      ) : (
        <>
          <p className="text-xs text-stone-500">
            {visible} shown to guests · {photos.length - visible} hidden
          </p>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
            {photos.map((p) => (
              <li key={p.id} className="group relative overflow-hidden rounded-xl bg-stone-100">
                {/* eslint-disable-next-line @next/next/no-img-element -- album thumbnail from our API */}
                <img
                  src={`/api/invites/${slug}/album/${p.id}-t.webp?key=${encodeURIComponent(hostKey)}`}
                  alt={p.by ? `Photo by ${p.by}` : "Guest photo"}
                  className={`aspect-square w-full object-cover ${p.hidden ? "opacity-40 grayscale" : ""}`}
                  loading="lazy"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-gradient-to-t from-black/70 to-transparent p-1.5 text-white">
                  <span className="truncate text-[11px]">{p.hidden ? "Hidden" : p.by || "Guest"}</span>
                  <span className="flex gap-0.5">
                    <button type="button" onClick={() => act(p.id, { hidden: !p.hidden })} className="inline-flex size-7 items-center justify-center rounded-md hover:bg-white/20" aria-label={p.hidden ? "Show to guests" : "Hide from guests"}>
                      {p.hidden ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
                    </button>
                    <button
                      type="button"
                      onClick={() => confirm("Delete this photo for good?") && act(p.id, { remove: true })}
                      className="inline-flex size-7 items-center justify-center rounded-md hover:bg-white/20"
                      aria-label="Delete photo"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

/** Thank-you messages to guests who came */
function ThanksCard({ slug, hostKey, names, rsvps, origin }: { slug: string; hostKey: string; names: string; rsvps: Rsvp[]; origin: string }) {
  const [making, setMaking] = useState(false);
  const albumUrl = `${origin}/i/${slug}/album`;
  const [text, setText] = useState(`Thank you for being part of our celebration! It meant so much to have you with us.\n\nWe're collecting everyone's photos here; please add yours:\n${albumUrl}\n\nWith love,\n${names}`);
  const [copied, setCopied] = useState(false);
  const came = rsvps.filter((r) => r.attending.length > 0);
  const withPhone = came.filter((r) => r.phone);
  const personal = (r: Rsvp) => `Dear ${r.name},\n${text}`;

  return (
    <Card icon={<Heart className="size-5" aria-hidden />} title="Thank your guests" hint="A personal thank-you on WhatsApp to everyone who said yes, with the album link. Or start a thank-you video in the same design.">
      <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} aria-label="Thank-you message" maxLength={600} />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
        >
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy for a group chat"}
        </Button>
        <Button
          size="sm"
          disabled={making}
          onClick={async () => {
            setMaking(true);
            const res = await fetch(`/api/invites/${slug}/thank-you`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: hostKey }) });
            const body = await res.json().catch(() => ({}));
            setMaking(false);
            if (res.ok) window.open(body.url, "_blank", "noopener");
          }}
        >
          {making ? <Loader2 className="animate-spin" /> : <Clapperboard />} Make a matching thank-you video
        </Button>
      </div>
      {withPhone.length === 0 ? (
        <p className="text-sm text-stone-500">{came.length ? "Guests who said yes didn't leave a phone number; copy the message for your family groups instead." : "Guests who say yes and leave a number will appear here."}</p>
      ) : (
        <ul className="divide-y divide-stone-100">
          {withPhone.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{r.name}</span>
              <a
                href={`https://wa.me/${r.phone.replace(/\D/g, "").replace(/^(\d{10})$/, "91$1")}?text=${encodeURIComponent(personal(r))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#25d366] px-3 text-xs font-medium text-white hover:brightness-95"
                aria-label={`Send thank-you to ${r.name} on WhatsApp`}
              >
                <MessageCircle className="size-3.5" aria-hidden /> Send
              </a>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** One reminder before the date next year */
function NextYearCard({ slug, hostKey, occasion }: { slug: string; hostKey: string; occasion: string }) {
  const [state, setState] = useState<"loading" | "off" | "on" | "sending">("loading");
  const [date, setDate] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const label = NEXT_YEAR[occasion] ?? "celebration next year";

  useEffect(() => {
    fetch(`/api/invites/${slug}/reminder?key=${encodeURIComponent(hostKey)}`)
      .then((r) => r.json())
      .then((b) => {
        setState(b.reminder ? "on" : "off");
        if (b.reminder) setDate(b.reminder.eventDate);
      })
      .catch(() => setState("off"));
  }, [slug, hostKey]);

  const nextDate = date ? new Date(`${date}T00:00:00`) : null;
  if (nextDate) nextDate.setFullYear(nextDate.getFullYear() + 1);

  return (
    <Card icon={<BellRing className="size-5" aria-hidden />} title={`Remind us before our ${label}`} hint="One message two weeks before, so you can plan or send wishes. Nothing else.">
      {state === "loading" ? null : state === "on" ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
          <Check className="size-4" aria-hidden />
          <span className="flex-1">Reminder set{nextDate ? ` for two weeks before ${nextDate.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}` : ""}.</span>
          <button
            type="button"
            className="text-emerald-900 underline underline-offset-4"
            onClick={async () => {
              await fetch(`/api/invites/${slug}/reminder`, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: hostKey }) });
              setState("off");
            }}
          >
            Cancel it
          </button>
        </div>
      ) : (
        <form
          className="flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setState("sending");
            setError(null);
            const res = await fetch(`/api/invites/${slug}/reminder`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ key: hostKey, name, phone, email, consent }),
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) {
              setError(body.error ?? "Couldn't set the reminder");
              setState("off");
              return;
            }
            setDate(body.eventDate);
            setState("on");
          }}
        >
          <div className="grid gap-2 sm:grid-cols-3">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" aria-label="Your name" maxLength={60} autoComplete="name" />
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp number" aria-label="WhatsApp number" inputMode="tel" autoComplete="tel" maxLength={20} />
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email (optional)" aria-label="Email" type="email" autoComplete="email" maxLength={120} />
          </div>
          <label className="flex items-start gap-2 text-xs text-stone-600">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 accent-[#7a1230]" required />
            {REMINDER_CONSENT}
          </label>
          <Button type="submit" className="w-fit" disabled={!consent || (!phone && !email) || state === "sending"}>
            {state === "sending" ? <Loader2 className="animate-spin" /> : <BellRing />} Set reminder
          </Button>
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
        </form>
      )}
    </Card>
  );
}

/** Host dashboard: everything for after the celebration. */
export function AfterCelebration(props: {
  slug: string;
  hostKey: string;
  names: string;
  occasion: string;
  rsvps: Rsvp[];
  origin: string;
  albumOpen: boolean;
  onAlbumOpen: (v: boolean) => void;
  firstEventAt: number;
}) {
  const [celebrated, setCelebrated] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the clock only exists in the browser
    setCelebrated(props.firstEventAt < Date.now());
  }, [props.firstEventAt]);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="font-display text-3xl text-stone-900">After the celebration</h2>
        <p className="text-sm text-stone-500">{celebrated ? "Collect the photos, thank everyone, and keep the date for next year." : "Ready for when the day is done. The album is open from now."}</p>
      </div>
      <AlbumCard slug={props.slug} hostKey={props.hostKey} albumOpen={props.albumOpen} onAlbumOpen={props.onAlbumOpen} />
      <ThanksCard slug={props.slug} hostKey={props.hostKey} names={props.names} rsvps={props.rsvps} origin={props.origin} />
      <NextYearCard slug={props.slug} hostKey={props.hostKey} occasion={props.occasion} />
    </div>
  );
}
