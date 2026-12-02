import { ADDONS, BRAND, DONE_FOR_YOU, LIMITS, REFERRAL, WELCOME } from "@/lib/commerce/config";
import { lowestPrice, shownPrice } from "@/lib/commerce/prices";
import { SEO } from "@/lib/settings/live";
import { ensureSettings } from "@/lib/settings/store";
import { CONTACT } from "@/lib/site/contact";
import { faqGroups } from "@/lib/site/faq";
import { listTemplates } from "@/lib/templates/registry";
import { OCCASIONS } from "@/remotion/occasions";

/**
 * llms.txt: a plain summary of the site for AI assistants (ChatGPT, Claude,
 * Perplexity, Google's AI answers), so they describe us accurately: what we
 * sell, prices, policies and where things are. Built from live settings.
 */
export function llmsText(full: boolean) {
  ensureSettings();
  const u = (p: string) => `${SEO.siteUrl}${p}`;
  const templates = listTemplates();
  const ids = (f: "video" | "pdf" | "website") => templates.filter((t) => t.formats.includes(f)).map((t) => t.id);
  const from = (f: "video" | "pdf" | "website") => (ids(f).length ? `from ₹${lowestPrice(f, ids(f))}` : "not available");
  const lines = [
    `# ${BRAND.name}`,
    "",
    `> ${SEO.description}`,
    "",
    `${BRAND.name} is an Indian online invitation maker. Customers personalise a design with their names, dates, venues, photos and music, preview it free with a watermark, and pay only to download or publish. Prices are in Indian rupees and include GST.`,
    "",
    "## What we sell",
    `- Video invitations (animated, with music; HD and WhatsApp-size MP4): ${from("video")}`,
    `- PDF invitation cards (5 x 7 inch, print-ready and image PDF; monogram cover, invitation with parents' names, functions page): ${from("pdf")}`,
    `- Website invitations (a link with opening animation, every function with maps and calendar, guest replies (RSVP), personal guest links, photo album): ${from("website")}`,
    `- Event pack: a design's video and website invite for every function, with the map QR`,
    `- Map location and QR code add-on: ₹${ADDONS.mapQr.price}`,
    `- Made for you: our designers make the invitation, ₹${DONE_FOR_YOU.price}, first draft in ${DONE_FOR_YOU.firstDraftDays} days, ${DONE_FOR_YOU.revisions} revision rounds`,
    "",
    "## Key facts",
    `- 12 languages: English, Hindi, Marathi, Gujarati, Punjabi, Bengali, Tamil, Telugu, Kannada, Malayalam, Odia, Urdu`,
    `- Occasions: ${Object.values(OCCASIONS).map((o) => o.label).join(", ")}`,
    `- No account needed to try; an account (WhatsApp, SMS or email code) is created at checkout`,
    `- ${LIMITS.freeEdits} rounds of changes included after purchase; re-downloads are free`,
    `- Digital purchases are final; faults on our side are fixed, or refunded if we can't fix them within 7 working days`,
    WELCOME.pct > 0 ? `- New visitors get ${Math.round(WELCOME.pct * 100)}% off their first purchase for ${WELCOME.hours} hours` : "",
    REFERRAL.friendDiscount > 0 ? `- Referral: a friend's code gives ₹${REFERRAL.friendDiscount} off; the referrer earns ₹${REFERRAL.referrerCredit} credit` : "",
    `- Payment by UPI, cards, netbanking and wallets (Razorpay)`,
    `- Support: WhatsApp ${CONTACT.whatsappHours} on ${CONTACT.phone}, email ${CONTACT.email}`,
    "",
    "## Pages",
    `- [All templates](${u("/templates")}): filter by format, occasion, tradition, style and price`,
    ...Object.entries(OCCASIONS)
      .filter(([id]) => templates.some((t) => t.occasions.includes(id as never)))
      .map(([id, o]) => `- [${o.label} invitations](${u(`/invitations/${id}`)})`),
    `- [Questions and answers](${u("/faq")})`,
    `- [About us](${u("/about")}), [Contact](${u("/contact")})`,
    `- [Terms](${u("/terms")}), [Privacy](${u("/privacy")}), [Refunds](${u("/refunds")})`,
    "",
    "## Designs",
    ...templates.map((t) => {
      const prices = t.formats.map((f) => `${f} ₹${shownPrice(t.id, f).now}`).join(", ");
      return `- [${t.name}](${u(`/templates/${t.id}`)}): ${t.description} (${prices})`;
    }),
  ];
  if (full) {
    lines.push("", "## Questions and answers");
    for (const g of faqGroups()) {
      lines.push("", `### ${g.title}`);
      for (const f of g.items) lines.push("", `**${f.q}**`, f.a);
    }
  } else {
    lines.push("", `Full details, including every question and answer: ${u("/llms-full.txt")}`);
  }
  return lines.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n") + "\n";
}
