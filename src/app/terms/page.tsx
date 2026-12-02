import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: `Terms of service · ${LEGAL.brand}`, description: `The terms for using ${LEGAL.brand}.` };

const B = LEGAL.brand;

const sections: LegalSection[] = [
  {
    title: "Who we are and these terms",
    body: [
      `${B} is operated by ${LEGAL.company} ("we", "us"). These terms form a binding agreement between you and us whenever you use ${LEGAL.website}, our editor, live invite pages, apps or any related service (the "Service").`,
      "By using the Service, creating an account or making a purchase, you accept these terms, our Privacy Policy and our Refund Policy. If you don't agree, please don't use the Service.",
      "These terms are an electronic record under the Information Technology Act, 2000 and the rules made under it. They are accepted electronically and need no physical or digital signature.",
      "We may update these terms from time to time. The new version applies from the date shown at the top of this page; if a change materially affects your rights we will tell you on the Service or by message. Continuing to use the Service after a change means you accept it.",
    ],
  },
  {
    title: "Eligibility and accounts",
    body: [
      "You must be at least 18 years old, or use the Service with the consent and supervision of a parent or guardian who accepts these terms on your behalf.",
      "You are responsible for everything done through your account and for keeping your sign-in codes and password private. Tell us at once if you suspect unauthorised use. We are not liable for any loss caused by someone using your account before you tell us.",
      "You must give accurate information. We may refuse, suspend or close any account at our discretion, including to prevent fraud, abuse or a breach of these terms.",
    ],
  },
  {
    title: "What we provide",
    body: [
      "The Service lets you personalise invitation designs, preview them, and, after payment, download them as video or PDF files and publish a website invite where guests can reply.",
      "Live invite pages and free previews may show our name, a small credit and a link to the Service. Paid downloads do not carry the watermark.",
      "Free previews carry a watermark. Removing, covering, cropping out or otherwise defeating the watermark, or capturing the preview by screen recording or any other means to avoid paying, is a breach of these terms.",
      "We may change, add or withdraw templates, features, music, fonts and prices at any time. We try to keep the Service available but do not promise it will be uninterrupted, error-free or available at any particular time, including close to your event date.",
    ],
  },
  {
    title: "Prices and payment",
    body: [
      "Prices are shown in Indian rupees and include GST unless stated otherwise. Each design has its own price, and video, PDF and event-pack prices differ. The price that applies is the one shown at checkout when you pay. A later price drop, sale or offer does not entitle you to a refund or credit of the difference.",
      "Payments are processed by our payment partner (currently Razorpay). We do not store your card or bank details. Your use of the payment partner's services is also governed by its terms.",
      "A purchase unlocks the specific design and format(s) described at checkout, for the invite you are editing, including 3 rounds of changes to that invite as described in our Refund Policy. All purchases are final; refunds are given only as set out in the Refund Policy. Promotional offers, referral discounts and credit are subject to their own conditions, have no cash value, cannot be exchanged or transferred, and may be withdrawn if obtained through abuse.",
      "We may cancel an order and refund it if the price shown was clearly wrong, or if we suspect fraud.",
    ],
  },
  {
    title: "Your content",
    body: [
      "\"Your content\" means the names, text, dates, photos, guest lists, guest replies and anything else you or your guests add. You keep ownership of your content.",
      "You grant us a worldwide, non-exclusive, royalty-free licence to host, store, copy, process, adapt (for example resize, crop or remove backgrounds), display and transmit your content as needed to provide, secure and improve the Service. This licence ends when your content is deleted from the Service, except for copies we must keep by law or in routine backups for a limited time.",
      "If you send us ideas, suggestions or feedback, we may use them freely, without any obligation or payment to you.",
      "With your separate permission only, we may show your finished invite as an example in our marketing. You can withdraw that permission at any time.",
      "You confirm that you own or have permission to use everything you upload, including photos of other people, music you upload and the details of guests, and that your content does not break any law or anyone's rights.",
    ],
  },
  {
    title: "Acceptable use",
    body: [
      "You must not use the Service to:",
      [
        "upload content that is unlawful, defamatory, obscene, hateful, harassing, or that hurts religious sentiments or disrespects any community;",
        "use other people's photos, names or personal data without their consent;",
        "infringe copyright, trade marks or other rights, including by uploading music you don't have the right to use;",
        "send spam or unsolicited messages to guests or anyone else;",
        "copy, scrape, reverse engineer, decompile or attempt to extract our source code, templates, art, music or data, except where the law expressly allows it despite this term;",
        "resell, sublicense or redistribute our designs or templates, or use them to build a competing product;",
        "bypass watermarks, payment, rate limits or security, or probe or attack our systems;",
        "impersonate anyone, or misrepresent your connection with anyone.",
      ],
      "We may remove any content and suspend or close any account that we reasonably believe breaks these rules, without notice and without refund.",
    ],
  },
  {
    title: "Our intellectual property",
    body: [
      `The Service and everything in it other than your content, including templates, layouts, illustrations, animations, props, stickers, fonts selections, music selections, software, and the ${B} name and logo, belong to us or our licensors and are protected by copyright, trade mark and other laws.`,
      "When you pay for a design, we grant you a personal, non-exclusive, non-transferable licence to use the files you download, and your live invite page, to invite guests to your own event and to share them privately or on social media for that purpose. You may not sell them, use them as a template for others, or use the designs for any other commercial purpose.",
      "Some art is created with the help of generative AI tools and some music and fonts come from third parties under their own licences. Your licence does not give you any rights in those underlying materials beyond using your invitation as described here.",
    ],
  },
  {
    title: "Website invites, guest replies and messages",
    body: [
      "Live invite pages can be opened by anyone who has the link. You decide who receives it. Management links give full control of guest replies and must be kept private.",
      "You are responsible for having your guests' permission to send them invitations and messages, and for how you use the replies you receive. We process guest data for you to run the invite page.",
      "We may keep a live invite page online for up to 12 months after the last event date, after which we may remove it and its guest replies and photos. Download anything you want to keep.",
    ],
  },
  {
    title: "Content others add, and takedowns",
    body: [
      "For content added by you or your guests (such as photos in a guest album, guest reply messages or uploaded music), we act as an intermediary under the Information Technology Act, 2000 and the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021. We do not check this content before it appears and are not responsible for it.",
      "If you believe any content on the Service is unlawful or infringes your rights, write to our Grievance Officer with the link and the reason. We act on valid complaints within the time the law requires, and may remove content, without notice, while we look into it.",
    ],
  },
  {
    title: "Third-party services",
    body: [
      "The Service relies on third parties for payments, messages (WhatsApp, SMS and email), maps, hosting and similar functions. Their services are governed by their own terms, and we are not responsible for their availability, delays or failures, such as a message that arrives late or not at all.",
    ],
  },
  {
    title: "Made-for-you service",
    body: [
      "If you order a design made by our team, we will agree the details with you before you pay. Turnaround times are estimates, not guarantees, and depend on you sending complete information and approvals promptly.",
      "The number of revision rounds included is stated in your order. Additional changes may be charged. Once you approve a design or a draft is delivered, the order is treated as fulfilled.",
    ],
  },
  {
    title: "Disclaimers",
    body: [
      "The Service is provided \"as is\" and \"as available\". To the fullest extent permitted by law, we exclude all warranties, express or implied, including fitness for a particular purpose, accuracy of translations, and that the Service or files will be free from errors.",
      "You are responsible for checking every detail of your invitation (names, spellings, dates, times, venues, translations) before you download or share it. We are not responsible for any consequence of errors in content you approve.",
      "Background removal, automatic translations, text fitting and similar features are automated and may not be perfect.",
    ],
  },
  {
    title: "Limitation of liability",
    body: [
      "To the fullest extent permitted by law, we are not liable for any indirect, incidental, special, consequential or punitive loss, or for loss of profits, data, goodwill, or event-related costs (such as printing, venues, travel or missed attendance), however caused.",
      "Our total liability to you for all claims relating to the Service is limited to the amount you paid us in the 6 months before the event giving rise to the claim, or ₹1,000 if you paid nothing.",
      "Nothing in these terms limits liability that cannot be limited by law, or your rights as a consumer under the Consumer Protection Act, 2019 that cannot be waived.",
    ],
  },
  {
    title: "Indemnity",
    body: [
      "You agree to indemnify and hold harmless us, our officers, employees and partners from any claim, loss, liability or expense (including reasonable legal fees) arising from your content, your use of the Service, your breach of these terms or your violation of any law or third-party right.",
    ],
  },
  {
    title: "Suspension and termination",
    body: [
      "You may stop using the Service at any time and ask us to delete your account.",
      "We may suspend or end your access at any time if you breach these terms, if required by law, or if we stop offering the Service. Sections that by their nature should survive (including intellectual property, disclaimers, limitation of liability, indemnity and disputes) continue after termination.",
    ],
  },
  {
    title: "Governing law and disputes",
    body: [
      "These terms are governed by the laws of India.",
      `Please contact our Grievance Officer first; most issues can be resolved quickly. Any dispute that is not resolved within 30 days of your written complaint will be finally settled by arbitration before a sole arbitrator under the Arbitration and Conciliation Act, 1996. The arbitrator will be appointed by agreement between you and us, failing which as provided in that Act. The seat and venue will be ${LEGAL.city}, the proceedings will be in English and may be held online or on documents only, each party bears its own costs unless the arbitrator decides otherwise, and the award will be final and binding.`,
      "Disputes will be resolved only on an individual basis, not as part of any group or representative claim, to the extent the law allows.",
      `Subject to arbitration, the courts at ${LEGAL.city} have exclusive jurisdiction. This does not take away any right you have to approach a consumer commission under the Consumer Protection Act, 2019.`,
    ],
  },
  {
    title: "General",
    body: [
      "If any part of these terms is found unenforceable, the rest remains in force. Our not enforcing a right is not a waiver of it. You may not transfer your rights under these terms; we may transfer ours, for example to a successor business.",
      "We are not responsible for delays or failures caused by events beyond our reasonable control, including outages at our hosting, payment or messaging partners.",
      "These terms, with the Privacy Policy and Refund Policy, are the whole agreement between you and us about the Service.",
    ],
  },
];

export default function TermsPage() {
  return <LegalPage title="Terms of service" intro={`Please read these terms carefully. They explain what you can expect from ${B} and what we expect from you.`} sections={sections} />;
}
