"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { images } from "@/content/images";
import { ArrowIcon, HeartIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";

export function PageHeader({
  eyebrow,
  title,
  lead,
  crumbs,
  image,
  imageAlt = "",
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
  crumbs?: { label: string; href?: string }[];
  image?: StaticImageData | string;
  imageAlt?: string;
}) {
  const { lang } = useLanguage();
  const eyebrowMap: Record<string, string> = {
    "About us": "हमारे बारे में",
    "Programmes": "हमारे कार्यक्रम",
    "Get involved": "सहयोग करें",
    "Transparency": "पारदर्शिता",
    "Contact": "संपर्क करें",
    "Donate": "दान एवं सहयोग",
    "Our story": "हमारी कहानी",
  };
  const displayEyebrow = eyebrow ? (lang === "hi" && eyebrowMap[eyebrow] ? eyebrowMap[eyebrow] : eyebrow) : undefined;

  const showEyebrow = !crumbs && displayEyebrow;

  if (!image) {
    return (
      <section className="border-b border-rule bg-cream">
        <div className="container-page py-14 lg:py-20">
          {crumbs && <Breadcrumbs items={crumbs} />}
          {showEyebrow && <p className="eyebrow">{displayEyebrow}</p>}
          <h1 className={`${showEyebrow ? "mt-4" : ""} max-w-3xl text-[28px] leading-[36px] sm:text-[38px] sm:leading-[48px] lg:text-[48px] lg:leading-[58px]`}>{title}</h1>
          {lead && <p className="mt-5 max-w-[60ch] text-base sm:text-lg">{lead}</p>}
        </div>
      </section>
    );
  }

  return (
    <section className="relative isolate overflow-hidden bg-navy">
      <Image src={image} alt={imageAlt} fill priority sizes="100vw" placeholder={typeof image === "string" ? "empty" : "blur"} className="-z-20 animate-kenburns object-cover" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy via-navy/85 to-navy/30" />
      <div className="container-page py-20 lg:py-28">
        {crumbs && <Breadcrumbs items={crumbs} inverted />}
        {showEyebrow && <p className="eyebrow text-gold-light">{displayEyebrow}</p>}
        <h1 className={`${showEyebrow ? "mt-4" : ""} max-w-3xl animate-rise text-[30px] leading-[38px] text-white sm:text-[40px] sm:leading-[50px] lg:text-[52px] lg:leading-[62px]`}>{title}</h1>
        {lead && <p className="mt-5 max-w-[58ch] text-base text-white/80 sm:text-lg">{lead}</p>}
      </div>
    </section>
  );
}

export function Breadcrumbs({ items, inverted = false }: { items: { label: string; href?: string }[]; inverted?: boolean }) {
  const { lang } = useLanguage();
  const muted = inverted ? "text-white/60 hover:text-white" : "hover:text-navy";

  const labelMap: Record<string, string> = {
    About: "हमारे बारे में",
    Programmes: "कार्यक्रम",
    "Get involved": "सहयोग करें",
    Transparency: "पारदर्शिता",
    Contact: "संपर्क",
    Donate: "दान करें",
    Education: "शिक्षा",
    Health: "स्वास्थ्य",
    "Women's livelihoods": "महिला आजीविका",
    Environment: "पर्यावरण",
  };

  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-sm">
      <ol className="flex flex-wrap items-center gap-2">
        <li><Link href="/" className={muted}>{lang === "hi" ? "होम" : "Home"}</Link></li>
        {items.map((c) => {
          const displayLabel = lang === "hi" && labelMap[c.label] ? labelMap[c.label] : c.label;
          return (
            <li key={c.label} className="flex items-center gap-2">
              <span aria-hidden="true" className={inverted ? "text-white/30" : "text-body/40"}>/</span>
              {c.href ? (
                <Link href={c.href} className={muted}>{displayLabel}</Link>
              ) : (
                <span aria-current="page" className={inverted ? "text-white" : "text-navy"}>{displayLabel}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function Section({
  children,
  tone = "white",
  className = "",
  id,
}: {
  children: React.ReactNode;
  tone?: "white" | "pearl" | "cream" | "navy";
  className?: string;
  id?: string;
}) {
  const bg = { white: "bg-white", pearl: "bg-pearl", cream: "bg-cream", navy: "bg-navy text-white/80" }[tone];
  return (
    <section id={id} className={`${bg} py-14 sm:py-20 lg:py-28 ${className}`}>
      <div className="container-page">{children}</div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  inverted = false,
  align = "left",
}: {
  eyebrow?: string;
  title: React.ReactNode;
  lead?: string;
  inverted?: boolean;
  align?: "left" | "center";
}) {
  const { lang } = useLanguage();
  const eyebrowMap: Record<string, string> = {
    "Our story": "हमारी कहानी",
    "What we hold to": "मूल सिद्धांत",
    "Milestones": "विकास यात्रा",
    "People": "हमारा नेतृत्व",
    "What we do": "हमारे कार्य",
    "Get involved": "सहयोग करें",
    "Transparency": "पारदर्शिता",
    "Reports": "वार्षिक रिपोर्ट",
    "Audited accounts": "ऑडिट रिपोर्ट",
    "Frequently asked questions": "अक्सर पूछे जाने वाले सवाल",
    "Four principles.": "चार मूल सिद्धांत",
  };
  const displayEyebrow = eyebrow ? (lang === "hi" && eyebrowMap[eyebrow] ? eyebrowMap[eyebrow] : eyebrow) : undefined;

  return (
    <div className={`reveal max-w-2xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      {displayEyebrow && <p className={`eyebrow ${inverted ? "text-gold-light" : ""}`}>{displayEyebrow}</p>}
      <h2 className={`mt-3 sm:mt-4 text-[26px] leading-[34px] sm:text-[34px] sm:leading-[44px] lg:text-[42px] lg:leading-[52px] ${inverted ? "text-white" : ""}`}>{title}</h2>
      {lead && <p className={`mt-3 text-base sm:mt-5 sm:text-lg ${inverted ? "text-white/75" : ""}`}>{lead}</p>}
    </div>
  );
}

// Gold accent inside serif headings, as in the design brief.
export function Accent({ children }: { children: React.ReactNode }) {
  return <span className="text-gold-dark">{children}</span>;
}

export function CtaBand({
  title,
  text,
  href = "/donate",
  label,
  image = images.girlSmiling,
}: {
  title?: string;
  text?: string;
  href?: string;
  label?: string;
  image?: StaticImageData | string;
}) {
  const { t } = useLanguage();
  const displayTitle = title || t.ctaTitle;
  const displayText = text || t.ctaText;
  const displayLabel = label || t.ctaDonateBtn;

  return (
    <section className="relative isolate overflow-hidden bg-navy">
      <div className="absolute inset-y-0 right-0 -z-20 hidden w-1/2 lg:block">
        <Image src={image} alt="" fill sizes="50vw" className="object-cover" placeholder={typeof image === "string" ? "empty" : "blur"} />
      </div>
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy from-50% to-navy/20" />
      <div className="container-page py-12 sm:py-20 lg:py-28">
        <div className="reveal max-w-xl">
          <h2 className="text-[26px] leading-[34px] text-white sm:text-[34px] sm:leading-[44px] lg:text-[40px] lg:leading-[50px]">{displayTitle}</h2>
          <p className="mt-4 text-white/75">{displayText}</p>
          <div className="mt-6 flex flex-wrap gap-3 sm:mt-8 sm:gap-4">
            <Link href={href} className="btn-primary"><HeartIcon /> {displayLabel}</Link>
            <Link href="/get-involved" className="btn-ghost-light">{t.ctaVolunteerBtn} <ArrowIcon /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Note({ children }: { children: React.ReactNode }) {
  return <div className="rounded-3xl border-l-2 border-gold bg-cream px-5 py-4 text-[15px] leading-6 sm:leading-7">{children}</div>;
}
