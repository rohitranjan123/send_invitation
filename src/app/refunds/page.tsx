import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: `Refunds and cancellations · ${LEGAL.brand}`, description: `When ${LEGAL.brand} purchases can be refunded.` };

const sections: LegalSection[] = [
  {
    title: "Try before you buy",
    body: [
      "Every design can be fully personalised and previewed for free, with a watermark, before you pay. Please check your names, dates, venues, wording, music and language carefully in the preview, because purchases unlock digital files immediately.",
    ],
  },
  {
    title: "Digital purchases are final",
    body: [
      "Because the unlocked files are delivered instantly and can't be returned, all sales of designs, add-ons and plans are final once the purchase is complete. We do not offer refunds for change of mind, typing mistakes you didn't catch in the preview, a change or cancellation of your event, or not using the files.",
      "You can keep editing and re-downloading the same design for your event after purchase at no extra cost, so most corrections need no refund.",
    ],
  },
  {
    title: "When we do refund",
    body: [
      "We will refund the amount paid, to the original payment method, if:",
      [
        "you were charged but the purchase did not unlock and we cannot fix it within 3 working days of you telling us;",
        "you were charged twice for the same order;",
        "a technical fault on our side stops you downloading the files you paid for, and we cannot fix it within 3 working days.",
      ],
      "Report the problem within 7 days of payment, with your order reference. Approved refunds are started within 5 working days; your bank or payment app may take a further 5 to 7 working days to show it.",
    ],
  },
  {
    title: "Made-for-you orders",
    body: [
      "You can cancel for a full refund before our team starts work. Once work has started, the fee is not refundable. If we cannot deliver a first draft at all, we refund in full.",
    ],
  },
  {
    title: "Credit and offers",
    body: ["Referral credit, discounts and promotional offers have no cash value and are not refundable. If an order paid partly with credit is refunded, the credit part is returned as credit."],
  },
  {
    title: "Chargebacks",
    body: [
      "Please contact us before raising a dispute with your bank, so we can help quickly. If a chargeback is raised for a purchase that was delivered, we may suspend access to the related files and account while it is resolved.",
    ],
  },
];

export default function RefundsPage() {
  return <LegalPage title="Refunds and cancellations" intro="A clear, simple policy: preview free, check carefully, and we'll make it right if something on our side goes wrong." sections={sections} />;
}
