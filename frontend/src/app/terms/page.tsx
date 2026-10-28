import type { Metadata } from "next";
import { site } from "@/config/site";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Terms of Use" };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use" updated="[DD Month YYYY]">
      <p>By using this website you agree to these terms. [Replace with terms reviewed by a lawyer.]</p>
      <h2>Content</h2>
      <p>Content on this site belongs to {site.name} unless stated otherwise. Photographs of beneficiaries are used with their consent and may not be reused.</p>
      <h2>Donations</h2>
      <p>Donations are voluntary and are governed by our donation and refund policy.</p>
      <h2>Liability</h2>
      <p>[Limitation of liability clause.]</p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India. Courts at [City] have jurisdiction.</p>
    </LegalPage>
  );
}
