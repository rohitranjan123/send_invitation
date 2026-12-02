"use client";

import { Card, Page, SaveBar, TextField, useSettingsSection } from "@/components/admin/kit";

const FIELDS = [
  ["company", "Legal business name"],
  ["address", "Registered address"],
  ["email", "Support email"],
  ["phone", "Support phone"],
  ["grievanceOfficer", "Grievance Officer (name, designation)"],
  ["grievanceEmail", "Grievance email"],
  ["city", "City for courts and arbitration"],
  ["website", "Website address"],
  ["updated", "Policies last updated (shown on the pages)"],
] as const;

/** Business details shown on the Terms, Privacy and Refund pages. */
export default function LegalPage() {
  const { draft, setDraft, save, reset, state } = useSettingsSection("legal");
  return (
    <Page title="Legal details" intro="Filled into the Terms, Privacy and Refund pages. Have a lawyer review the pages before launch.">
      {draft && (
        <Card className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map(([k, label]) => (
            <TextField key={k} label={label} value={draft[k]} onChange={(v) => setDraft({ ...draft, [k]: v })} />
          ))}
        </Card>
      )}
      <SaveBar onSave={save} onReset={reset} state={state} />
    </Page>
  );
}
