"use client";

import { useEffect } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ensureFonts, FONT_REGISTRY, FONT_SETS, getFontSet, type FontSet } from "@/remotion/fonts";
import { LANGUAGE_CODES, LANGUAGES, type LanguageCode } from "@/remotion/i18n";
import { themeDefaults, type Template } from "@/remotion/schema";
import { withOccasion } from "@/remotion/build";
import { OCCASION_IDS, OCCASIONS, type OccasionId } from "@/remotion/occasions";
import { globalFields, type Project } from "@/remotion/slides";
import { TextField } from "./TextField";
import type { useVoiceInput } from "./useVoiceInput";

const family = (fs: FontSet, role: keyof FontSet["roles"]) => `"${FONT_REGISTRY[fs.roles[role]].mod.fontFamily}", serif`;

function Section({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-stone-200">
      <div>
        <h3 className="font-medium">{title}</h3>
        {description && <p className="text-xs text-stone-600">{description}</p>}
      </div>
      {children}
    </section>
  );
}

/** Settings for the whole invite: language, fonts, names and colours. */
export function SetupPanel({
  template,
  project,
  setProject,
  voice,
}: {
  template: Template;
  project: Project;
  setProject: (fn: (p: Project) => Project) => void;
  voice: ReturnType<typeof useVoiceInput>;
}) {
  const lang = LANGUAGES[project.language];
  const fontSet = getFontSet(project.language, project.fontSet);
  const fields = globalFields(project.occasion);
  const name1 = project.globals.name1 ?? fields[0].default(project.language, "wedding", project.occasion);
  const name2 = project.globals.name2 ?? fields[1].default(project.language, "wedding", project.occasion);
  const names = OCCASIONS[project.occasion].couple && name2 ? `${name1} & ${name2}` : name1;
  const occasionItems = Object.fromEntries(OCCASION_IDS.map((o) => [o, OCCASIONS[o].label]));

  // Load every font set of this language so the dropdown can show them.
  useEffect(() => {
    for (const fs of FONT_SETS[project.language]) ensureFonts(fs);
  }, [project.language]);

  const languageItems = Object.fromEntries(LANGUAGE_CODES.map((c) => [c, `${LANGUAGES[c].nativeName} · ${LANGUAGES[c].name}`]));
  const fontItems = Object.fromEntries(FONT_SETS[project.language].map((fs) => [fs.id, fs.name.split(" (")[0]]));

  return (
    <div className="flex flex-col gap-4">
      <Section title="Occasion" description="Sets the events you can pick and how names are shown.">
        <Select
          items={occasionItems}
          value={project.occasion}
          onValueChange={(v) => v && setProject((p) => ({ ...withOccasion(p, v as OccasionId), globals: Object.fromEntries(Object.entries(p.globals).filter(([k]) => k !== "name1" && k !== "name2")) }))}
        >
          <SelectTrigger className="h-11 w-full border-stone-300 bg-white text-[15px] shadow-xs" aria-label="Occasion">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {OCCASION_IDS.map((o) => (
              <SelectItem key={o} value={o}>
                {OCCASIONS[o].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Section>

      <Section title="Language" description="Changes the wording, date format and fonts on every slide. Anything you typed yourself stays as it is.">
        <Select
          items={languageItems}
          value={project.language}
          onValueChange={(v) => v && setProject((p) => ({ ...p, language: v as LanguageCode, fontSet: undefined }))}
        >
          <SelectTrigger className="h-11 w-full border-stone-300 bg-white text-[15px] shadow-xs" aria-label="Language">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGE_CODES.map((c) => (
              <SelectItem key={c} value={c}>
                <span className="w-24">{LANGUAGES[c].nativeName}</span>
                <span className="text-xs text-stone-500">{LANGUAGES[c].name}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Section>

      <Section title="Font family" description="One font pairing for the whole invite.">
        <Select items={fontItems} value={fontSet.id} onValueChange={(v) => v && setProject((p) => ({ ...p, fontSet: v as string }))}>
          <SelectTrigger className="h-11 w-full border-stone-300 bg-white text-[15px] shadow-xs" aria-label="Font family">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FONT_SETS[project.language].map((fs) => (
              <SelectItem key={fs.id} value={fs.id}>
                <span className="flex flex-col py-0.5">
                  <span className="text-xs text-stone-500">{fs.name.split(" (")[0]}</span>
                  <span className="text-xl leading-tight" style={{ fontFamily: family(fs, "script") }}>
                    {names}
                  </span>
                  <span className="text-sm" style={{ fontFamily: family(fs, "heading") }}>
                    {lang.phrases.saveTheDate}
                  </span>
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="rounded-lg bg-stone-50 px-4 py-3 text-center ring-1 ring-stone-200" dir={lang.dir}>
          <p className="text-3xl leading-tight" style={{ fontFamily: family(fontSet, "script") }}>
            {names}
          </p>
          <p className="mt-1 text-sm" style={{ fontFamily: family(fontSet, "body") }}>
            {lang.phrases.requestPleasure}
          </p>
        </div>
      </Section>

      <Section title={OCCASIONS[project.occasion].couple ? "Couple" : "Names"}>
        {fields.map((f) => (
          <TextField
            key={f.key}
            id={`g-${f.key}`}
            label={f.label}
            type={f.type}
            value={project.globals[f.key] ?? f.default(project.language, "wedding", project.occasion)}
            maxLength={f.maxLength}
            custom={project.globals[f.key] !== undefined}
            dir={lang.dir}
            speechLang={lang.speech}
            voice={voice}
            onChange={(v) => setProject((p) => ({ ...p, globals: { ...p.globals, [f.key]: v } }))}
            onReset={() =>
              setProject((p) => {
                const globals = { ...p.globals };
                delete globals[f.key];
                return { ...p, globals };
              })
            }
          />
        ))}
      </Section>

      <Section title="Photos" description="Photos are added on each slide now: open Slides and use “Add photo”. Keep favourites in My photos to reuse them anywhere.">
      </Section>

      {template.fields.length > 0 && (
        <Section title="Colours">
          <div className="grid grid-cols-2 gap-3">
            {template.fields.map((f) => {
              const value = project.globals[f.key] ?? themeDefaults(template)[f.key];
              return (
                <Label key={f.key} className="font-normal">
                  <input
                    type="color"
                    value={value}
                    onChange={(e) => setProject((p) => ({ ...p, globals: { ...p.globals, [f.key]: e.target.value } }))}
                    className="h-8 w-10 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
                  />
                  {f.label}
                </Label>
              );
            })}
          </div>
        </Section>
      )}
    </div>
  );
}
