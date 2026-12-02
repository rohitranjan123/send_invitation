import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: `Privacy policy · ${LEGAL.brand}`, description: `How ${LEGAL.brand} collects and uses personal data.` };

const B = LEGAL.brand;

const sections: LegalSection[] = [
  {
    title: "Who is responsible",
    body: [
      "This policy forms part of our Terms of service. By using the Service you consent to the processing described here.",
      `${LEGAL.company} operates ${B} and is the "data fiduciary" for personal data collected through the Service, under India's Digital Personal Data Protection Act, 2023 and the rules made under it. For guest data on live invite pages, we process data on behalf of the host who created the invite.`,
    ],
  },
  {
    title: "What we collect",
    body: [
      [
        "Account details: name, mobile number, email address and, if you set one, a password (stored only as a one-way hash).",
        "Invite content: names, dates, venues, messages, photos and music you add, and the designs you make.",
        "Guest data on live invite pages: names, optional phone numbers, number of guests, messages and the functions they will attend, as entered by guests.",
        "Purchases: order details and payment status. Card, UPI and bank details are handled by our payment partner, not stored by us.",
        "Messages you ask us to send, such as sign-in codes, receipts and reminders, and your choice to receive them.",
        "Technical data: a random browser identifier, pages visited, actions taken (such as \"opened the editor\"), device and browser type, and IP address, used for security, fraud prevention and improving the Service.",
      ],
      "We do not knowingly collect data from children except as content added by a parent or guardian (for example a child's name on a birthday invite).",
    ],
  },
  {
    title: "Why we use it",
    body: [
      [
        "To provide the Service: build, preview, render and deliver your invitations, run website invites and guest replies, and keep your account.",
        "To process payments, prevent fraud and keep the Service secure.",
        "To send messages you asked for (sign-in codes, receipts, draft links, reminders about your event) and service updates.",
        "To improve the Service, using aggregated or de-identified data wherever possible. De-identified and aggregated data is no longer personal data, and we may keep and use it without limit.",
        "With your consent, which you can withdraw at any time, to tell you about offers and new designs.",
        "To meet legal obligations, such as tax records, and to establish, exercise or defend legal claims.",
      ],
      "We rely on your consent, or on legitimate uses permitted by law, such as completing a purchase you asked for. You can withdraw consent at any time (see your rights below); this does not affect processing already done.",
    ],
  },
  {
    title: "Who we share it with",
    body: [
      "We do not sell your personal data. We share it only with service providers who process it for us under contract, and only as much as they need:",
      [
        "Payments: Razorpay.",
        "Messages: Meta (WhatsApp Business), MSG91 (SMS) and our email provider.",
        "Hosting, storage and security: our cloud hosting provider and Cloudflare.",
        "Error monitoring and analytics tools that help us fix problems.",
      ],
      "We may also disclose data if required by law, a court or a government authority, or to protect our rights, users or the public, and to a successor if our business is sold or merged.",
      "Some providers may store data outside India. Where they do, we rely on the safeguards the law requires.",
    ],
  },
  {
    title: "How long we keep it",
    body: [
      "Account data: while your account is active, and deleted within 90 days after you close it.",
      "Drafts and unpaid previews: up to 12 months after your last edit.",
      "Website invites, guest replies and guest photos: up to 12 months after the last event date.",
      "Order and tax records: as long as tax and accounting laws require (generally 8 years).",
      "Security logs: up to 1 year. Backups are overwritten on a rolling basis.",
    ],
  },
  {
    title: "Your rights",
    body: [
      "You can ask to access a summary of your personal data, correct or update it, delete it, withdraw consent, and nominate someone to exercise your rights if you die or become incapacitated. Write to our Grievance Officer at the address below.",
      "We may need to verify your identity before acting, and we may keep some data where the law requires or allows us to (for example records of a purchase).",
      "Guests who replied to an invite should contact the host first; we will help the host respond. If you are not satisfied with our response, you may approach the Data Protection Board of India after first using our grievance process.",
      "The law also gives you duties: to give accurate information, not to impersonate anyone, not to suppress material information, and not to file false or frivolous complaints with us or the Board.",
    ],
  },
  {
    title: "Security",
    body: [
      "We use reasonable security measures, including encryption in transit, access controls, hashed passwords, and monitoring. No system is completely secure, so we can't guarantee absolute security.",
      "If a personal data breach affects you, we will inform you and the Data Protection Board as the law requires.",
    ],
  },
  {
    title: "Cookies",
    body: [
      "We use essential cookies to keep you signed in and to protect forms, and browser storage to save your drafts on your device. We do not use advertising cookies. Blocking essential cookies will stop sign-in from working.",
    ],
  },
  {
    title: "Changes to this policy",
    body: ["We may update this policy. The date at the top shows the latest version; we will tell you of significant changes on the Service or by message."],
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy policy" intro={`This policy explains what personal data ${B} collects, why, who we share it with and the choices you have.`} sections={sections} />;
}
