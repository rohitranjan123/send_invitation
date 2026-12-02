"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { OCCASION_IDS, OCCASIONS } from "@/remotion/occasions";
import { EVENT_TYPES, LANGUAGES, type EventType } from "@/remotion/i18n";
import type { Template } from "@/remotion/schema";
import { SLIDE_DEFS, SLIDE_TYPES, type Project, type SlideType } from "@/remotion/slides";
import { slideTypesOf } from "@/remotion/schema";

const SlideThumb = dynamic(() => import("./SlideThumb"), {
  ssr: false,
  loading: () => <div className="aspect-[9/16] w-full animate-pulse bg-stone-200" />,
});

type Props = {
  template: Template;
  project: Project;
  disabled?: boolean;
  onAdd: (type: SlideType, eventType: EventType) => void;
  noun?: string;
  /** A small square button (the phone slide strip). */
  compact?: boolean;
};

/** Pick a slide type from live previews in the invite's own language and fonts. */
export function AddSlideDialog({ template, project, disabled, onAdd, noun = "Slide", compact = false }: Props) {
  const n = noun.toLowerCase();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<SlideType>("event");
  const [eventType, setEventType] = useState<EventType>(OCCASIONS[project.occasion].events[0]);
  const lang = LANGUAGES[project.language];

  const previews = useMemo(
    () => Object.fromEntries(SLIDE_TYPES.map((t) => [t, { id: `preview-${t}`, type: t, eventType: t === "event" ? eventType : ("wedding" as EventType), values: {}, photos: [] }])),
    [eventType],
  );
  const eventItems = Object.fromEntries(EVENT_TYPES.map((e) => [e, lang.events[e]]));

  return (
    <>
      <Button
        variant="outline"
        aria-label={`Add ${n}`}
        className={compact ? "aspect-[9/16] h-auto w-14 flex-col gap-0.5 border-dashed px-0 text-[10px]" : "w-full justify-center border-dashed"}
        onClick={() => {
          setEventType(OCCASIONS[project.occasion].events[0]);
          setOpen(true);
        }}
        disabled={disabled}
      >
        <Plus /> {compact ? "Add" : `Add ${n}`}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Add a {n}</DialogTitle>
            <DialogDescription>Choose what the new {n} shows. It is added after the {n} you are editing.</DialogDescription>
          </DialogHeader>

          <div className="grid max-h-[60vh] grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3">
            {slideTypesOf(template).map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`group flex gap-3 rounded-xl p-2 text-left ring-1 transition ${
                  type === t ? "bg-[#9b2335]/5 ring-2 ring-[#9b2335]" : "ring-stone-200 hover:bg-stone-50 hover:ring-stone-300"
                }`}
              >
                <div className="w-16 shrink-0 overflow-hidden rounded-md ring-1 ring-black/10">
                  <SlideThumb template={template} project={project} slide={previews[t]} />
                </div>
                <div className="min-w-0 py-1">
                  <p className="text-sm font-medium">{SLIDE_DEFS[t].label}</p>
                  <p className="text-xs text-stone-500">{SLIDE_DEFS[t].description}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 border-t border-stone-200 pt-4 sm:flex-row sm:items-end">
            {type === "event" && (
              <div className="flex flex-col gap-1.5">
                <Label>Which event?</Label>
                <Select items={eventItems} value={eventType} onValueChange={(v) => v && setEventType(v as EventType)}>
                  <SelectTrigger className="w-56">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[project.occasion, ...OCCASION_IDS.filter((o) => o !== project.occasion)].map((o, gi) => (
                      <SelectGroup key={o}>
                        {gi === 1 && <SelectSeparator />}
                        <SelectLabel>{OCCASIONS[o].label}</SelectLabel>
                        {OCCASIONS[o].events.map((e) => (
                          <SelectItem key={e} value={e}>
                            {lang.events[e]}
                            {project.language !== "en" && <span className="text-xs text-stone-500">{LANGUAGES.en.events[e]}</span>}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="flex gap-2 sm:ml-auto">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  onAdd(type, type === "event" ? eventType : "wedding");
                  setOpen(false);
                }}
              >
                Add {type === "event" ? lang.events[eventType] : SLIDE_DEFS[type].label} {n}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
