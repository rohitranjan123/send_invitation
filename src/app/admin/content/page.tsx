"use client";

import { Card, Page, SaveBar, TextField, Toggle, useSettingsSection } from "@/components/admin/kit";

/** Brand, home page words, offer-bar note, contact details, social pages and SEO. */
export default function ContentPage() {
  const brand = useSettingsSection("brand");
  const content = useSettingsSection("content");
  const contact = useSettingsSection("contact");
  const seo = useSettingsSection("seo");
  const saveAll = async () => {
    await brand.save();
    await content.save();
    await contact.save();
    await seo.save();
  };
  const state = [brand, content, contact, seo].map((x) => x.state).find((s) => s.error || s.busy) ?? contact.state;

  return (
    <Page title="Content and SEO" intro="The words and links customers see, and how the site appears in Google, AI answers and social shares.">
      {brand.draft && content.draft && (
        <Card title="Brand and home page">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Brand name" value={brand.draft.name} onChange={(v) => brand.setDraft({ ...brand.draft!, name: v })} />
            <TextField label="Support hours" value={brand.draft.supportHours} onChange={(v) => brand.setDraft({ ...brand.draft!, supportHours: v })} />
          </div>
          <TextField label="Home page headline" value={content.draft.heroTitle} onChange={(v) => content.setDraft({ ...content.draft!, heroTitle: v })} />
          <TextField label="Home page intro" multiline value={content.draft.heroSubtitle} onChange={(v) => content.setDraft({ ...content.draft!, heroSubtitle: v })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Announcement (offer bar)"
              value={content.draft.announcement}
              onChange={(v) => content.setDraft({ ...content.draft!, announcement: v })}
              help="Shown in the bar above the header when no first-visit offer or sale is running. Leave empty for none."
            />
            <TextField label="Announcement link" value={content.draft.announcementLink} onChange={(v) => content.setDraft({ ...content.draft!, announcementLink: v })} placeholder="/templates?format=pdf" />
          </div>
        </Card>
      )}
      {contact.draft && (
        <Card title="Contact and social pages">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Email" value={contact.draft.email} onChange={(v) => contact.setDraft({ ...contact.draft!, email: v })} />
            <TextField
              label="Phone (as shown)"
              value={contact.draft.phone}
              onChange={(v) => contact.setDraft({ ...contact.draft!, phone: v, phoneHref: `tel:+${v.replace(/\D/g, "")}` })}
            />
            <TextField label="WhatsApp number" value={contact.draft.whatsapp} onChange={(v) => contact.setDraft({ ...contact.draft!, whatsapp: v.replace(/\D/g, "") })} help="With country code, no +: 919569114916" />
            <TextField label="WhatsApp hours" value={contact.draft.whatsappHours} onChange={(v) => contact.setDraft({ ...contact.draft!, whatsappHours: v })} />
            <TextField label="Call hours" value={contact.draft.callHours} onChange={(v) => contact.setDraft({ ...contact.draft!, callHours: v })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {contact.draft.social.map((s, i) => (
              <TextField
                key={s.name}
                label={s.name}
                value={s.url}
                placeholder="https://…"
                onChange={(v) => contact.setDraft({ ...contact.draft!, social: contact.draft!.social.map((x, j) => (j === i ? { ...x, url: v } : x)) })}
                help={i === 0 ? "Full page address. Empty ones aren't shown." : undefined}
              />
            ))}
          </div>
        </Card>
      )}
      {seo.draft && (
        <Card title="Search engines, AI answers and social shares">
          <TextField label="Site address" value={seo.draft.siteUrl} onChange={(v) => seo.setDraft({ ...seo.draft!, siteUrl: v.replace(/\/$/, "") })} help="Used in links, the sitemap and share previews, e.g. https://invitestudio.in" />
          <TextField label="Default title" value={seo.draft.title} onChange={(v) => seo.setDraft({ ...seo.draft!, title: v })} />
          <TextField label="Default description" multiline value={seo.draft.description} onChange={(v) => seo.setDraft({ ...seo.draft!, description: v })} />
          <TextField label="Keywords" value={seo.draft.keywords.join(", ")} onChange={(v) => seo.setDraft({ ...seo.draft!, keywords: v.split(",").map((x) => x.trim()).filter(Boolean) })} />
          <TextField label="Google Search Console verification code" value={seo.draft.googleVerification} onChange={(v) => seo.setDraft({ ...seo.draft!, googleVerification: v })} />
          <Toggle
            label="Let AI assistants read the site"
            help="Allows ChatGPT, Claude, Perplexity and Google's AI to read public pages, so they can recommend and quote us. Private pages stay blocked."
            checked={seo.draft.allowAiCrawlers}
            onChange={(v) => seo.setDraft({ ...seo.draft!, allowAiCrawlers: v })}
          />
        </Card>
      )}
      <SaveBar onSave={saveAll} state={state} />
    </Page>
  );
}
