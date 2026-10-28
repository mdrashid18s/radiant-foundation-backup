"use client";

import Link from "next/link";
import { legalNav, site } from "@/config/site";
import { programmes } from "@/content/programmes";
import { Logo } from "@/components/Logo";
import { ShieldIcon, socialIcons } from "@/components/icons";
import { VisitorCount } from "@/components/VisitorCount";
import { useLanguage } from "@/context/LanguageContext";

export function Footer() {
  const { lang, t } = useLanguage();
  const { contact } = site;

  return (
    <footer className="border-t border-white/10 bg-navy text-white/75">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-2 sm:gap-10 sm:py-16 lg:grid-cols-4">
        <div>
          <Logo inverted />
          <p className="mt-4 max-w-xs text-[15px] leading-6 sm:leading-7">
            {lang === "hi"
              ? "दरभंगा, बिहार के 120 गाँवों में परिवारों के लिए शिक्षा, स्वास्थ्य और आजीविका सशक्तिकरण।"
              : site.tagline}
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-gold-light/30 bg-gold-light/10 px-3 py-1.5 text-xs text-gold-light">
            <ShieldIcon className="h-4 w-4" /> {t.footerReceiptBadge}
          </p>
          <ul className="mt-6 flex gap-3">
            {site.social.map((s) => {
              const Icon = socialIcons[s.label];
              return (
                <li key={s.label}>
                  <a
                    href={s.href}
                    aria-label={`${site.name} on ${s.label}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:bg-gold hover:text-navy hover:shadow-[0_10px_20px_-8px_rgba(185,138,46,0.7)]"
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>

        <FooterColumn title={t.footerProgrammes}>
          {programmes.map((p) => {
            const title = lang === "hi" ? ({
              education: "शिक्षा अभियान",
              healthcare: "स्वास्थ्य सेवा",
              livelihoods: "महिला स्वावलंबन",
              environment: "पर्यावरण संरक्षण",
            } as Record<string, string>)[p.slug] || p.title : p.title;

            return <FooterLink key={p.slug} href={`/programmes/${p.slug}`}>{title}</FooterLink>;
          })}
        </FooterColumn>

        <FooterColumn title={t.footerOrganisation}>
          <FooterLink href="/about">{t.footerAboutUs}</FooterLink>
          <FooterLink href="/transparency">{t.footerTransparency}</FooterLink>
          <FooterLink href="/get-involved">{t.footerGetInvolved}</FooterLink>
          <FooterLink href="/donate">{t.footerDonate}</FooterLink>
          <FooterLink href="/contact">{t.navContact}</FooterLink>
          {legalNav.map((l) => {
            const label = lang === "hi" ? ({
              "/terms": "नियम एवं शर्तें",
              "/privacy-policy": "गोपनीयता नीति",
              "/refund-policy": "रिफंड नीति",
            } as Record<string, string>)[l.href] || l.label : l.label;

            return <FooterLink key={l.href} href={l.href}>{label}</FooterLink>;
          })}
        </FooterColumn>

        <FooterColumn title={t.footerContact}>
          <li>
            <address>
              {lang === "hi" ? (
                <>
                  <span className="block">रेडिएंट इंडिया फाउंडेशन</span>
                  <span className="block">दरभंगा, बिहार – 847103</span>
                </>
              ) : (
                contact.address.map((line) => (
                  <span key={line} className="block">{line}</span>
                ))
              )}
            </address>
          </li>
          <li><a href={contact.phoneHref} className="hover:text-white">{contact.phone}</a></li>
          <li><a href={`mailto:${contact.email}`} className="hover:text-white">{contact.email}</a></li>
          <li>{t.footerHours}</li>
        </FooterColumn>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-1 py-5 text-xs sm:flex-row sm:gap-2 sm:py-6 sm:text-sm sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.legalName}. {t.footerRights}</p>
          <p>
            {t.footerDevelopedBy}{" "}
            <a
              href="https://areezsoftware.com/"
              target="_blank"
              rel="noopener"
              className="font-medium text-white transition-colors hover:text-gold-light"
            >
              AreezSoftware
            </a>
          </p>
          <VisitorCount />
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-xs font-medium tracking-[0.2em] text-gold-light uppercase">{title}</h2>
      <ul className="mt-4 space-y-2 text-[15px]">{children}</ul>
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="hover:text-white">{children}</Link>
    </li>
  );
}
