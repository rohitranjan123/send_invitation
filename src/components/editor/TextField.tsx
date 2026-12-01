"use client";

import { useEffect, useRef } from "react";
import { Mic, MicOff, RotateCcw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { useVoiceInput } from "./useVoiceInput";

type Props = {
  id: string;
  label: string;
  type: "text" | "textarea" | "date" | "time";
  value: string;
  maxLength?: number;
  help?: string;
  /** True when the user changed it from the default. */
  custom: boolean;
  dir: "ltr" | "rtl";
  speechLang: string;
  voice: ReturnType<typeof useVoiceInput>;
  onChange: (v: string) => void;
  onReset: () => void;
};

/** Fields sit on white cards: white fill, a clear border and dark text for easy reading. */
const FIELD = "border-stone-300 bg-white text-[15px] text-stone-900 shadow-xs placeholder:text-stone-400 hover:border-stone-400";

/** A text input with a character counter, voice typing and reset-to-default. */
export function TextField({ id, label, type, value, maxLength, help, custom, dir, speechLang, voice, onChange, onReset }: Props) {
  const listening = voice.listeningId === id;
  const canSpeak = voice.supported && (type === "text" || type === "textarea");
  const over = maxLength ? value.length > maxLength : false;

  // Spoken phrases arrive over time; append to the latest text, not the text at the start.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  const appendSpoken = (spoken: string) => {
    const cur = latest.current;
    const next = cur ? `${cur}${type === "textarea" ? "\n" : " "}${spoken}` : spoken;
    latest.current = next;
    onChange(maxLength ? next.slice(0, maxLength) : next);
  };

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="text-sm font-medium text-stone-900">
        {label}
        {custom && (
          <button type="button" onClick={onReset} className="text-[11px] font-normal text-stone-500 hover:text-stone-900" title="Back to the suggested text">
            <RotateCcw className="inline size-3" /> reset
          </button>
        )}
        {maxLength && (type === "text" || type === "textarea") && (
          <span className={`ml-auto text-xs font-normal tabular-nums ${over ? "text-destructive" : "text-stone-500"}`}>
            {value.length}/{maxLength}
          </span>
        )}
      </Label>
      <div className="relative">
        {type === "textarea" ? (
          <Textarea id={id} dir={dir} value={value} rows={3} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} className={`${FIELD} ${canSpeak ? "pr-11" : ""}`} />
        ) : (
          <Input
            id={id}
            dir={type === "text" ? dir : "ltr"}
            type={type}
            value={value}
            maxLength={maxLength}
            onChange={(e) => onChange(e.target.value)}
            className={`${FIELD} h-11 ${canSpeak ? "pr-11" : ""}`}
          />
        )}
        {canSpeak && (
          <button
            type="button"
            onClick={() => voice.start(id, speechLang, appendSpoken)}
            aria-label={listening ? "Stop voice typing" : `Type ${label} by voice`}
            title={listening ? "Stop" : "Speak to type"}
            className={`absolute top-1.5 right-1.5 flex size-8 items-center justify-center rounded-md transition-colors ${
              listening ? "animate-pulse bg-red-600 text-white" : "text-stone-500 hover:bg-stone-100 hover:text-stone-900"
            }`}
          >
            {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
          </button>
        )}
      </div>
      {listening && <p className="text-xs text-red-700">Listening… speak now, then press the mic again to stop.</p>}
      {help && !listening && <p className="text-xs text-stone-600">{help}</p>}
    </div>
  );
}
