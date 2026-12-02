"use client";

import { Copy, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EVENT_TYPES, LANGUAGES, type EventType, type LanguageCode } from "@/remotion/i18n";
import { OCCASION_IDS, OCCASIONS, type OccasionId } from "@/remotion/occasions";
import { fieldValue, SLIDE_DEFS, SLIDE_TYPES, type Slide, type SlideType } from "@/remotion/slides";
import { TextField } from "./TextField";
import type { useVoiceInput } from "./useVoiceInput";

type Props = {
  slide: Slide;
  index: number;
  count: number;
  language: LanguageCode;
  occasion: OccasionId;
  voice: ReturnType<typeof useVoiceInput>;
  onChange: (slide: Slide) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  /** Move this slide to a position (0-based). */
  onMove: (to: number) => void;
  noun?: string;
  /** Slide types this template can draw. */
  types?: readonly SlideType[];
};

function IconAction({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button variant="ghost" size="icon-sm" onClick={onClick} disabled={disabled} aria-label={label} />}>{children}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Edit one slide: its type, its event, and the fields that type needs. */
export function SlideForm({ slide, index, count, language, occasion, voice, onChange, onDuplicate, onDelete, onMove, noun = "Slide", types = SLIDE_TYPES }: Props) {
  const lang = LANGUAGES[language];
  const def = SLIDE_DEFS[slide.type];
  const typeItems = Object.fromEntries(types.map((t) => [t, SLIDE_DEFS[t].label]));
  const eventItems = Object.fromEntries(EVENT_TYPES.map((e) => [e, lang.events[e]]));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start gap-2">
        <div>
          <label className="flex items-center gap-1.5 text-xs font-medium text-stone-600">
            {noun}
            <select
              value={index}
              onChange={(e) => onMove(Number(e.target.value))}
              aria-label={`Position of this ${noun.toLowerCase()}`}
              title="Change position"
              className="rounded-md border border-stone-300 bg-white px-1.5 py-0.5 text-xs text-stone-900 tabular-nums hover:border-stone-400"
            >
              {Array.from({ length: count }, (_, i) => (
                <option key={i} value={i}>
                  {i + 1}
                </option>
              ))}
            </select>
            of {count}
          </label>
          <h2 className="text-lg font-semibold">{slide.type === "event" ? lang.events[slide.eventType] : def.label}</h2>
        </div>
        <div className="ml-auto flex gap-1">
          <IconAction label={`Duplicate ${noun.toLowerCase()}`} onClick={onDuplicate} disabled={count >= 12}>
            <Copy />
          </IconAction>
          <IconAction label={`Delete ${noun.toLowerCase()}`} onClick={onDelete} disabled={count <= 1}>
            <Trash2 />
          </IconAction>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label className="text-sm font-medium text-stone-900">{noun} type</Label>
          <Select
            items={typeItems}
            value={slide.type}
            onValueChange={(v) => v && v !== slide.type && onChange({ ...slide, type: v as SlideType, values: {} })}
          >
            <SelectTrigger className="h-11 w-full border-stone-300 bg-white text-[15px] shadow-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {types.map((t) => (
                <SelectItem key={t} value={t}>
                  <span className="flex flex-col">
                    <span>{SLIDE_DEFS[t].label}</span>
                    <span className="text-xs text-stone-500">{SLIDE_DEFS[t].description}</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {slide.type === "event" && (
          <div className="flex flex-col gap-1.5">
            <Label className="text-sm font-medium text-stone-900">Event</Label>
            <Select
              items={eventItems}
              value={slide.eventType}
              onValueChange={(v) => {
                if (!v || v === slide.eventType) return;
                // Keep what the user typed, except the old event's name, message and time
                const values = { ...slide.values };
                for (const k of ["title", "message", "time"]) delete values[k];
                onChange({ ...slide, eventType: v as EventType, values });
              }}
            >
              <SelectTrigger className="h-11 w-full border-stone-300 bg-white text-[15px] shadow-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {/* This invite's occasion first, then every other group */}
                {[occasion, ...OCCASION_IDS.filter((o) => o !== occasion)].map((o, gi) => (
                  <SelectGroup key={o}>
                    {gi === 1 && <SelectSeparator />}
                    <SelectLabel>{OCCASIONS[o].label}</SelectLabel>
                    {OCCASIONS[o].events.map((e) => (
                      <SelectItem key={e} value={e}>
                        {lang.events[e]}
                        {language !== "en" && <span className="text-xs text-stone-500">{LANGUAGES.en.events[e]}</span>}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <section className="flex flex-col gap-5 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
        <h3 className="text-xs font-semibold tracking-widest text-stone-600 uppercase">Details</h3>
        {def.fields.map((f) => (
          <TextField
            key={`${slide.id}-${f.key}`}
            id={`${slide.id}-${f.key}`}
            label={f.label}
            type={f.type}
            value={fieldValue(slide, f, language, occasion)}
            maxLength={f.maxLength}
            help={f.help}
            custom={slide.values[f.key] !== undefined}
            dir={lang.dir}
            speechLang={lang.speech}
            voice={voice}
            onChange={(v) => onChange({ ...slide, values: { ...slide.values, [f.key]: v } })}
            onReset={() => {
              const values = { ...slide.values };
              delete values[f.key];
              onChange({ ...slide, values });
            }}
          />
        ))}
        <p className="text-xs text-stone-600">Long text shrinks automatically to fit the {noun.toLowerCase()}.</p>
      </section>
    </div>
  );
}
