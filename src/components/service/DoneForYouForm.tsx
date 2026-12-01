"use client";

import { useRef, useState } from "react";
import { Check, ImagePlus, Loader2, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { track } from "@/lib/growth/client";
import { LANGUAGE_CODES, LANGUAGES, type LanguageCode } from "@/remotion/i18n";
import { OCCASION_IDS, OCCASIONS, type OccasionId } from "@/remotion/occasions";

const FORMATS = { video: "Video invite", pdf: "PDF card", both: "Both video and PDF" } as const;

/** The made-for-you request form. */
export function DoneForYouForm({ templates, firstDraftDays }: { templates: { id: string; name: string }[]; firstDraftDays: number }) {
  const [occasion, setOccasion] = useState<OccasionId>("wedding");
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [format, setFormat] = useState<keyof typeof FORMATS>("video");
  const [templateId, setTemplateId] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const occasionItems = Object.fromEntries(OCCASION_IDS.map((o) => [o, OCCASIONS[o].label]));
  const languageItems = Object.fromEntries(LANGUAGE_CODES.map((c) => [c, `${LANGUAGES[c].nativeName} · ${LANGUAGES[c].name}`]));
  const templateItems = { "": "Let your designer choose", ...Object.fromEntries(templates.map((t) => [t.id, t.name])) };
  const o = OCCASIONS[occasion];

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    setUploading(true);
    for (const file of Array.from(files).slice(0, 5 - photos.length)) {
      const form = new FormData();
      form.set("file", file);
      const res = await fetch("/api/photos", { method: "POST", body: form });
      const body = await res.json().catch(() => ({}));
      if (res.ok) setPhotos((p) => [...p, body.url].slice(0, 5));
      else setError(body.error ?? "A photo couldn't be added");
    }
    setUploading(false);
    if (fileInput.current) fileInput.current.value = "";
  }

  if (state === "done") {
    return (
      <div role="status" className="flex flex-col items-center gap-3 rounded-3xl bg-white p-8 text-center ring-1 ring-stone-900/5">
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
          <Check className="size-6" aria-hidden />
        </span>
        <h2 className="font-display text-3xl">Request received</h2>
        <p className="max-w-sm text-stone-600">We&apos;ll message you to confirm the details and payment. Your first draft comes within {firstDraftDays} days of that.</p>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-5 rounded-3xl bg-white p-6 ring-1 ring-stone-900/5 sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setState("sending");
        setError(null);
        const res = await fetch("/api/done-for-you", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: f.get("name"),
            phone: f.get("phone"),
            email: f.get("email"),
            occasion,
            eventDate: f.get("eventDate"),
            language,
            format,
            names: f.get("names"),
            details: f.get("details"),
            templateId,
            photos,
            consent: f.get("consent") === "on",
            website: f.get("website") || undefined,
          }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(body.error ?? "Couldn't send your request");
          setState("idle");
          return;
        }
        track("service_request", { occasion });
        setState("done");
      }}
    >
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-sm font-semibold tracking-wide text-[#9b2335] uppercase">The occasion</legend>
        <div className="flex flex-col gap-1.5">
          <Label>Occasion</Label>
          <Select items={occasionItems} value={occasion} onValueChange={(v) => v && setOccasion(v as OccasionId)}>
            <SelectTrigger className="w-full" aria-label="Occasion">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {OCCASION_IDS.map((id) => (
                <SelectItem key={id} value={id}>
                  {OCCASIONS[id].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="eventDate">Date (if fixed)</Label>
          <Input id="eventDate" name="eventDate" type="date" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Language</Label>
          <Select items={languageItems} value={language} onValueChange={(v) => v && setLanguage(v as LanguageCode)}>
            <SelectTrigger className="w-full" aria-label="Language">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGE_CODES.map((c) => (
                <SelectItem key={c} value={c}>
                  {LANGUAGES[c].nativeName} · {LANGUAGES[c].name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>What you need</Label>
          <Select items={FORMATS} value={format} onValueChange={(v) => v && setFormat(v as keyof typeof FORMATS)}>
            <SelectTrigger className="w-full" aria-label="What you need">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(FORMATS).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor="names">{o.couple ? "Names on the invite" : `${o.name1Label} on the invite`}</Label>
          <Input id="names" name="names" maxLength={120} placeholder={o.couple ? "e.g. Ananya & Arjun" : ""} />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label>Design you liked (optional)</Label>
          <Select items={templateItems} value={templateId} onValueChange={(v) => setTemplateId((v as string) ?? "")}>
            <SelectTrigger className="w-full" aria-label="Design you liked">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(templateItems).map(([k, v]) => (
                <SelectItem key={k || "none"} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor="details">Functions, venues, timings and wishes</Label>
          <Textarea
            id="details"
            name="details"
            rows={5}
            maxLength={2000}
            placeholder={"Haldi, 12 Feb, 10 am, at home\nWedding, 14 Feb, 7:30 pm, The Lake Palace Gardens, Udaipur\nWe'd like a royal look in maroon and gold."}
          />
          <p className="text-xs text-stone-500">Paste it however you have it; we&apos;ll sort it out.</p>
        </div>
        <div className="flex flex-col gap-2 sm:col-span-2">
          <Label>Photos (optional, up to 5)</Label>
          <div className="flex flex-wrap gap-2">
            {photos.map((url) => (
              <span key={url} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- uploaded photo preview */}
                <img src={url} alt="" className="size-20 rounded-xl object-cover ring-1 ring-stone-900/10" />
                <button type="button" onClick={() => setPhotos((p) => p.filter((x) => x !== url))} className="absolute -top-2 -right-2 inline-flex size-6 items-center justify-center rounded-full bg-stone-900 text-white" aria-label="Remove photo">
                  <X className="size-3.5" aria-hidden />
                </button>
              </span>
            ))}
            {photos.length < 5 && (
              <>
                <input ref={fileInput} id="dfy-photos" type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addPhotos(e.target.files)} />
                <label htmlFor="dfy-photos" className="inline-flex size-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-xs text-stone-600 ring-1 ring-stone-900/15 ring-dashed hover:bg-stone-50 focus-within:ring-2">
                  {uploading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <ImagePlus className="size-5" aria-hidden />}
                  Add
                </label>
              </>
            )}
          </div>
        </div>
      </fieldset>

      <hr className="border-stone-100" />
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-3 text-sm font-semibold tracking-wide text-[#9b2335] uppercase">How we reach you</legend>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="name">Your name</Label>
          <Input id="name" name="name" required maxLength={60} autoComplete="name" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone">WhatsApp number</Label>
          <Input id="phone" name="phone" inputMode="tel" autoComplete="tel" maxLength={20} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email (optional)</Label>
          <Input id="email" name="email" type="email" autoComplete="email" maxLength={120} />
        </div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        <label className="flex items-start gap-2 text-sm text-stone-600 sm:col-span-3">
          <input type="checkbox" name="consent" required className="mt-1 accent-[#7a1230]" />
          Contact me on WhatsApp or email about this request.
        </label>
      </fieldset>

      <Button type="submit" size="lg" disabled={state === "sending" || uploading} className="h-12 bg-gradient-to-br from-[#9b2335] to-[#6b1020] text-base text-amber-50 hover:brightness-110">
        {state === "sending" ? <Loader2 className="animate-spin" /> : <Send />} Send my request
      </Button>
      <p className="-mt-2 text-center text-xs text-stone-500">No payment now. We confirm the details with you first.</p>
      {error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
