"use client";

import Image from "next/image";
import Link from "next/link";
import { site } from "@/config/site";
import { images } from "@/content/images";
import { testimonials } from "@/content/organisation";
import { EnquiryForm } from "@/components/EnquiryForm";
import { Accent, PageHeader, Section, SectionHeading } from "@/components/ui";
import { QuoteIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";

export function GetInvolvedPageContent() {
  const { lang } = useLanguage();
  const volunteer = testimonials[2];

  const waysEn = [
    {
      id: "volunteer",
      title: "Volunteer",
      image: images.education2,
      alt: "Children studying at a learning centre",
      text: "Teach English, maths or computers at a learning centre on weekends, help at a monthly health camp, or lend a skill such as design, accounts, photography or writing.",
      points: ["Weekend and remote roles", "Minimum four hours a month", "Certificate after 50 hours"],
    },
    {
      id: "csr",
      title: "CSR partnership",
      image: images.livelihoods2,
      alt: "A woman working at a sewing machine",
      text: `We are registered to receive CSR funds (CSR-1: ${site.registration.csr1}). We design projects aligned to Schedule VII and report on them transparently.`,
      points: ["Quarterly progress & utilisation reports", "Employee volunteering days", "Field visits for your team"],
    },
    {
      id: "fundraise",
      title: "Fundraise for us",
      image: images.environment2,
      alt: "Women standing around a tree they planted",
      text: "Mark a birthday or wedding, run the Patna marathon, or organise a collection at your school or office. We give you a page to share and updates for your supporters.",
      points: ["Personal fundraising page", "Photos and updates to share", "Official receipts for every donor"],
    },
  ];

  const waysHi = [
    {
      id: "volunteer",
      title: "स्वयंसेवक बनें (Volunteer)",
      image: images.education2,
      alt: "शिक्षण केंद्र में पढ़ाई करते बच्चे",
      text: "सप्ताहांत में हमारे सांध्य केंद्रों पर बच्चों को गणित, अंग्रेजी या कंप्यूटर सिखाएं, मासिक स्वास्थ्य शिविरों में सहयोग करें, अथवा डिजाइन, एकाउंट्स, लेखन या फोटोग्राफी में अपना कौशल साझा करें।",
      points: ["सप्ताहांत एवं घर से (रिमोट) भूमिकाएं", "न्यूनतम 4 घंटे प्रति माह", "50 घंटे पूरे होने पर आधिकारिक प्रमाण पत्र"],
    },
    {
      id: "csr",
      title: "सीएसआर (CSR) कॉर्पोरेट साझेदारी",
      image: images.livelihoods2,
      alt: "सिलाई मशीन पर कार्य करती महिला",
      text: `हम केंद्र सरकार के कॉर्पोरेट कार्य मंत्रालय में CSR-1 (पंजीकरण: ${site.registration.csr1}) पंजीकृत हैं। हम कंपनी कानून की अनुसूची VII के अनुरूप पारदर्शी सामाजिक परियोजनाएं संचालित करते हैं।`,
      points: ["त्रैमासिक प्रगति एवं उपयोगिता (UC) रिपोर्ट", "कर्मचारी स्वयंसेवा दिवस (Employee Volunteering)", "आपकी टीम हेतु प्रत्यक्ष फील्ड विजिट"],
    },
    {
      id: "fundraise",
      title: "हमारे लिए फंड जुटाएं (Fundraise)",
      image: images.environment2,
      alt: "वृक्षारोपण करती महिलाएं",
      text: "अपने जन्मदिन, शादी, दौड़ प्रतियोगिता या कार्यालय में हमारे ग्रामीण अभियानों हेतु सहयोग राशि जुटाएं। हम आपको साझा करने के लिए व्यक्तिगत लिंक और दानदाताओं को 80G रसीदें उपलब्ध कराते हैं।",
      points: ["व्यक्तिगत ऑनलाइन पेज", "फोटो और नियमित जमीनी प्रगति", "प्रत्येक दानदाता को आधिकारिक 80G रसीद"],
    },
  ];

  const ways = lang === "hi" ? waysHi : waysEn;

  return (
    <>
      <PageHeader
        eyebrow={lang === "hi" ? "सहयोग करें" : "Get involved"}
        title={lang === "hi" ? "समय, कौशल या सहयोग दें।" : "Give time, skills or support."}
        lead={
          lang === "hi"
            ? "300 से अधिक स्वयंसेवक और 14 कंपनियाँ हमारे साथ मिलकर कार्य कर रही हैं। आप किस तरह सहयोग करना चाहते हैं, हमें बताएं — हम दो कार्यदिवसों में उत्तर देंगे।"
            : "More than 300 volunteers and 14 companies work with us. Tell us how you would like to help and we will reply within two working days."
        }
        crumbs={[{ label: lang === "hi" ? "सहयोग करें" : "Get involved" }]}
        image={images.communityMeeting}
        imageAlt="A village meeting held outdoors"
      />

      <Section>
        <div className="space-y-14 sm:space-y-20">
          {ways.map((w, i) => (
            <article key={w.id} id={w.id} className="grid scroll-mt-28 items-center gap-8 sm:gap-10 lg:grid-cols-2 lg:gap-16">
              <div className={`reveal relative aspect-[4/3] overflow-hidden rounded-3xl ${i % 2 ? "lg:order-2" : ""}`}>
                <Image src={w.image} alt={w.alt} fill sizes="(min-width: 1024px) 50vw, 100vw" placeholder="blur" className="object-cover" />
              </div>
              <div className="reveal">
                <p className="eyebrow">{String(i + 1).padStart(2, "0")}</p>
                <h2 className="mt-3 text-[28px] leading-9 sm:text-4xl font-bold text-navy">{w.title}</h2>
                <p className="mt-4 text-body leading-relaxed">{w.text}</p>
                <ul className="mt-6 space-y-2">
                  {w.points.map((p) => (
                    <li key={p} className="flex items-center gap-3 text-navy font-medium text-sm sm:text-base">
                      <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" /> {p}
                    </li>
                  ))}
                </ul>
                <a href="#write" className="btn-secondary mt-6 sm:mt-8">
                  {lang === "hi" ? "हमसे जुड़ें" : "Get in touch"}
                </a>
              </div>
            </article>
          ))}
        </div>
      </Section>

      <Section tone="navy">
        <div className="reveal mx-auto max-w-3xl text-center">
          <QuoteIcon className="mx-auto h-10 w-10 text-gold" />
          <blockquote className="mt-6 text-xl leading-8 text-white sm:text-2xl sm:leading-10 lg:text-3xl lg:leading-[46px]">
            {lang === "hi"
              ? "बच्चों के चेहरे पर सीखने का उत्साह देखकर जो संतुष्टि मिलती है, वह शब्दों में बयां नहीं की जा सकती। यहाँ किया गया हर काम सीधा गाँव के बच्चों तक पहुँचता है।"
              : volunteer.quote}
          </blockquote>
          <p className="mt-6 text-white">
            <strong>{volunteer.name}</strong>{" "}
            <span className="text-white/60">· {lang === "hi" ? "सक्रिय स्वयंसेवक" : volunteer.role}</span>
          </p>
        </div>
      </Section>

      <Section tone="cream" id="write">
        <div className="grid gap-8 sm:gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading
              eyebrow={lang === "hi" ? "संदेश भेजें" : "Write to us"}
              title={
                lang === "hi" ? (
                  <>हमसे <Accent>जुड़ें।</Accent></>
                ) : (
                  <>Let&apos;s <Accent>talk.</Accent></>
                )
              }
              lead={
                lang === "hi"
                  ? "उपयुक्त विकल्प चुनें। आप जितना स्पष्ट विवरण साझा करेंगे, हम उतनी ही जल्दी आपसे संपर्क करेंगे।"
                  : "Choose the option that fits. The more you tell us, the faster we can match you."
              }
            />
            <p className="reveal mt-6 text-[15px] text-body">
              {lang === "hi" ? (
                <>
                  आर्थिक सहयोग देना चाहते हैं?{" "}
                  <Link href="/donate" className="link font-semibold">
                    दान करें →
                  </Link>
                </>
              ) : (
                <>
                  Prefer to give money?{" "}
                  <Link href="/donate" className="link font-semibold">
                    Make a donation
                  </Link>.
                </>
              )}
            </p>
          </div>
          <div className="card p-6 sm:p-10 lg:col-span-8 shadow-sm">
            <EnquiryForm defaultType="volunteer" />
          </div>
        </div>
      </Section>
    </>
  );
}
