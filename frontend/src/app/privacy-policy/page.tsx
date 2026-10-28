import type { Metadata } from "next";
import { site } from "@/config/site";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy" };

// Draft only — have this reviewed by a lawyer against the DPDP Act, 2023.
export default function PrivacyPolicyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="[DD Month YYYY]">
      <p>This policy explains what personal data {site.name} collects, why, and how you can control it.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Donors: name, email, phone, and — if you ask for an official receipt — PAN and postal address.</li>
        <li>Enquiries and volunteers: name, email, phone and your message.</li>
        <li>Payment details are handled by our payment partner. We never see or store card numbers.</li>
      </ul>
      <h2>Why we collect it</h2>
      <ul>
        <li>To process donations and issue receipts required by the Income Tax Act.</li>
        <li>To reply to you, and — only if you consented — to send updates on our work.</li>
        <li>To meet legal reporting duties, such as Form 10BD filings.</li>
      </ul>
      <h2>How long we keep it</h2>
      <p>[State a retention period, e.g. donation records for eight years as required for tax purposes; enquiries for two years.]</p>
      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete your data, or withdraw consent for updates, by writing to{" "}
        <a href={`mailto:${site.contact.email}`} className="link">{site.contact.email}</a>. We respond within [30] days.
      </p>
      <h2>Contact</h2>
      <p>[Name and designation of the person responsible for data protection.]</p>
    </LegalPage>
  );
}
