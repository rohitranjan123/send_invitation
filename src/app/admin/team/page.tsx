"use client";

import { Card, Page, SaveBar, TextField, useSettingsSection } from "@/components/admin/kit";

/** Who can open the control panel. */
export default function TeamPage() {
  const { draft, setDraft, save, state } = useSettingsSection("admins");
  return (
    <Page title="Team" intro="People who can open this control panel. They sign in as usual (WhatsApp, SMS or email); access is by their number or email. ADMIN_PHONES and ADMIN_EMAILS on the server always have access, so nobody is locked out.">
      {draft && (
        <Card className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Phone numbers"
            multiline
            value={draft.phones.join("\n")}
            onChange={(v) => setDraft({ ...draft, phones: v.split(/\s+/).map((x) => x.replace(/\D/g, "")).filter(Boolean) })}
            help="One per line, with country code: 919876543210"
          />
          <TextField label="Emails" multiline value={draft.emails.join("\n")} onChange={(v) => setDraft({ ...draft, emails: v.split(/\s+/).filter(Boolean) })} help="One per line" />
        </Card>
      )}
      <SaveBar onSave={save} state={state} />
    </Page>
  );
}
