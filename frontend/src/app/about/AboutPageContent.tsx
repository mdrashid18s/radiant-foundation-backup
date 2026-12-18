"use client";

import Image from "next/image";
import { site } from "@/config/site";
import { images } from "@/content/images";
import { impactStats, milestones, team } from "@/content/organisation";
import { Counter } from "@/components/Counter";
import { TiltCard } from "@/components/TiltCard";
import { Accent, CtaBand, PageHeader, Section, SectionHeading } from "@/components/ui";
import { useLanguage } from "@/context/LanguageContext";

export function AboutPageContent() {
  const { lang } = useLanguage();

  const valuesEn = [
    { title: "Local people, local leadership", text: "Nine out of ten field staff live in the villages they serve. Programmes are planned with the gram panchayat, not for it." },
    { title: "Measure what lasts", text: "We count children who pass Class 10, not enrolment forms. We count trees still alive after three years, not saplings on planting day." },
    { title: "Open books", text: "Audited accounts, annual reports and registrations are published every year. Any donor can ask how their money was spent." },
    { title: "Stay for the long term", text: "We have not left a village since 2014. Change in schooling, health and income takes years, and we plan for that." },
  ];

  const valuesHi = [
    { title: "स्थानीय लोग, स्थानीय नेतृत्व", text: "10 में से 9 फील्ड कार्यकर्ता उन्हीं गाँवों के निवासी हैं जहाँ वे सेवा करते हैं। कार्यक्रम ग्राम पंचायत के साथ मिलकर तय होते हैं।" },
    { title: "स्थायी परिणामों का मूल्यांकन", text: "हम सिर्फ दाखिला फॉर्म नहीं, कक्षा 10 उत्तीर्ण करने वाले बच्चों को गिनते हैं। हम केवल रोपे गए पौधे नहीं, 3 वर्ष बाद जीवित पेड़ों को मापते हैं।" },
    { title: "पारदर्शी बहीखाता", text: "ऑडिटेड वित्तीय खाते, वार्षिक रिपोर्ट और वैधानिक पंजीकरण हर साल सार्वजनिक किए जाते हैं। कोई भी दानकर्ता खर्च का विवरण देख सकता है।" },
    { title: "दीर्घकालिक उपस्थिति", text: "2014 से अब तक हमने एक भी गाँव नहीं छोड़ा। शिक्षा, स्वास्थ्य व आय में स्थायी बदलाव में समय लगता है और हम उसी के लिए प्रतिबद्ध हैं।" },
  ];

  const values = lang === "hi" ? valuesHi : valuesEn;

  const statsHi: Record<string, string> = {
    "Children in learning centres": "शिक्षण केंद्रों में नामांकित बच्चे",
    "Patients treated at free health camps": "निःशुल्क स्वास्थ्य शिविरों में लाभान्वित",
    "Women in self-help livelihood groups": "महिला स्वयं सहायता समूहों से जुड़ीं",
    "Saplings planted with 80%+ survival": "जीवित वृक्षारोपण (80%+ उत्तरजीविता)",
  };

  const milestonesHi: Record<string, string> = {
    "2014": "दरभंगा के बेनीपुर में 40 बच्चों के साथ पहले शाम के शिक्षण केंद्र की स्थापना।",
    "2016": "ग्रामीण परिवारों हेतु प्राथमिक स्वास्थ्य परीक्षण व मुफ्त दवा वितरण शिविरों की शुरुआत।",
    "2017": "महिलाओं के लिए सिलाई, हस्तकला व वित्तीय बचत समूहों का गठन।",
    "2019": "पर्यावरण संरक्षण हेतु गाँव-गाँव सघन वृक्षारोपण व हरित आजीविका अभियान।",
    "2022": "100 से अधिक गाँवों में उपस्थिति तथा धारा 12A, 80G व CSR-1 मान्यता प्राप्त।",
    "2025": "120 गाँवों तक विस्तार, 60+ स्थायी फील्ड कार्यकर्ता और 300+ सक्रिय स्वयंसेवक।",
  };

  return (
    <>
      <PageHeader
        eyebrow={lang === "hi" ? "हमारे बारे में" : "About us"}
        title={lang === "hi" ? "बारह वर्षों से उन्हीं गाँवों में निरंतर सेवा।" : "Twelve years in the same villages."}
        lead={lang === "hi" ? "दरभंगा, बिहार के 120 गाँवों में शिक्षा, स्वास्थ्य, आजीविका और पर्यावरण हेतु समर्पित।" : site.tagline}
        crumbs={[{ label: lang === "hi" ? "परिचय" : "About" }]}
        image={images.womenSaris}
        imageAlt="Women from partner villages at a community gathering"
      />

      <Section>
        <div className="grid items-center gap-10 sm:gap-14 lg:grid-cols-2 lg:gap-20">
          <div className="reveal">
            <SectionHeading
              eyebrow={lang === "hi" ? "हमारी कहानी" : "Our story"}
              title={
                lang === "hi" ? (
                  <>शुरुआत हुई एक <Accent>शाम की कक्षा</Accent> से।</>
                ) : (
                  <>It started with an <Accent>evening class.</Accent></>
                )
              }
            />
            <div className="mt-6 space-y-4 text-body leading-relaxed">
              {lang === "hi" ? (
                <>
                  <p>
                    वर्ष 2014 में श्री फैजल ने दरभंगा के सरकारी स्कूलों में 18 वर्षों के शिक्षण कार्य के बाद सेवानिवृत्ति ली। उन्होंने देखा कि कक्षा 8 के बाद कई होनहार बच्चे आर्थिक तंगी के कारण पढ़ाई छोड़ देते हैं। इसलिए उन्होंने बेनीपुर में एक किराए के कमरे में 40 बच्चों और एक ब्लैकबोर्ड के साथ शाम की कक्षा शुरू की।
                  </p>
                  <p>
                    जो माताएं अपने बच्चों को लेने आती थीं, वे रोजगार और नजदीकी चिकित्सा सुविधाओं के बारे में चर्चा करने लगीं। इसके परिणामस्वरूप 2016 में स्वास्थ्य शिविर और 2017 में महिला स्वयं सहायता समूह शुरू हुए। 2019 में जब महिलाओं ने घर के पास आजीविका मांगी, तब वृक्षारोपण कार्यक्रम शुरू किया गया।
                  </p>
                  <p>
                    आज रेडिएंट फाउंडेशन 120 गाँवों में 60 फील्ड कार्यकर्ताओं और 300 से अधिक स्वयंसेवकों के साथ कार्यरत है। विचार आज भी वही है: एक जगह टिकना, लोगों को सुनना और स्थायी परिणाम मापना।
                  </p>
                </>
              ) : (
                <>
                  <p>
                    In 2014 Mr. Faishal retired after 18 years of teaching in government schools in Darbhanga. He had watched too many bright
                    children leave school by Class 8. So he opened an evening class in a rented room in Benipur, with forty children and one
                    blackboard.
                  </p>
                  <p>
                    Mothers who came to collect their children began asking about work, and about the nearest doctor. The health camps started in
                    2016 and the women&apos;s groups in 2017. The tree-planting programme started in 2019, when those groups asked for paid work near home.
                  </p>
                  <p>
                    Today Radiant works in 120 villages with 60 field staff and more than 300 volunteers. It still runs on the same idea: stay in one
                    place, listen, and count what lasts.
                  </p>
                </>
              )}
            </div>
          </div>
          <div className="reveal grid grid-cols-2 gap-4">
            <div className="relative mt-8 sm:mt-12 aspect-[3/4] overflow-hidden rounded-3xl">
              <Image src={images.education3} alt="Boys in school uniform at a learning centre" fill sizes="25vw" placeholder="blur" className="object-cover" />
            </div>
            <div className="relative aspect-[3/4] overflow-hidden rounded-3xl">
              <Image src={images.storySunita} alt="A smiling elderly woman in a patterned headscarf" fill sizes="25vw" placeholder="blur" className="object-cover" />
            </div>
          </div>
        </div>
      </Section>

      <section className="bg-navy">
        <dl className="container-page grid grid-cols-2 gap-x-4 gap-y-8 py-12 sm:gap-y-10 sm:py-16 lg:grid-cols-4">
          {impactStats.map((s) => (
            <div key={s.label} className="text-center">
              <dd className="text-3xl text-gold-light sm:text-4xl lg:text-5xl">
                <Counter value={s.value} suffix={s.suffix} />
              </dd>
              <dt className="mt-2 text-sm text-white/70">
                {lang === "hi" ? (statsHi[s.label] || s.label) : s.label}
              </dt>
            </div>
          ))}
        </dl>
      </section>

      <Section tone="cream">
        <div className="grid gap-8 sm:gap-12 lg:grid-cols-2">
          <div className="reveal rounded-3xl bg-white p-6 sm:p-10 shadow-sm border border-rule/50">
            <p className="eyebrow">{lang === "hi" ? "दृष्टिकोण (Vision)" : "Vision"}</p>
            <p className="mt-4 text-lg leading-7 sm:text-2xl sm:leading-10 text-navy font-semibold">
              {lang === "hi"
                ? "एक ऐसा गाँव जहाँ हर बच्चा स्कूल पूरा करे, हर परिवार को डॉक्टर सुलभ हो, और हर महिला अपनी आय स्वयं अर्जित करे।"
                : "A village where every child finishes school, every family can see a doctor, and every woman earns her own income."}
            </p>
          </div>
          <div className="reveal rounded-3xl bg-white p-6 sm:p-10 shadow-sm border border-rule/50">
            <p className="eyebrow">{lang === "hi" ? "लक्ष्य (Mission)" : "Mission"}</p>
            <p className="mt-4 text-lg leading-7 sm:text-2xl sm:leading-10 text-navy font-semibold">
              {lang === "hi"
                ? "दरभंगा, बिहार के ग्रामीण समुदायों के साथ शिक्षा, स्वास्थ्य, आजीविका और पर्यावरण पर कार्य करना तथा परिणामों को पूरी पारदर्शिता से प्रस्तुत करना।"
                : "To work alongside rural communities in Darbhanga, Bihar on education, health, livelihoods and the environment, and to report the results openly."}
            </p>
          </div>
        </div>
      </Section>

      <Section>
        <SectionHeading
          eyebrow={lang === "hi" ? "हमारे मूल्य" : "What we hold to"}
          title={
            lang === "hi" ? (
              <>चार मूल <Accent>सिद्धांत।</Accent></>
            ) : (
              <>Four <Accent>principles.</Accent></>
            )
          }
        />
        <div className="mt-8 sm:mt-12 grid gap-8 sm:grid-cols-2">
          {values.map((v, i) => (
            <div key={v.title} className="reveal flex gap-6 border-t border-rule pt-6">
              <span className="text-3xl sm:text-4xl text-gold font-bold">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-lg sm:text-[22px] font-bold text-navy">{v.title}</h3>
                <p className="mt-2 text-body leading-relaxed">{v.text}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="pearl">
        <SectionHeading
          eyebrow={lang === "hi" ? "विकास यात्रा" : "Milestones"}
          title={
            lang === "hi" ? (
              <>एक कमरे से <Accent>120 गाँवों तक।</Accent></>
            ) : (
              <>From one room to <Accent>120 villages.</Accent></>
            )
          }
        />
        <ol className="relative mt-8 sm:mt-14 space-y-10 border-l border-gold/40 pl-8 lg:ml-4">
          {milestones.map((m) => (
            <li key={m.year} className="reveal relative">
              <span className="absolute top-2 -left-[39px] h-3.5 w-3.5 rounded-full border-2 border-gold bg-white" aria-hidden="true" />
              <p className="text-xl sm:text-2xl font-bold text-gold-dark">{m.year}</p>
              <p className="mt-1 max-w-[60ch] text-navy">
                {lang === "hi" ? (milestonesHi[m.year] || m.text) : m.text}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section>
        <SectionHeading
          eyebrow={lang === "hi" ? "हमारा नेतृत्व" : "People"}
          title={
            lang === "hi" ? (
              <>ट्रस्टी एवं <Accent>कार्यकारी टीम।</Accent></>
            ) : (
              <>Trustees and <Accent>team.</Accent></>
            )
          }
        />
        <ul className="mt-8 sm:mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((m) => (
            <li key={m.name} className="reveal">
              <TiltCard className="h-full rounded-3xl">
                <div className="card card-hover group h-full p-5 sm:p-7">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-navy text-lg sm:text-xl text-gold-light transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
                    {m.name.replace(/^(Dr|Mr|Mrs|Ms). /, "").split(" ").map((w) => w[0]).join("")}
                  </span>
                  <h3 className="mt-5 text-lg sm:text-[22px] font-bold text-navy">{m.name}</h3>
                  <p className="text-sm font-semibold text-gold-dark">{m.role}</p>
                  <p className="mt-3 text-[15px] leading-6 sm:leading-7 text-body">{m.bio}</p>
                </div>
              </TiltCard>
            </li>
          ))}
        </ul>
      </Section>

      <CtaBand />
    </>
  );
}
