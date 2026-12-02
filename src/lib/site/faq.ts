import { ADDONS, DONE_FOR_YOU, LIMITS, PLANS, REFERRAL, WELCOME, MAX_SALE } from "@/lib/commerce/config";
import { CONTACT } from "./contact";

/**
 * Questions and answers for the FAQ page, the home page and search results
 * (FAQ structured data). Every answer must match how the product actually
 * works; numbers come from the commerce config so they stay in step.
 */
export type Faq = { q: string; a: string; top?: boolean };
export type FaqGroup = { id: string; title: string; items: Faq[] };

const pct = (n: number) => `${Math.round(n * 100)}%`;

/**
 * Answers can use {tokens} that are filled in from the current settings when
 * shown, so changing a price in the control panel updates the answers too:
 * {mapQrPrice} {maxSale} {welcomePct} {welcomeHours} {friendDiscount} {referrerCredit}
 * {freeEdits} {dfyPrice} {dfyDays} {dfyRevisions} {whatsappHours} {phone} {email} {callHours}
 */
export const FAQ: FaqGroup[] = [
  {
    id: "start",
    title: "Getting started",
    items: [
      {
        q: "How does Invite Studio work?",
        a: "Choose what to make (video, PDF card or website invite), pick the occasion and type the names. You immediately see your invite on real designs. Edit anything you like, preview it free with a watermark, and pay only when you download or publish.",
        top: true,
      },
      { q: "Do I need an account to try it?", a: "No. You can browse, edit and preview without signing up. We ask you to create an account (a quick WhatsApp, SMS or email code) only at checkout, so you can re-download your purchase on any device." },
      {
        q: "How long does it take?",
        a: "Most people have their invite ready in 5 to 15 minutes. After payment, a video takes about one to two minutes to create; PDFs and website invites are instant.",
        top: true,
      },
      { q: "Which occasions do you cover?", a: "Weddings and every function around them (haldi, mehendi, sangeet, reception and more), engagement and roka, birthdays, baby shower, naming ceremony, griha pravesh, shop opening, puja and religious events, anniversaries, retirement, festivals and get-togethers: 34 occasions in all." },
      { q: "Which languages can my invite be in?", a: "12: English, Hindi, Marathi, Gujarati, Punjabi, Bengali, Tamil, Telugu, Kannada, Malayalam, Odia and Urdu. Fonts and wording change with the language, and you can type your own text in any of them." },
    ],
  },
  {
    id: "formats",
    title: "Video, PDF and website invites",
    items: [
      {
        q: "What's the difference between a video, a PDF card and a website invite?",
        a: "A video invite is an animated film with music, ideal for WhatsApp and Instagram. A PDF card is a set of elegant pages (a monogram cover, the invitation with parents' names, and the functions) for sharing or printing; PDF cards are designed separately from videos. A website invite is a link guests open on their phone: doors open to reveal your invite, the page moves as they scroll, and it has every function with maps and calendar buttons, guest replies (who is coming) and a shared photo album.",
        top: true,
      },
      { q: "What files do I get with a video?", a: "An HD video (1080 × 1920, MP4) for the best quality and a smaller WhatsApp-size copy (720p) that sends quickly. Both without the watermark." },
      { q: "Can I print the PDF?", a: "Yes. Choose the print-ready PDF: the text stays sharp at any size and the fonts are embedded. There's also an image PDF that looks identical on every phone." },
      { q: "How long does a website invite stay online?", a: "Until 12 months after your last function, so guests can keep using the photo album afterwards. You can download anything you want to keep." },
      { q: "Can I send each guest a personal invite?", a: "Yes. From your website invite's dashboard you can create a link for each guest or family; the page and video greet them by name, and their reply is matched to them." },
      { q: "Can I add more functions, like haldi, mehendi and sangeet?", a: "Yes. Add a slide for each function with its own date, time, venue and note. The Event pack is the best value when you have several functions: the video and website invite of a design together, with the map QR." },
      {
        q: "What is the Map location and QR code add-on?",
        a: `For {mapQrPrice} (included in the Event pack), every function in your video and PDF shows a QR code that opens Google Maps directions to the venue, the website invite shows it too, and you get print-ready QR images for cards, standees or the venue gate. Paste your venue's Google Maps link in the event slide, or we search for the venue and address you typed.`,
      },
    ],
  },
  {
    id: "editing",
    title: "Designs, photos and music",
    items: [
      { q: "What can I change in a design?", a: "Almost everything: names, dates, venues, every line of text, the number and order of slides, fonts, colours, photos and stickers, and the music. The preview updates as you type." },
      { q: "Can I add our photos?", a: "Yes. Upload photos to any slide, frame them (circle, arch, heart and more), add borders and stickers, layer several photos, and remove the background automatically. Photos you keep are saved in My photos for every invite." },
      { q: "Which music can I use?", a: "Choose from our licensed music library, trim it to the part you like and set the fades. You can also upload your own track if you have the right to use it. We don't offer film songs, because they need separate licences." },
      { q: "Can my family see it before I pay?", a: "Yes. Share a review link from the editor; family can watch the preview and leave comments, and you can download a free watermarked preview to share." },
    ],
  },
  {
    id: "pricing",
    title: "Prices, offers and payment",
    items: [
      {
        q: "How much does it cost?",
        a: "Each design has its own price, shown on the design and at checkout, with separate prices for video, PDF card, website invite and the Event pack. Prices include GST. Editing and watermarked previews are free.",
        top: true,
      },
      { q: "How do sales work?", a: `We run real, time-limited sales: seasonal sales, weekend sales and a Design of the week. During a sale the regular price is shown struck through and you pay the lower price, up to {maxSale} off. Every sale shows when it ends, and the regular price applies again afterwards.` },
      { q: "Is there an offer on my first invite?", a: `Yes. New visitors get {welcomePct} off their first purchase for {welcomeHours} hours from their first visit; the banner at the top shows the time left. It's applied automatically at checkout.` },
      { q: "How do coupon and referral codes work?", a: `Enter a coupon or a friend's referral code at checkout. One code applies per order, and if you qualify for more than one offer, we automatically apply the biggest. A friend's referral code takes {friendDiscount} off, and when someone buys with your code you earn {referrerCredit} credit for your next purchase. Your code is in My account.` },
      { q: "How can I pay?", a: "UPI, debit and credit cards, netbanking and wallets, through our payment partner Razorpay. We never see or store your card or bank details." },
      { q: "Will I get a receipt?", a: "Yes. A receipt is sent to your WhatsApp or email straight after payment, and every purchase is listed in My account." },
    ],
  },
  {
    id: "changes",
    title: "Changes and refunds",
    items: [
      {
        q: "Can I make changes after I pay?",
        a: `Yes. Every purchase includes {freeEdits} rounds of changes: change names, dates, text, photos or slides and download a new version, up to {freeEdits} times. Downloading a version you already made is always free, and changing only the music or file type doesn't count. We ask you to confirm before a change is used.`,
        top: true,
      },
      { q: "Can I update the venue or time on my website invite?", a: "Yes, any time. Guests see the change straight away, and you can post an announcement at the top of the page (for example, a change of time)." },
      {
        q: "Can I get a refund?",
        a: "Invitations are digital products that are unlocked instantly, so purchases are final and we don't refund for a change of mind, mistakes visible in the free preview, or an event being postponed. If a technical fault on our side stops your purchase working, we fix it, usually within 2 working days; if we can't fix it within 7 working days, we refund you. See our Refund policy for details.",
        top: true,
      },
    ],
  },
  {
    id: "sharing",
    title: "Sharing and guest replies",
    items: [
      { q: "How do I share my invite on WhatsApp?", a: "Send the WhatsApp-size video or the PDF directly, or share your website invite's link; it opens instantly on any phone, with no app to install." },
      { q: "How do guest replies (RSVP) work?", a: "Guests answer on your website invite: who is coming, to which functions, how many people and a message. You see every reply on your dashboard, can download them as a spreadsheet, and get a WhatsApp alert for each new reply." },
      { q: "Can guests share photos?", a: "Yes. The website invite has a shared photo album where guests add photos during and after the celebration. You can hide or delete any photo." },
    ],
  },
  {
    id: "custom",
    title: "Made for you",
    items: [
      { q: "Can your team make the invite for me?", a: `Yes. Send us the details and photos and a designer makes it in your language for {dfyPrice} including GST. The first draft arrives in {dfyDays} days, with {dfyRevisions} rounds of changes. You pay after we confirm the details.` },
    ],
  },
  {
    id: "account",
    title: "Account, privacy and help",
    items: [
      { q: "Is my data safe?", a: "We collect only what's needed to make and deliver your invite, never sell personal data, and keep guest replies private to you. Payments are handled by Razorpay. Read our Privacy policy for the full details." },
      { q: "Why do you need my number or email?", a: "To sign you in with a one-time code and to send messages about your own invite, such as your receipt and new guest replies. We don't send marketing without your permission." },
      {
        q: "How do I contact you?",
        a: `WhatsApp us {whatsappHours} on {phone}, email {email}, or use the form on our Contact page. Calls are answered {callHours}.`,
        top: true,
      },
    ],
  },
];

/** Fill in the {tokens} from the current settings. */
export function faqText(text: string) {
  const inrs = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  const values: Record<string, string> = {
    mapQrPrice: inrs(ADDONS.mapQr.price),
    maxSale: pct(MAX_SALE),
    welcomePct: pct(WELCOME.pct),
    welcomeHours: String(WELCOME.hours),
    friendDiscount: inrs(REFERRAL.friendDiscount),
    referrerCredit: inrs(REFERRAL.referrerCredit),
    freeEdits: String(LIMITS.freeEdits),
    dfyPrice: inrs(DONE_FOR_YOU.price),
    dfyDays: String(DONE_FOR_YOU.firstDraftDays),
    dfyRevisions: String(DONE_FOR_YOU.revisions),
    whatsappHours: CONTACT.whatsappHours,
    phone: CONTACT.phone,
    email: CONTACT.email,
    callHours: CONTACT.callHours,
  };
  return text.replace(/\{(\w+)\}/g, (m, k) => values[k] ?? m);
}

/** The FAQ as shown: tokens filled in. */
export const faqGroups = (): FaqGroup[] => FAQ.map((g) => ({ ...g, items: g.items.map((f) => ({ ...f, q: faqText(f.q), a: faqText(f.a) })) }));

export const topFaqs = () => faqGroups().flatMap((g) => g.items).filter((f) => f.top);

/** FAQPage structured data for search engines. */
export function faqJsonLd(items: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export const PLAN_NAMES = Object.values(PLANS).map((p) => p.name);
