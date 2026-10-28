"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { site } from "@/config/site";
import { images } from "@/content/images";
import { testimonials } from "@/content/organisation";
import { CampaignCard } from "@/components/CampaignCard";
import { DonateForm } from "@/components/DonateForm";
import { TrustBadges } from "@/components/TrustBadges";
import { LockIcon, QuoteIcon, ReceiptIcon, ShieldIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";

export function DonatePageContent() {
  const { lang, t } = useLanguage();
  const donorQuote = testimonials[0];

  const stepsEn = [
    "You pay securely through our payment partner.",
    "A confirmation email arrives straight away.",
    "Your official receipt follows within 7 working days.",
    "Each quarter you get an update from the programme you chose.",
  ];

  const stepsHi = [
    "आप हमारे सुरक्षित पेमेंट गेटवे (UPI, QR, कार्ड) से भुगतान करते हैं।",
    "भुगतान का पुष्टिकरण ईमेल और एसएमएस तुरंत प्राप्त होता है।",
    "आपकी धारा 80G आयकर छूट रसीद प्रोफाइल एवं ईमेल पर उपलब्ध होती है।",
    "प्रत्येक तिमाही आपको चुने गए कार्यक्रम की विस्तृत जमीनी प्रगति रिपोर्ट मिलती है।",
  ];

  const steps = lang === "hi" ? stepsHi : stepsEn;

  return (
    <>
      <section className="relative isolate overflow-hidden bg-navy">
        <Image
          src={images.kidsWaving}
          alt=""
          fill
          priority
          sizes="100vw"
          placeholder="blur"
          className="-z-20 object-cover object-center opacity-60"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-navy/70 to-navy" />
        <div className="container-page pt-16 pb-40 text-center lg:pt-20 lg:pb-48">
          <p className="eyebrow justify-center text-gold-light">
            {lang === "hi" ? "दान एवं सहयोग" : "Donate"}
          </p>
          <h1 className="mx-auto mt-4 max-w-3xl animate-rise text-[30px] leading-[38px] text-white sm:text-[42px] sm:leading-[52px] lg:text-[54px] lg:leading-[64px]">
            {lang === "hi" ? (
              <>
                आपका दान इसी माह किसी बच्चे, क्लिनिक या गाँव तक{" "}
                <span className="text-gold-light">पहुँचता है।</span>
              </>
            ) : (
              <>
                Your gift reaches a child, a clinic or a village{" "}
                <span className="text-gold-light">this month.</span>
              </>
            )}
          </h1>
          <p className="mx-auto mt-5 max-w-[56ch] text-base sm:text-lg text-white/80">
            {lang === "hi"
              ? "प्रत्येक पाई का हिसाब हमारी ऑडिटेड वार्षिक रिपोर्ट में दर्ज होता है। दान देने में सिर्फ दो मिनट लगते हैं।"
              : "Every rupee is reported in our audited annual statement. It takes about two minutes."}
          </p>
        </div>
      </section>

      <div className="bg-cream pb-20">
        <div className="container-page relative z-10 -mt-28 grid gap-8 sm:gap-10 lg:-mt-32 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-6">
              <TrustBadges />
            </div>
            <div className="rounded-3xl border border-rule bg-white p-6 shadow-[0_30px_80px_-40px_rgba(11,27,58,0.45)] sm:p-10">
              {/* The form reads ?programme=&amount= in the browser, so it renders inside Suspense. */}
              <Suspense fallback={<div className="h-[900px] animate-pulse rounded-2xl bg-pearl" aria-hidden="true" />}>
                <DonateForm />
              </Suspense>
            </div>
            <ul className="mt-6 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm">
              <li className="flex items-center gap-2">
                <LockIcon className="h-4 w-4 text-gold-dark" />
                {lang === "hi" ? "100% सुरक्षित भुगतान" : "Secure payment"}
              </li>
              <li className="flex items-center gap-2">
                <ReceiptIcon className="h-4 w-4 text-gold-dark" />
                {lang === "hi" ? "आधिकारिक 80G रसीद ईमेल पर" : "Official receipt by email"}
              </li>
              <li className="flex items-center gap-2">
                <ShieldIcon className="h-4 w-4 text-gold-dark" />
                {lang === "hi" ? "प्रतिवर्ष सीए द्वारा ऑडिटेड" : "Audited every year"}
              </li>
            </ul>
          </div>

          <aside className="space-y-6 lg:col-span-5 lg:pt-0">
            <CampaignCard compact />

            <div className="card p-5 sm:p-7">
              <h2 className="text-lg sm:text-xl font-bold text-navy">
                {lang === "hi" ? "दान के बाद क्या होता है" : "What happens next"}
              </h2>
              <ol className="mt-5 space-y-4">
                {steps.map((step, i) => (
                  <li key={step} className="flex gap-4 text-[15px] leading-6">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-xs font-semibold text-gold-light">
                      {i + 1}
                    </span>
                    <span className="text-body">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <figure className="rounded-3xl bg-navy p-5 sm:p-7 text-white">
              <QuoteIcon className="h-7 w-7 text-gold" />
              <blockquote className="mt-4 text-base sm:text-lg leading-7 sm:leading-8">
                {lang === "hi"
                  ? "यह संस्था सीधे गाँवों में रहकर निष्ठापूर्वक कार्य करती है। मुझे हर वर्ष इनके कार्यक्रमों की विस्तृत व स्पष्ट रिपोर्ट मिलती है।"
                  : donorQuote.quote}
              </blockquote>
              <figcaption className="mt-4 text-sm text-white/70">
                <strong className="text-white">{donorQuote.name}</strong> ·{" "}
                {lang === "hi" ? "नियमित दानकर्ता" : donorQuote.role}
              </figcaption>
            </figure>

            <div className="card p-5 sm:p-7 text-[15px] leading-6 sm:leading-7">
              <p>
                <strong className="text-navy">
                  {lang === "hi" ? "आधिकारिक मान्यता।" : "Official Acknowledgement."}
                </strong>{" "}
                {lang === "hi" ? (
                  <>
                    आयकर अधिनियम की धारा 12A ({site.registration.section12A}) एवं 80G के अंतर्गत पंजीकृत। प्रत्येक दान पर आधिकारिक दान रसीद प्रदान की जाती है।
                  </>
                ) : (
                  <>
                    Registered under Section 12A ({site.registration.section12A}). Every donation receives an official donation receipt and certificate. Cash donations above ₹2,000 are not eligible.
                  </>
                )}
              </p>
              {!site.registration.fcra && (
                <p className="mt-3">
                  {lang === "hi" ? (
                    <>हम केवल भारतीय नागरिकों से दान स्वीकार करते हैं। विदेशों से सहयोग हेतु <Link href="/contact" className="link font-semibold">संपर्क करें</Link>।</>
                  ) : (
                    <>We can accept donations only from Indian citizens. Living abroad? <Link href="/contact" className="link">Write to us</Link>.</>
                  )}
                </p>
              )}
              <p className="mt-3">
                {lang === "hi" ? "कोई प्रश्न है?" : "Questions?"}{" "}
                <a href={site.contact.phoneHref} className="link font-semibold">
                  {site.contact.phone}
                </a>
              </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
