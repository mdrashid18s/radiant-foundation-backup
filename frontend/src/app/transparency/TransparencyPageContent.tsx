"use client";

import Link from "next/link";
import { site } from "@/config/site";
import { useSiteSettings } from "@/lib/site-settings";
import { withBase } from "@/lib/paths";
import { images } from "@/content/images";
import { spending } from "@/content/organisation";
import { Accent, CtaBand, PageHeader, Section, SectionHeading } from "@/components/ui";
import { ReceiptIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";

const REPORTS_PUBLISHED = false;
const reports = ["2025–26", "2024–25", "2023–24", "2022–23"].map((year) => {
  const slug = year.replace("–", "-");
  return { year, annual: withBase(`/reports/annual-report-${slug}.pdf`), audited: withBase(`/reports/audited-accounts-${slug}.pdf`) };
});

export function TransparencyPageContent() {
  const { lang } = useLanguage();
  const reg = site.registration;
  const settings = useSiteSettings();

  const registrationsEn = [
    ["Legal form", settings.legal_form],
    ["Registration number", settings.registration_no],
    ["PAN", settings.pan],
    ["12A registration", settings.section_12a],
    ["CSR-1 registration", settings.csr1],
    ["NGO Darpan ID", settings.darpan],
    ["Statutory auditor", reg.auditor],
    ["FCRA registration", reg.fcra || "Not registered. We accept donations from Indian citizens only."],
  ];

  const registrationsHi = [
    ["कानूनी स्वरूप", settings.legal_form],
    ["पंजीकरण संख्या", settings.registration_no],
    ["पैन नंबर (PAN)", settings.pan],
    ["धारा 12A आयकर पंजीकरण", settings.section_12a],
    ["CSR-1 केंद्र सरकार पंजीकरण", settings.csr1],
    ["नीति आयोग NGO Darpan ID", settings.darpan],
    ["वैधानिक सीए ऑडिटर", reg.auditor],
    ["FCRA पंजीकरण", reg.fcra || "वर्तमान में केवल भारतीय नागरिकों से वैध दान स्वीकार्य।"],
  ];

  const registrations = lang === "hi" ? registrationsHi : registrationsEn;

  const colours = ["#b98a2e", "#16294f", "#8f98ab"];
  const stops = spending.split.map((s, i) => {
    const from = spending.split.slice(0, i).reduce((sum, x) => sum + x.share, 0);
    return `${colours[i]} ${from}% ${from + s.share}%`;
  });

  const splitLabelsHi: Record<string, { label: string; note: string }> = {
    Programmes: {
      label: "सीधे जमीनी कार्यक्रमों पर",
      note: "शिक्षक मानदेय, दवाएं, स्वास्थ्य शिविर, प्रशिक्षण सामग्री व पौधे",
    },
    Fundraising: {
      label: "दान संग्रहण एवं रिपोर्टिंग",
      note: "वेबसाइट, ऑनलाइन रसीद प्रणाली, दानदाता संवाद",
    },
    "Governance & admin": {
      label: "प्रशासन एवं कानूनी ऑडिट",
      note: "चार्टर्ड एकाउंटेंट ऑडिट, कानूनी अनुपालन व कार्यालय",
    },
  };

  return (
    <>
      <PageHeader
        eyebrow={lang === "hi" ? "पारदर्शिता" : "Transparency"}
        title={lang === "hi" ? "दान की गई राशि कहाँ खर्च होती है।" : "Where the money goes."}
        lead={
          lang === "hi"
            ? "हमारे सभी कानूनी पंजीकरण, वार्षिक रिपोर्ट और सीए ऑडिटेड बहीखाता पूर्णतः सार्वजनिक हैं।"
            : "Our registrations, annual reports and audited accounts, published in full."
        }
        crumbs={[{ label: lang === "hi" ? "पारदर्शिता" : "Transparency" }]}
        image={images.livelihoods3}
        imageAlt="Members of a women's self-help group"
      />

      <Section>
        <div className="grid items-center gap-10 sm:gap-14 lg:grid-cols-2">
          <div
            className="reveal relative mx-auto aspect-square w-full max-w-[260px] sm:max-w-sm rounded-full"
            style={{ background: `conic-gradient(${stops.join(", ")})` }}
            role="img"
            aria-label={spending.split.map((s) => `${s.label} ${s.share}%`).join(", ")}
          >
            <div className="absolute inset-[18%] flex flex-col items-center justify-center rounded-full bg-white text-center shadow-inner">
              <span className="text-4xl text-navy sm:text-5xl font-bold">{spending.split[0].share}%</span>
              <span className="mt-1 text-sm font-semibold text-gold-dark">
                {lang === "hi" ? "सीधे कार्यक्रमों पर" : "to programmes"}
              </span>
            </div>
          </div>
          <div>
            <SectionHeading
              eyebrow={lang === "hi" ? `ऑडिटेड वित्तीय वर्ष ${spending.year}` : `Audited accounts ${spending.year}`}
              title={
                lang === "hi" ? (
                  <>कुल व्यय <Accent>{spending.totalSpend}</Accent> का ब्यौरा</>
                ) : (
                  <>How we spent <Accent>{spending.totalSpend}.</Accent></>
                )
              }
            />
            <ul className="reveal mt-6 sm:mt-8 space-y-5">
              {spending.split.map((s, i) => {
                const hi = splitLabelsHi[s.label];
                const label = lang === "hi" && hi ? hi.label : s.label;
                const note = lang === "hi" && hi ? hi.note : s.note;

                return (
                  <li key={s.label} className="flex gap-4 border-b border-rule pb-5">
                    <span className="mt-2 h-3 w-3 shrink-0 rounded-full" style={{ background: colours[i] }} aria-hidden="true" />
                    <div className="flex-1">
                      <div className="flex justify-between">
                        <span className="font-bold text-navy">{label}</span>
                        <span className="text-lg sm:text-xl font-bold text-navy">{s.share}%</span>
                      </div>
                      <p className="mt-1 text-[15px] text-body">{note}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </Section>

      <Section tone="cream">
        <div className="grid gap-8 sm:gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading
              eyebrow={lang === "hi" ? "वैधानिक अनुपालन" : "Compliance"}
              title={lang === "hi" ? "सरकारी पंजीकरण" : "Registrations"}
            />
          </div>
          <dl className="reveal divide-y divide-rule rounded-3xl border border-rule bg-white lg:col-span-8 shadow-sm">
            {registrations.map(([k, v]) => (
              <div key={k} className="grid gap-1 px-4 py-3.5 sm:px-6 sm:py-4 sm:grid-cols-3">
                <dt className="font-semibold text-navy">{k}</dt>
                <dd className="sm:col-span-2 text-body break-words">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      <Section>
        <SectionHeading
          eyebrow={lang === "hi" ? "दस्तावेज" : "Downloads"}
          title={lang === "hi" ? "वार्षिक रिपोर्ट एवं ऑडिटेड वित्तीय विवरण" : "Annual reports and audited accounts"}
        />
        <ul className="mt-6 sm:mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {reports.map((r) => (
            <li key={r.year} className="reveal card card-hover p-6">
              <ReceiptIcon className="h-7 w-7 text-gold-dark" />
              <p className="mt-4 text-xl sm:text-2xl font-bold text-navy">{r.year}</p>
              <ul className="mt-4 space-y-2 text-[15px]">
                {REPORTS_PUBLISHED ? (
                  <>
                    <li><a href={r.annual} className="link font-semibold">{lang === "hi" ? "वार्षिक रिपोर्ट (PDF)" : "Annual report (PDF)"}</a></li>
                    <li><a href={r.audited} className="link font-semibold">{lang === "hi" ? "ऑडिट रिपोर्ट (PDF)" : "Audited accounts (PDF)"}</a></li>
                  </>
                ) : (
                  <li>
                    <Link href="/contact" className="link font-semibold">
                      {lang === "hi" ? "अनुरोध पर उपलब्ध (संपर्क करें) →" : "Available on request"}
                    </Link>
                  </li>
                )}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      <CtaBand />
    </>
  );
}
