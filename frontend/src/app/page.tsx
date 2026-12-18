"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { ngoApi, type GiftPayItem, type ProgramItem, type TestimonialItem } from "@/lib/api-sdk";
import { images } from "@/content/images";
import { programmes, type Programme } from "@/content/programmes";
import { getProgrammeHref, mapApiProgrammeToProgramme } from "@/lib/programmes-live";
import { faqs, impactStats, spending, testimonials } from "@/content/organisation";
import { formatINR } from "@/lib/donation";
import { stashDonationPreset } from "@/lib/completed-donation";
import { CampaignCard } from "@/components/CampaignCard";
import { Counter } from "@/components/Counter";
import { Faq } from "@/components/Faq";
import { TiltCard } from "@/components/TiltCard";
import { TestimonialCarousel } from "@/components/TestimonialCarousel";
import { Accent, CtaBand, Section, SectionHeading } from "@/components/ui";
import { ArrowIcon, ChartIcon, HeartIcon, QuoteIcon, ReceiptIcon, ShieldIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";
import { TrustBadges } from "@/components/TrustBadges";
import { TrusteePostcard } from "@/components/TrusteePostcard";
import { VideoModal } from "@/components/VideoModal";
import { GalleryLightbox } from "@/components/GalleryLightbox";

const fallbackGiftLadder: GiftPayItem[] = [
  { id: 1, amount: 500, covers: "Medicines for one diabetic patient for a month", covers_hi: "एक मधुमेह रोगी के लिए एक महीने की दवाइयाँ", programme_slug: "health", status: "active", sort_order: 1 },
  { id: 2, amount: 2500, covers: "A complete school kit: uniform, shoes, bag and books", covers_hi: "एक बच्चे की पूरी स्कूल किट: यूनिफॉर्म, जूते, बैग और किताबें", programme_slug: "education", status: "active", sort_order: 2 },
  { id: 3, amount: 6000, covers: "One child's school fees and learning-centre place for a year", covers_hi: "एक बच्चे की पूरे साल की स्कूल फीस और शिक्षण केंद्र सहायता", programme_slug: "education", status: "active", sort_order: 3 },
  { id: 4, amount: 9500, covers: "A sewing machine for a woman starting her own work", covers_hi: "अपना काम शुरू करने वाली एक महिला के लिए सिलाई मशीन", programme_slug: "livelihoods", status: "active", sort_order: 4 },
];

const credentials = ["Trust certified", "12A registered", "CSR-1 registered", "NGO Darpan listed", "Audited every year"];

export default function HomePage() {
  const { lang, t } = useLanguage();
  const featuredStory = programmes[0];
  const [liveProgrammes, setLiveProgrammes] = useState<Programme[]>(programmes);
  const [giftCards, setGiftCards] = useState<GiftPayItem[]>(fallbackGiftLadder);
  const [liveTestimonials, setLiveTestimonials] = useState<TestimonialItem[] | null>(null);

  useEffect(() => {
    let mounted = true;
    ngoApi.programs
      .handle({ action: "list", filters: { status: "active" } })
      .then((res) => {
        if (mounted && res.success && Array.isArray(res.data) && res.data.length > 0) {
          setLiveProgrammes((res.data as ProgramItem[]).map(mapApiProgrammeToProgramme));
        }
      })
      .catch(() => {});
    ngoApi.giftPays
      .getPublic()
      .then((res) => {
        if (mounted && res.success && Array.isArray(res.data)) {
          setGiftCards(res.data);
        }
      })
      .catch(() => {});
    ngoApi.testimonials
      .getPublic()
      .then((res) => {
        if (mounted && res.success && Array.isArray(res.data)) {
          setLiveTestimonials(res.data);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <>
      {/* 1 · Hero */}
      <section className="relative isolate overflow-hidden bg-navy">
        <Image
          src={images.hero}
          alt="Children sitting together in a school courtyard in Bihar"
          fill
          priority
          sizes="100vw"
          placeholder="blur"
          className="-z-20 animate-kenburns object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-navy via-navy/80 to-navy/20" />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-navy/70 to-transparent" />

        <div className="container-page pt-12 pb-32 sm:pt-20 lg:pt-28 lg:pb-56">
          <div className="max-w-2xl animate-rise">
            <p className="eyebrow text-gold-light text-[11px] sm:text-xs">{t.heroEyebrow}</p>
            <h1 className="mt-3 sm:mt-4 text-[26px] leading-[34px] xs:text-[30px] xs:leading-[38px] text-white sm:text-[42px] sm:leading-[50px] lg:text-[52px] lg:leading-[60px]">
              {lang === "hi" ? t.heroTitle1 : "Every child in school. Every village"}{" "}
              <span className="text-gold-light">{lang === "hi" ? t.heroTitleHighlight : "within reach"}</span>{" "}
              {lang === "hi" ? t.heroTitle2 : "of care."}
            </h1>
            <p className="mt-3.5 sm:mt-5 max-w-[52ch] text-sm sm:text-base lg:text-lg text-white/80">{t.heroTagline}</p>
            <div className="mt-5 sm:mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
              <Link href="/donate" className="btn-primary py-2.5 px-6 text-sm sm:text-[15px] sm:py-3 sm:px-7 font-bold whitespace-nowrap shadow-lg ring-2 ring-gold/30 shrink-0">
                <HeartIcon className="h-4 w-4 animate-pulse text-navy shrink-0" />
                <span className="whitespace-nowrap">{t.donateNow}</span>
              </Link>
              <Link href="/programmes" className="btn-ghost-light py-2.5 px-6 text-sm sm:text-[15px] sm:py-3 sm:px-7 font-semibold whitespace-nowrap shrink-0 group">
                <span className="whitespace-nowrap">{t.seeOurWork}</span>
                <ArrowIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </div>
            <ul className="mt-5 sm:mt-8 flex flex-wrap gap-x-4 gap-y-2 text-xs sm:text-[13px] text-white/70">
              {credentials.map((c) => (
                <li key={c} className="flex items-center gap-1.5">
                  <ShieldIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-gold-light shrink-0" /> <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 2 · Impact counters, overlapping the hero */}
      <div className="container-page relative z-10 -mt-20 sm:-mt-24 lg:-mt-28">
        <dl className="grid grid-cols-2 overflow-hidden rounded-2xl sm:rounded-3xl border border-rule bg-white shadow-[0_24px_60px_-30px_rgba(11,27,58,0.35)] lg:grid-cols-4">
          {impactStats.map((s, i) => (
            <div key={s.label} className={`p-4 xs:p-5 sm:p-8 ${i % 2 ? "border-l border-rule" : ""} ${i > 1 ? "border-t border-rule lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
              <dd className="text-2xl xs:text-3xl sm:text-4xl lg:text-5xl font-semibold text-navy">
                <Counter value={s.value} suffix={s.suffix} />
              </dd>
              <dt className="mt-1 sm:mt-2 text-xs xs:text-sm sm:text-[15px] text-body">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>

      {/* Trust & 80G Tax Exemption Banner */}
      <div className="container-page mt-6 sm:mt-10">
        <TrustBadges />
      </div>

      {/* 3 · Who we are */}
      <Section>
        <div className="grid items-center gap-10 sm:gap-14 lg:grid-cols-2 lg:gap-20">
          <div className="reveal relative">
            <div className="relative aspect-[4/5] w-4/5 overflow-hidden rounded-2xl sm:rounded-3xl">
              <Image src={images.womenGroup} alt="Women and children from a partner village smiling together" fill sizes="(min-width: 1024px) 40vw, 80vw" placeholder="blur" className="object-cover" />
            </div>
            <div className="absolute right-0 bottom-[-6%] sm:bottom-[-10%] aspect-square w-1/2 overflow-hidden rounded-2xl sm:rounded-3xl border-4 sm:border-8 border-white shadow-lg">
              <Image src={images.girlPink} alt="A smiling girl from one of our learning centres" fill sizes="(min-width: 1024px) 20vw, 50vw" placeholder="blur" className="object-cover" />
            </div>
            <div className="absolute top-4 sm:top-8 left-2 sm:-left-6 rounded-2xl sm:rounded-3xl bg-navy px-3.5 py-2.5 sm:px-5 sm:py-4 text-white shadow-xl">
              <p className="text-lg xs:text-xl sm:text-3xl text-gold-light font-bold">12 yrs</p>
              <p className="text-[10px] sm:text-xs tracking-wider uppercase text-white/80">in the same villages</p>
            </div>
          </div>
          <div className="reveal pt-8 sm:pt-10 lg:pt-0">
            <SectionHeading eyebrow={t.whoWeAreEyebrow} title={<>{t.whoWeAreTitle}</>} />
            <p className="mt-6">
              {lang === "hi"
                ? "2014 में, सेवानिवृत्त शिक्षक श्री फैसल ने बेनीपुर में उन बच्चों के लिए एक शाम की कक्षा शुरू की जो पढ़ाई में पीछे छूट रहे थे। परिवारों ने और सहयोग माँगा। आज हम 120 गाँवों में शिक्षा, स्वास्थ्य, महिला स्वावलंबन और वृक्षारोपण का कार्य कर रहे हैं।"
                : "In 2014, Mr. Faishal, a retired government school teacher, opened an evening class in Benipur for children who were falling behind. The families asked for more. Today Radiant runs schools support, health camps, women's groups and tree planting in 120 villages."}
            </p>
            <p className="mt-4">
              {lang === "hi"
                ? "हमारा ज़मीनी दल उन्हीं गाँवों से है जिनकी वे सेवा करते हैं। हर कार्यक्रम ग्राम पंचायत के साथ मिलकर तय होता है और पाई-पाई का हिसाब ऑडिटेड रिपोर्ट में जनता के समक्ष रखा जाता है।"
                : "Our field staff come from the villages they serve. Every programme is planned with the gram panchayat. Every rupee is reported in an audited annual statement that anyone can read."}
            </p>
            <div className="mt-6 sm:mt-8 flex flex-wrap items-center gap-4 border-t border-rule pt-6">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cream text-base sm:text-lg text-navy">F</span>
              <div>
                <p className="text-base sm:text-lg text-navy">Mr. Faishal</p>
                <p className="text-sm">Founder & Managing Trustee</p>
              </div>
              <div className="sm:ml-auto flex items-center gap-3">
                <VideoModal />
                <Link href="/about" className="link hidden md:inline">{t.ourStoryLink}</Link>
              </div>
            </div>
          </div>
        </div>
      </Section>

      {/* 4 · Programmes */}
      <Section tone="cream">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading eyebrow={t.programmesEyebrow} title={<>{t.programmesTitle} <Accent>{t.programmesTitleHighlight}</Accent></>} />
          <Link href="/programmes" className="link reveal shrink-0">{t.allProgrammesLink}</Link>
        </div>
        <ul className="mt-8 sm:mt-14 grid gap-6 sm:grid-cols-2">
          {liveProgrammes.map((p) => {
            const hiProg = lang === "hi" ? {
              education: { title: "शिक्षा अभियान", tagline: "हर बच्चे को स्कूल और गुणवत्तापूर्ण शिक्षा से जोड़ना।", where: "बेनीपुर व बहादुरपुर प्रखंड" },
              health: { title: "स्वास्थ्य सेवा", tagline: "गाँव-गाँव तक प्राथमिक चिकित्सा शिविर व नियमित जांच।", where: "8 प्रखंडों के 120 गाँव" },
              livelihoods: { title: "महिला स्वावलंबन", tagline: "हुनर, सिलाई प्रशिक्षण और आजीविका के साधन।", where: "दरभंगा व मधुबनी क्षेत्र" },
              environment: { title: "पर्यावरण संरक्षण", tagline: "सामुदायिक पौधरोपण और हरित बिहार की पहल।", where: "कमला नदी तटवर्ती गाँव" },
            }[p.slug] : null;

            return (
              <li key={p.slug} className="reveal">
                <TiltCard className="rounded-3xl" max={6}><Link href={getProgrammeHref(p.slug)} className="img-zoom group relative block aspect-[4/3] overflow-hidden rounded-3xl bg-navy shadow-[0_20px_50px_-25px_rgba(11,27,58,0.5)] transition-shadow duration-300 hover:shadow-[0_40px_80px_-30px_rgba(11,27,58,0.7)] sm:aspect-[5/4] lg:aspect-[16/11]">
                  <Image src={p.image} alt={p.imageAlt} fill sizes="(min-width: 640px) 50vw, 100vw" placeholder={typeof p.image === "string" ? "empty" : "blur"} className="object-cover opacity-90" />
                  <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
                    <p className="text-[11px] font-semibold tracking-[0.18em] sm:text-xs sm:tracking-[0.2em] text-gold-light uppercase">{hiProg?.where || p.where}</p>
                    <h3 className="mt-2 text-2xl leading-8 text-white sm:text-[28px] sm:leading-9 lg:text-[32px]">{hiProg?.title || p.title}</h3>
                    <p className="mt-1 max-w-md text-sm leading-6 sm:mt-2 sm:text-[15px] text-white/80">{hiProg?.tagline || p.tagline}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] leading-6 sm:mt-5 sm:text-sm text-white">
                      {p.facts.slice(0, 2).map((f) => (
                        <span key={f.label}>
                          <strong className="text-lg sm:text-xl text-gold-light">{f.prefix}{f.value.toLocaleString("en-IN")}{f.suffix}</strong>{" "}
                          <span className="text-white/70">{lang === "hi" ? (f.label.includes("Children") ? "नामांकित बच्चे" : f.label.includes("centres") ? "अध्ययन केंद्र" : f.label.includes("pass") ? "उत्तीर्ण प्रतिशत" : f.label) : f.label.toLowerCase()}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                  <span className="absolute top-6 right-6 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-colors group-hover:bg-gold group-hover:text-navy">
                    <ArrowIcon />
                  </span>
                </Link></TiltCard>
              </li>
            );
          })}
        </ul>
      </Section>

      {/* 5 · Live campaign */}
      <Section>
        <div className="grid items-center gap-10 sm:gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading
              eyebrow={t.campaignEyebrow}
              title={<>{lang === "hi" ? "500 बच्चे।" : "500 children."} <Accent>{lang === "hi" ? "नया शैक्षणिक सत्र।" : "One new school year."}</Accent></>}
              lead={t.campaignLead}
            />
            <ul className="reveal mt-6 sm:mt-8 space-y-3 text-[15px]">
              {[
                [t.campaignItemUniform, 1200],
                [t.campaignItemBag, 650],
                [t.campaignItemBooks, 650],
              ].map(([item, cost]) => (
                <li key={item as string} className="flex justify-between border-b border-rule pb-3">
                  <span>{item}</span>
                  <span className="font-medium text-navy">{formatINR(cost as number)}</span>
                </li>
              ))}
              <li className="flex justify-between font-semibold text-navy">
                <span>{t.campaignItemKitTotal}</span>
                <span>{formatINR(2500)}</span>
              </li>
            </ul>
          </div>
          <div className="reveal lg:col-span-6 lg:col-start-7">
            <CampaignCard />
          </div>
        </div>
      </Section>

      {/* 6 · Featured story */}
      <section className="bg-navy">
        <div className="grid lg:grid-cols-2">
          <div className="relative aspect-[4/3] lg:aspect-auto lg:min-h-[560px]">
            <Image src={images.storyAnjali} alt="Anjali, a Class 10 student, in her school uniform" fill sizes="(min-width: 1024px) 50vw, 100vw" placeholder="blur" className="object-cover object-top" />
          </div>
          <div className="reveal flex flex-col justify-center px-6 py-16 sm:px-12 lg:px-20">
            <QuoteIcon className="h-10 w-10 text-gold" />
            <blockquote className="mt-6 text-xl leading-8 text-white sm:text-2xl sm:leading-10 lg:text-[30px] lg:leading-[44px]">
              {lang === "hi"
                ? "“मेरे पिता कक्षा 8 के बाद मेरी पढ़ाई बंद कराना चाहते थे। हमारे सेंटर के शिक्षक ने दो बार घर आकर उनसे बात की। आज मैं 10वीं में हूँ और आगे चलकर नर्स बनना चाहती हूँ।”"
                : featuredStory.story.quote}
            </blockquote>
            <p className="mt-6 sm:mt-8 text-white">
              <strong className="font-semibold">{lang === "hi" ? "अंजलि, 15 वर्ष" : featuredStory.story.name}</strong>
              <span className="text-white/60"> · {lang === "hi" ? "बेनीपुर, दरभंगा" : featuredStory.story.place}</span>
            </p>
            <Link href="/programmes/education" className="mt-6 sm:mt-8 font-medium text-gold-light underline-offset-4 hover:underline">
              {t.storyLink}
            </Link>
          </div>
        </div>
      </section>

      {/* 7 · What your gift does */}
      <Section tone="cream">
        <SectionHeading align="center" eyebrow={t.giftLadderEyebrow} title={<>{t.giftLadderTitle} <Accent>{t.giftLadderTitleHighlight}</Accent></>} lead={t.giftLadderLead} />
        <ul className="mt-8 sm:mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {giftCards.map((g) => {
            const coversText = lang === "hi"
              ? (g.covers_hi || ({
                  500: "एक मधुमेह रोगी के लिए एक महीने की दवाइयाँ",
                  2500: "एक बच्चे की पूरी स्कूल किट: यूनिफॉर्म, जूते, बैग और किताबें",
                  6000: "एक बच्चे की पूरे साल की स्कूल फीस और शिक्षण केंद्र सहायता",
                  9500: "अपना काम शुरू करने वाली एक महिला के लिए सिलाई मशीन",
                } as Record<number, string>)[g.amount] || g.covers)
              : g.covers;

            return (
              <li key={g.id || `${g.amount}-${g.programme_slug}`} className="reveal is-visible">
                <TiltCard className="h-full rounded-3xl"><Link
                  href={`/donate?programme=${encodeURIComponent(g.programme_slug)}`}
                  onClick={() => stashDonationPreset(g.amount)}
                  className="group flex h-full flex-col card card-hover p-5 sm:p-7"
                >
                  <span className="text-3xl text-navy sm:text-4xl">{formatINR(g.amount)}</span>
                  <span className="mt-4 flex-1 text-[15px] leading-6 sm:leading-7">{coversText}</span>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-gold-dark">
                    {t.giftLadderGiveThis} <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </Link></TiltCard>
              </li>
            );
          })}
        </ul>
      </Section>

      {/* 8 · Where the money goes */}
      <Section>
        <div className="grid gap-10 sm:gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <SectionHeading eyebrow={t.transparencyEyebrow} title={<>{lang === "hi" ? "हर " : "Where every "}<Accent>₹100</Accent>{lang === "hi" ? " कहाँ खर्च होते हैं।" : " goes."}</>} lead={t.transparencyLead} />
            <dl className="reveal mt-6 sm:mt-10 space-y-7">
              {spending.split.map((s) => {
                const label = lang === "hi" ? (s.label === "Programmes" ? t.transparencyProgramsLabel : s.label === "Fundraising" ? t.transparencyFundraisingLabel : t.transparencyAdminLabel) : s.label;
                const note = lang === "hi" ? (s.label === "Programmes" ? "शिक्षक, डॉक्टर, दवाएं, प्रशिक्षण व सामग्री" : s.label === "Fundraising" ? "दाता संचार और पेमेंट गेटवे शुल्क" : "वैधानिक ऑडिट, अनुपालन और कार्यालय संचालन") : s.note;

                return (
                  <div key={s.label}>
                    <div className="flex items-baseline justify-between">
                      <dt className="font-medium text-navy">{label}</dt>
                      <dd className="text-xl sm:text-2xl text-navy">₹{s.share}</dd>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-pearl" aria-hidden="true">
                      <div className={`h-full rounded-full ${s.label === "Programmes" ? "bg-gold" : "bg-navy/70"}`} style={{ width: `${s.share}%` }} />
                    </div>
                    <p className="mt-1.5 text-sm">{note}</p>
                  </div>
                );
              })}
            </dl>
          </div>
          <div className="reveal grid content-center gap-5 sm:grid-cols-2">
            {[
              { Icon: ShieldIcon, title: t.transparencyFeature1Title, text: t.transparencyFeature1Desc },
              { Icon: ReceiptIcon, title: t.transparencyFeature2Title, text: t.transparencyFeature2Desc },
              { Icon: ChartIcon, title: t.transparencyFeature3Title, text: t.transparencyFeature3Desc },
              { Icon: HeartIcon, title: t.transparencyFeature4Title, text: t.transparencyFeature4Desc },
            ].map(({ Icon, title, text }) => (
              <div key={title} className="card card-hover group p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-cream text-gold-dark transition-all duration-300 group-hover:scale-110 group-hover:bg-gold group-hover:text-navy"><Icon className="h-5 w-5" /></span>
                <h3 className="mt-4 text-lg sm:text-xl">{title}</h3>
                <p className="mt-2 text-[15px] leading-6 sm:leading-7">{text}</p>
              </div>
            ))}
            <Link href="/transparency" className="link sm:col-span-2">{t.transparencyReportsLink}</Link>
          </div>
        </div>
      </Section>

      {/* Trustees and address, as a postcard */}
      <TrusteePostcard />

      {/* 9 · Ground Impact Gallery with Lightbox */}
      <Section>
        <SectionHeading
          align="center"
          eyebrow={t.galleryEyebrow}
          title={<>{t.galleryTitle}</>}
          lead={t.galleryLead}
        />
        <div className="mt-8 sm:mt-12">
          <GalleryLightbox />
        </div>
      </Section>

      {/* 10 · Get involved */}
      <Section>
        <SectionHeading eyebrow={t.getInvolvedEyebrow} title={<>{t.getInvolvedTitle} <Accent>{t.getInvolvedTitleHighlight}</Accent></>} />
        <div className="mt-8 sm:mt-14 grid gap-6 md:grid-cols-3">
          {[
            { title: t.getInvolvedVolunteerTitle, text: t.getInvolvedVolunteerDesc, href: "/get-involved#volunteer", img: images.education2, alt: "Children at desks in a learning centre" },
            { title: t.getInvolvedCsrTitle, text: t.getInvolvedCsrDesc, href: "/get-involved#csr", img: images.livelihoods2, alt: "A woman at work in a tailoring unit" },
            { title: t.getInvolvedFundraiseTitle, text: t.getInvolvedFundraiseDesc, href: "/get-involved#fundraise", img: images.environment3, alt: "Women's group working in a plantation" },
          ].map((c) => (
            <TiltCard key={c.title} className="reveal rounded-3xl"><Link href={c.href} className="img-zoom card card-hover group block overflow-hidden">
              <div className="relative aspect-[16/10] overflow-hidden">
                <Image src={c.img} alt={c.alt} fill sizes="(min-width: 768px) 33vw, 100vw" placeholder="blur" className="object-cover" />
              </div>
              <div className="p-5 sm:p-7">
                <h3 className="text-xl sm:text-2xl">{c.title}</h3>
                <p className="mt-2 text-[15px] leading-6 sm:leading-7">{c.text}</p>
                <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-gold-dark">
                  {t.getInvolvedFindOutHow} <ArrowIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link></TiltCard>
          ))}
        </div>
      </Section>

      {/* 11 · Testimonials */}
      <Section tone="navy">
        <SectionHeading inverted align="center" eyebrow={t.testimonialsEyebrow} title={<>{t.testimonialsTitle} <span className="text-gold-light">{t.testimonialsTitleHighlight}</span></>} />
        <TestimonialCarousel
          items={
            liveTestimonials !== null
              ? liveTestimonials.map((item) => ({
                  quote: lang === "hi" && item.quote_hi ? item.quote_hi : item.quote,
                  name: lang === "hi" && item.name_hi ? item.name_hi : item.name,
                  role: lang === "hi" && item.role_hi ? item.role_hi : item.role,
                }))
              : lang === "hi"
                ? [
                    {
                      quote: "मुझे हर तीन महीने में उस सेंटर की वास्तविक तस्वीरों और प्रगति रिपोर्ट के साथ अपडेट मिलता है जिसे मेरा दान समर्थित करता है। इसीलिए मैं हर साल दान देती हूँ।",
                      name: "प्रिया नायर",
                      role: "दाता (2021 से)",
                    },
                    {
                      quote: "जिन भी संस्थाओं को हमने CSR फंड दिया, उनमें इनकी यूटिलाइज़ेशन रिपोर्ट सबसे पारदर्शी और सटीक थी। एक-एक रुपये का गाँव स्तर तक हिसाब था।",
                      name: "CSR प्रमुख",
                      role: "विनिर्माण उद्योग, पटना",
                    },
                    {
                      quote: "मैं हर शनिवार को बेनीपुर सेंटर पर बच्चों को अंग्रेज़ी पढ़ाता हूँ। बच्चे बहुत होनहार हैं और संस्था स्वयंसेवकों का परिवार की तरह सम्मान करती है।",
                      name: "करण मल्होत्रा",
                      role: "स्वयंसेवक शिक्षक",
                    },
                    {
                      quote: "मैं साल में दो बार इनके नेत्र शिविरों में सेवा देती हूँ। ज़मीनी टीम व्यवस्था इतनी सुव्यवस्थित रखती है कि एक दिन में 150 मरीज़ों की जांच बिना धूप में खड़े हुए हो जाती है।",
                      name: "डॉ. शालिनी वर्मा",
                      role: "नेत्र रोग विशेषज्ञ, वॉलंटियर डॉक्टर",
                    },
                    {
                      quote: "हमने अपने ऑफिस में दीवाली पर फंड जुटाकर 60 बच्चों के स्कूल किट स्पॉन्सर किए। दो महीने बाद बच्चों की नई यूनिफॉर्म में मुस्कुराती तस्वीरें मिलीं।",
                      name: "अंकित शर्मा",
                      role: "वर्कप्लेस फंडरेज़र, गुरुग्राम",
                    },
                    {
                      quote: "मेरी दान रसीद एक हफ़्ते में आ गई और जब मैंने ऑडिट रिपोर्ट माँगी, उसी दिन मुझे पूरी बैलेंस शीट भेज दी गई। ऐसी पारदर्शिता दुर्लभ है।",
                      name: "सुनील गुप्ता",
                      role: "दाता (2019 से)",
                    },
                  ]
                : testimonials
          }
        />
      </Section>

      {/* 12 · FAQ */}
      <Section tone="cream">
        <div className="grid gap-8 sm:gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <SectionHeading eyebrow={t.faqEyebrow} title={<>{t.faqTitle} <Accent>{t.faqTitleHighlight}</Accent></>} />
            <p className="reveal mt-5">
              {t.faqContactPrompt} <a href={site.contact.phoneHref} className="link">{site.contact.phone}</a> {t.faqWriteToUs} (
              <Link href="/contact" className="link">{lang === "hi" ? "संपर्क फॉर्म" : "contact form"}</Link>).
            </p>
          </div>
          <div className="reveal lg:col-span-8">
            <Faq items={lang === "hi" ? [
              {
                q: "क्या मुझे दान देने पर आधिकारिक रसीद और 80G कर छूट मिलेगी?",
                a: "हाँ। रेडिएंट फाउंडेशन प्रत्येक योगदान के लिए आधिकारिक रसीद प्रदान करता है। आपके दान के 7 कार्यदिवसों के भीतर 80G टैक्स छूट रसीद ईमेल पर भेज दी जाती है, और आप इसे अपने डोनर अकाउंट से भी डाउनलोड कर सकते हैं।",
              },
              {
                q: "क्या मैं चुन सकता हूँ कि मेरा दान किस कार्यक्रम में इस्तेमाल हो?",
                a: "हाँ। दान फॉर्म पर अपनी पसंद का कार्यक्रम (शिक्षा, स्वास्थ्य, आजीविका आदि) चुनें, आपका पूरा दान केवल उसी कार्यक्रम के लिए उपयोग किया जाएगा।",
              },
              {
                q: "क्या भारत के बाहर से भी दान दिया जा सकता है?",
                a: "वर्तमान में हमारे पास FCRA पंजीकरण नहीं है, इसलिए हम केवल भारतीय नागरिकों और भारतीय बैंक खातों (NRI सहित) से ही दान स्वीकार कर सकते हैं।",
              },
              {
                q: "क्या सामग्री (वस्तुओं) के रूप में दान स्वीकार किया जाता है?",
                a: "हम नई किताबें, स्टेशनरी और स्कूल बैग सहर्ष स्वीकार करते हैं। भेजने से पहले कृपया हमसे संपर्क करें ताकि आवश्यकतानुसार सामग्री ली जा सके।",
              },
            ] : faqs} />
          </div>
        </div>
      </Section>

      <CtaBand />
    </>
  );
}
