"use client";

import { PageHeader, Section } from "@/components/ui";
import { useLanguage } from "@/context/LanguageContext";

// Standard long-form layout for policy pages.
export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  const { lang } = useLanguage();
  return (
    <>
      <PageHeader
        title={title}
        lead={lang === "hi" ? `अंतिम अद्यतन: ${updated}` : `Last updated: ${updated}`}
        crumbs={[{ label: title }]}
      />
      <Section>
        <div className="prose-page">{children}</div>
      </Section>
    </>
  );
}
