import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: `Refunds and cancellations · ${LEGAL.brand}`, description: `When ${LEGAL.brand} purchases can be refunded.` };

const sections: LegalSection[] = [
  {
    title: "Try before you buy",
    body: [
      "Every design can be fully personalised and previewed for free, with a watermark, before you pay. You can also share the preview with family. Please check your names, dates, venues, wording, music and language carefully in the preview, because a purchase unlocks a digital file straight away.",
    ],
  },
  {
    title: "No refunds on digital purchases",
    body: [
      "Our invitations are digital products, like an e-book or a music download: once paid for, the files are unlocked and delivered instantly and can't be returned. So all sales of designs, add-ons and plans are final, and we do not give refunds for:",
      [
        "change of mind, or choosing a different design afterwards;",
        "mistakes in names, dates, venues, spellings or translations that you could have seen in the free preview;",
        "the event being postponed, changed or cancelled;",
        "not using, downloading or sharing the files;",
        "a lower price, sale or offer after your purchase.",
      ],
    ],
  },
  {
    title: "3 rounds of changes included",
    body: [
      "Instead of refunds, every purchase includes 3 rounds of changes. After you download your first version, you can change the names, dates, text, photos and slides of the same design and download a new version, up to 3 times, at no extra cost. Downloading a version you already made is always free and unlimited.",
      "Before a new version uses one of your changes, we ask you to confirm. Changing only the music, or the file type (HD, WhatsApp size, PDF type), does not use a change. Once all 3 are used, further changes are available through our made-for-you service or by a new purchase.",
    ],
  },
  {
    title: "If something goes wrong on our side",
    body: [
      "If a technical fault on our side means your purchase did not unlock, or the file you paid for cannot be created or downloaded, tell us within 7 days of payment with your order reference. We will fix it, re-deliver the files or unlock the design again, usually within 2 working days.",
      "Only if we cannot fix the fault within 7 working days of your report will we refund the amount you paid for that order, to the original payment method. A refund never exceeds the amount paid. Approved refunds are started within 5 working days; your bank or payment app may take a further 5 to 7 working days to show it.",
      "If you were charged twice for the same order, the duplicate payment is returned in full. A payment that fails but is debited is normally reversed automatically by your bank or payment app within the time set by the Reserve Bank of India; if not, tell us and we will help.",
    ],
  },
  {
    title: "Made-for-you orders",
    body: [
      "You can cancel for a full refund before our team starts work. Once work has started, the fee is not refundable. The number of revision rounds is stated in your order. If we cannot deliver a first draft at all, we refund in full.",
    ],
  },
  {
    title: "Credit and offers",
    body: ["Referral credit, discounts and promotional offers have no cash value and are not refundable. If an order paid partly with credit is refunded, the credit part is returned as credit."],
  },
  {
    title: "Chargebacks and misuse",
    body: [
      "Please contact us before raising a dispute with your bank, so we can help quickly. If a chargeback is raised for a purchase that was delivered, we may suspend access to the related files, live invite page and account while it is resolved, and recover the amount and any charges if the dispute is found to be without basis.",
      "We may refuse requests and close accounts where we see repeated or abusive refund requests, or a purchase made with a payment method you were not authorised to use.",
    ],
  },
];

export default function RefundsPage() {
  return <LegalPage title="Refunds and cancellations" intro="Preview free and check carefully: digital purchases are final. Every purchase includes 3 rounds of changes, and we fix anything that goes wrong on our side." sections={sections} />;
}
