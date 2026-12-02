"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, ExternalLink, Loader2, Megaphone, MessageCircle, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { AfterCelebration } from "@/components/invite/AfterCelebration";
import { ReferralCard, type ReferralInfo } from "@/components/invite/ReferralCard";
import { inviteDetails } from "@/lib/invites/details";
import type { Invite, Rsvp } from "@/lib/invites/store";
import type { Template } from "@/remotion/schema";
import { projectSchema } from "@/remotion/slides";

const SIDE: Record<string, string> = { bride: "Bride's side", groom: "Groom's side", host: "Family", friend: "Friend", "": "Not given" };

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-white p-4 ring-1 ring-stone-900/5">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="text-3xl font-semibold tracking-tight text-stone-900 tabular-nums">{value}</p>
    </div>
  );
}

function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      className={className}
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check /> : <Copy />} {done ? "Copied" : label}
    </Button>
  );
}

/** The host's private page: RSVPs, event-day updates and personal guest links. */
export function HostDashboard({ slug, template }: { slug: string; template: Template }) {
  const [key, setKey] = useState<string | null>(null);
  const [data, setData] = useState<{ invite: Invite; rsvps: Rsvp[]; referral?: ReferralInfo } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [update, setUpdate] = useState("");
  const [posting, setPosting] = useState(false);
  const [guestList, setGuestList] = useState("");
  const [origin, setOrigin] = useState("");

  const load = useCallback(async (k: string) => {
    const res = await fetch(`/api/invites/${slug}?key=${encodeURIComponent(k)}`, { cache: "no-store" });
    if (!res.ok) return setError("This management link isn't valid. Use the link you got when you published.");
    setData(await res.json());
  }, [slug]);

  useEffect(() => {
    const k = new URLSearchParams(window.location.search).get("key");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the key and origin only exist in the browser
    setKey(k);
    setOrigin(window.location.origin);
    if (!k) {
      setError("Open this page with the management link you got when you published.");
      return;
    }
    load(k);
    const t = setInterval(() => load(k), 20_000);
    return () => clearInterval(t);
  }, [load]);

  const details = useMemo(() => {
    const p = data && projectSchema.safeParse(data.invite.project);
    return p?.success ? inviteDetails(template, p.data) : null;
  }, [data, template]);

  if (error) return <p className="mx-auto max-w-xl p-10 text-center text-stone-600">{error}</p>;
  if (!data || !details || !key) return <p className="p-10 text-center text-stone-500">Loading…</p>;

  const { invite, rsvps } = data;
  const guestUrl = `${origin}/i/${slug}`;
  const coming = rsvps.filter((r) => r.attending.length > 0);
  const people = coming.reduce((s, r) => s + r.guests, 0);
  const perEvent = details.events.map((e) => ({ e, people: coming.filter((r) => r.attending.includes(e.id)).reduce((s, r) => s + r.guests, 0) }));
  const names = guestList
    .split("\n")
    .map((n) => n.trim())
    .filter(Boolean)
    .slice(0, 500);
  const personal = (n: string) => `${guestUrl}?to=${encodeURIComponent(n)}`;
  const waText = (n: string) => `Dear ${n},\nYou are warmly invited to ${details.names}'s ${details.occasionLabel.toLowerCase()}. All the details are here, and you can tell us if you're coming:\n${personal(n)}`;

  const csv = () => {
    const rows = [["Name", "Phone", "People", "Attending", "Side", "Message", "Invited as", "Answered"]];
    for (const r of rsvps) {
      rows.push([
        r.name,
        r.phone,
        String(r.guests),
        r.attending.length ? details.events.filter((e) => r.attending.includes(e.id)).map((e) => e.title).join(" + ") : "Not coming",
        SIDE[r.side] ?? r.side,
        r.message,
        r.invitedAs,
        new Date(r.createdAt).toLocaleString("en-IN"),
      ]);
    }
    const body = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([`﻿${body}`], { type: "text/csv" }));
    a.download = `rsvps-${slug}.csv`;
    a.click();
  };

  const postUpdate = async (payload: Record<string, string>) => {
    setPosting(true);
    const res = await fetch(`/api/invites/${slug}/updates`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, ...payload }) });
    if (res.ok) {
      const body = await res.json();
      setData((d) => (d ? { ...d, invite: { ...d.invite, updates: body.updates } } : d));
      setUpdate("");
    }
    setPosting(false);
  };

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-8 px-5 py-10">
      <header className="flex flex-wrap items-end gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.3em] text-[#9b2335] uppercase">Your live invite</p>
          <h1 className="font-display text-4xl text-stone-900">{details.names}</h1>
          <p className="text-sm text-stone-500">Keep this page private: it&apos;s your management link.</p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <a href={guestUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-stone-900 px-3 text-sm font-medium text-white hover:bg-stone-800">
            <ExternalLink className="size-4" aria-hidden /> Open guest page
          </a>
          <CopyButton text={guestUrl} label="Copy guest link" className="h-8 px-3 text-sm" />
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`You are invited! ${guestUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#25d366] px-3 text-sm font-medium text-white hover:brightness-95"
          >
            <MessageCircle className="size-4" aria-hidden /> Share on WhatsApp
          </a>
        </div>
      </header>

      <section aria-label="Replies summary" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Replies" value={rsvps.length} />
        <Stat label="People coming" value={people} />
        <Stat label="Can't come" value={rsvps.length - coming.length} />
        <Stat label="Personal links" value={names.length} />
      </section>

      {perEvent.length > 1 && (
        <section aria-labelledby="per-event" className="rounded-3xl bg-white p-6 ring-1 ring-stone-900/5">
          <h2 id="per-event" className="mb-3 font-medium">
            People per function
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {perEvent.map(({ e, people: n }) => (
              <li key={e.id} className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3">
                <span>
                  <span className="font-medium">{e.title}</span>
                  <span className="block text-xs text-stone-500">{e.dateLabel}</span>
                </span>
                <span className="flex items-center gap-1 tabular-nums">
                  <Users className="size-4 text-stone-400" aria-hidden /> {n}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="updates" className="rounded-3xl bg-white p-6 ring-1 ring-stone-900/5">
        <h2 id="updates" className="font-medium">
          Event-day updates
        </h2>
        <p className="mb-3 text-sm text-stone-500">Shows at the top of the guest page straight away, e.g. “Baraat has left the hotel” or “Lunch is served”.</p>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (update.trim()) postUpdate({ text: update });
          }}
        >
          <input
            value={update}
            onChange={(e) => setUpdate(e.target.value)}
            maxLength={200}
            placeholder="Type an update for guests"
            aria-label="Update for guests"
            className="h-11 flex-1 rounded-xl bg-stone-50 px-4 ring-1 ring-stone-900/10 outline-none focus:bg-white focus:ring-2 focus:ring-[#b8860b]"
          />
          <Button type="submit" className="h-11" disabled={posting || !update.trim()}>
            {posting ? <Loader2 className="animate-spin" /> : <Megaphone />} Post update
          </Button>
        </form>
        {invite.updates.length > 0 && (
          <ul className="mt-4 flex flex-col divide-y divide-stone-100">
            {invite.updates.map((u) => (
              <li key={u.id} className="flex items-center gap-3 py-2 text-sm">
                <span className="text-xs text-stone-500 tabular-nums">{new Date(u.at).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}</span>
                <span className="flex-1">{u.text}</span>
                <Button variant="ghost" size="icon-sm" aria-label="Remove update" onClick={() => postUpdate({ remove: u.id })}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="guests" className="rounded-3xl bg-white p-6 ring-1 ring-stone-900/5">
        <h2 id="guests" className="font-medium">
          Personal invite links
        </h2>
        <p className="mb-3 text-sm text-stone-500">Paste your guest list, one family per line. Each gets a link that greets them by name, in the video and on the page.</p>
        <Textarea value={guestList} onChange={(e) => setGuestList(e.target.value)} rows={5} placeholder={"Sharma ji and family\nMehta uncle and aunty\nRiya and Kabir"} aria-label="Guest list" />
        {names.length > 0 && (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <CopyButton text={names.map((n) => `${n}: ${personal(n)}`).join("\n")} label={`Copy all ${names.length} links`} />
            </div>
            <ul className="mt-3 flex max-h-96 flex-col divide-y divide-stone-100 overflow-y-auto">
              {names.map((n) => (
                <li key={n} className="flex items-center gap-3 py-2 text-sm">
                  <span className="flex-1 truncate">{n}</span>
                  <CopyButton text={personal(n)} label="Link" />
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(waText(n))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#25d366] px-2.5 text-xs font-medium text-white hover:brightness-95"
                  >
                    <MessageCircle className="size-3.5" aria-hidden /> Send
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section aria-labelledby="replies" className="rounded-3xl bg-white p-6 ring-1 ring-stone-900/5">
        <div className="mb-3 flex items-center gap-3">
          <h2 id="replies" className="font-medium">
            Replies ({rsvps.length})
          </h2>
          <Button variant="outline" size="sm" className="ml-auto" onClick={csv} disabled={!rsvps.length}>
            <Download /> Download CSV
          </Button>
          <label className="flex items-center gap-2 text-sm text-stone-600">
            <input
              type="checkbox"
              checked={invite.rsvpOpen}
              onChange={async (e) => {
                const rsvpOpen = e.target.checked;
                await fetch(`/api/invites/${slug}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key, rsvpOpen }) });
                setData((d) => (d ? { ...d, invite: { ...d.invite, rsvpOpen } } : d));
              }}
              className="accent-[#7a1230]"
            />
            Accepting replies
          </label>
        </div>
        {rsvps.length === 0 ? (
          <p className="text-sm text-stone-500">No replies yet. Share the link and they&apos;ll appear here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-stone-500">
                <tr>
                  <th className="py-2">Name</th>
                  <th>People</th>
                  <th>Attending</th>
                  <th>Side</th>
                  <th>Message</th>
                </tr>
              </thead>
              <tbody>
                {[...rsvps]
                  .sort((a, b) => b.createdAt - a.createdAt)
                  .map((r) => (
                    <tr key={r.id} className="border-t border-stone-100 align-top [&>td]:py-2">
                      <td className="py-2">
                        {r.name}
                        {r.phone && <span className="block text-xs text-stone-500">{r.phone}</span>}
                      </td>
                      <td className="tabular-nums">{r.guests}</td>
                      <td>{r.attending.length ? details.events.filter((e) => r.attending.includes(e.id)).map((e) => e.title).join(", ") || "Yes" : <span className="text-stone-500">Can&apos;t come</span>}</td>
                      <td>{SIDE[r.side] ?? r.side}</td>
                      <td className="max-w-xs text-stone-600">{r.message}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AfterCelebration
        slug={slug}
        hostKey={key}
        names={details.names}
        occasion={(data.invite.project as { occasion?: string }).occasion ?? ""}
        rsvps={rsvps}
        origin={origin}
        albumOpen={invite.albumOpen !== false}
        onAlbumOpen={(albumOpen) => setData((d) => (d ? { ...d, invite: { ...d.invite, albumOpen } } : d))}
        firstEventAt={details.events[0]?.startsAt ?? NaN}
      />

      {data.referral && <ReferralCard r={data.referral} origin={origin} />}
    </main>
  );
}
