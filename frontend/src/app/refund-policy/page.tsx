import type { Metadata } from "next";
import { site } from "@/config/site";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Donation & Refund Policy" };

// Payment gateways (including Razorpay) require a published refund policy.
export default function RefundPolicyPage() {
  return (
    <LegalPage title="Donation & Refund Policy" updated="[DD Month YYYY]">
      <h2>Donations</h2>
      <p>All donations are used for the charitable purposes of {site.name}. Donations directed to a programme are used for that programme.</p>
      <h2>Refunds</h2>
      <p>
        If you donated in error — a wrong amount or a duplicate payment — write to{" "}
        <a href={`mailto:${site.contact.email}`} className="link">{site.contact.email}</a> within [7] days with your reference number. Approved
        refunds are returned to the original payment method within [10] working days.
      </p>
      <p>Refunds cannot be made once an official donation receipt has been issued and filed, except where required by law.</p>
    </LegalPage>
  );
}
