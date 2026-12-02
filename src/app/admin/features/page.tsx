"use client";

import { Card, Page, SaveBar, Toggle, useSettingsSection } from "@/components/admin/kit";
import { FEATURE_LABELS, type FeatureKey } from "@/lib/settings/live";

/** Switch parts of the site on and off. */
export default function FeaturesPage() {
  const { draft, setDraft, save, reset, state } = useSettingsSection("features");
  return (
    <Page title="Features" intro="Turn parts of the site on or off. Changes go live straight away for everyone.">
      {draft && (
        <Card>
          {(Object.keys(FEATURE_LABELS) as FeatureKey[]).map((k) => (
            <Toggle key={k} label={FEATURE_LABELS[k]} checked={draft[k]} onChange={(v) => setDraft({ ...draft, [k]: v })} />
          ))}
        </Card>
      )}
      <SaveBar onSave={save} onReset={reset} state={state} />
    </Page>
  );
}
