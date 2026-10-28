"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { images } from "@/content/images";
import { programmes } from "@/content/programmes";
import { Counter } from "@/components/Counter";
import { CtaBand, PageHeader, Section } from "@/components/ui";
import { ArrowIcon, PinIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";
import { ngoApi } from "@/lib/api-sdk";

export function ProgrammesPageContent() {
  const { lang } = useLanguage();
  const [liveProgrammes, setLiveProgrammes] = useState<any[]>(programmes);

  useEffect(() => {
    ngoApi.programs
      .handle({ action: "list", filters: { status: "active" } })
      .then((res: any) => {
        if (res.success && res.data && res.data.length > 0) {
          const mapped = res.data.map((p: any) => {
            const localMatch = programmes.find((lp) => lp.slug === p.slug);
            return {
              slug: p.slug,
              title: p.title,
              tagline: p.tagline,
              summary: p.summary,
              problem: p.problem || localMatch?.problem || "",
              approach: p.approach || localMatch?.approach || [],
              where: p.where_location || localMatch?.where || "",
              since: p.since_year || localMatch?.since || "",
              image: localMatch?.image || images[p.image as keyof typeof images] || images.education,
              imageAlt: p.image_alt || localMatch?.imageAlt || p.title,
              gallery: p.gallery || localMatch?.gallery || [],
              facts: p.facts || localMatch?.facts || [],
              giftExamples: p.gift_examples || localMatch?.giftExamples || [],
              story: p.story || localMatch?.story || { name: "", place: "", quote: "" },
            };
          });
          setLiveProgrammes(mapped);
        }
      })
      .catch(() => {
        // retain default
      });
  }, []);

  const hiData: Record<
    string,
    {
      title: string;
      tagline: string;
      summary: string;
      where: string;
      facts: { label: string; value: number; prefix?: string; suffix?: string }[];
    }
  > = {
    education: {
      title: "शिक्षा कार्यक्रम (Education)",
      tagline: "बच्चों को स्कूल में बनाए रखना और गुणवत्तापूर्ण शिक्षा देना।",
      summary:
        "32 सांध्य शिक्षण केंद्रों के माध्यम से कक्षा 1 से 12 तक के 2,400+ बच्चों को नियमित कोचिंग, स्कूल बैग, किताबें और पोशाक सहायता उपलब्ध कराई जाती है ताकि कोई भी बच्चा पैसे की कमी से स्कूल न छोड़े।",
      where: "बेनीपुर एवं बहादुरपुर प्रखंड",
      facts: [
        { label: "इस वर्ष नामांकित बच्चे", value: 2400, suffix: "+" },
        { label: "सक्रिय शिक्षण केंद्र", value: 32 },
        { label: "मैट्रिक परीक्षा पास दर", value: 86, suffix: "%" },
      ],
    },
    health: {
      title: "स्वास्थ्य सेवाएँ (Health)",
      tagline: "गाँव-गाँव प्राथमिक स्वास्थ्य सेवा और निःशुल्क दवा वितरण।",
      summary:
        "हर महीने दूरदराज के गाँवों में मोबाइल स्वास्थ्य शिविर लगाए जाते हैं जहाँ एमबीबीएस डॉक्टरों द्वारा मुफ्त जांच, दवाएं और गंभीर मरीजों को जिला अस्पताल तक रेफरल सहायता दी जाती है।",
      where: "केवटी, जाले और बेनीपुर प्रखंड",
      facts: [
        { label: "मरीजों का निःशुल्क इलाज", value: 18000, suffix: "+" },
        { label: "मासिक स्वास्थ्य शिविर", value: 12 },
        { label: "नियमित टीकाकरण कवरेज", value: 94, suffix: "%" },
      ],
    },
    livelihoods: {
      title: "महिला आजीविका (Women's Livelihoods)",
      tagline: "ग्रामीण महिलाओं को आत्मनिर्भर बनाकर नियमित आय के साधन।",
      summary:
        "स्वयं सहायता समूहों के माध्यम से महिलाओं को सिलाई-कढ़ाई, खाद्य प्रसंस्करण और वित्तीय बचत का प्रशिक्षण दिया जाता है। हर महिला को व्यवसाय शुरू करने हेतु सूक्ष्म सहायता मिलती है।",
      where: "हायाघाट और मनीगाछी प्रखंड",
      facts: [
        { label: "स्वयं सहायता समूह सदस्य", value: 850, suffix: "+" },
        { label: "सक्रिय महिला समूह", value: 48 },
        { label: "मासिक औसत आय वृद्धि", value: 4200, prefix: "₹" },
      ],
    },
    environment: {
      title: "पर्यावरण एवं वृक्षारोपण (Environment)",
      tagline: "गाँवों में हरित आवरण, जल संरक्षण और जलवायु सुरक्षा।",
      summary:
        "गाँवों की सामुदायिक भूमि, तालाबों के किनारे और स्कूलों में फलदार व छायादार पौधे रोपे जाते हैं। स्थानीय महिला समूह तीन वर्षों तक इन पौधों की देखभाल कर उत्तरजीविता सुनिश्चित करते हैं।",
      where: "दरभंगा के सभी 120 गाँव",
      facts: [
        { label: "जीवित रोपे गए पौधे", value: 45000, suffix: "+" },
        { label: "पौधों की उत्तरजीविता दर", value: 82, suffix: "%" },
        { label: "पुनर्जीवित सामुदायिक पोखर", value: 14 },
      ],
    },
  };

  return (
    <>
      <PageHeader
        eyebrow={lang === "hi" ? "हमारे कार्यक्रम" : "Programmes"}
        title={lang === "hi" ? "हम कहाँ और क्या कार्य करते हैं।" : "What we do, and where."}
        lead={
          lang === "hi"
            ? "दरभंगा, बिहार के 120 गाँवों में एक साथ संचालित चार प्रमुख कार्यक्रम। हमारे शिक्षण केंद्र के बच्चे की माँ स्वयं सहायता समूह से जुड़ी होती है और परिवार स्वास्थ्य शिविरों का लाभ उठाता है।"
            : "Four programmes working together in the same 120 villages. A child in our learning centre often has a mother in a self-help group and a grandmother who comes to the health camp."
        }
        crumbs={[{ label: lang === "hi" ? "कार्यक्रम" : "Programmes" }]}
        image={images.communityMeeting}
        imageAlt="Villagers gathered for a community meeting in a field"
      />

      <Section>
        <div className="space-y-16 sm:space-y-24 lg:space-y-32">
          {liveProgrammes.map((p, i) => {
            const h = hiData[p.slug];
            const title = lang === "hi" && h ? h.title : p.title;
            const tagline = lang === "hi" && h ? h.tagline : p.tagline;
            const summary = lang === "hi" && h ? h.summary : p.summary;
            const where = lang === "hi" && h ? h.where : p.where;
            const facts = lang === "hi" && h ? h.facts : p.facts;

            return (
              <article key={p.slug} className="grid items-center gap-8 sm:gap-10 lg:grid-cols-2 lg:gap-20">
                <Link
                  href={`/programmes/${p.slug}`}
                  className={`img-zoom reveal relative block aspect-[4/3] overflow-hidden rounded-3xl ${
                    i % 2 ? "lg:order-2" : ""
                  }`}
                >
                  <Image
                    src={p.image}
                    alt={p.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    placeholder="blur"
                    className="object-cover"
                  />
                </Link>
                <div className="reveal">
                  <p className="flex items-center gap-2 text-sm text-body">
                    <PinIcon className="h-4 w-4 text-gold-dark" />{" "}
                    {where} · {lang === "hi" ? `${p.since} से निरंतर` : `Since ${p.since}`}
                  </p>
                  <h2 className="mt-3 text-[28px] leading-9 sm:text-4xl font-bold text-navy">{title}</h2>
                  <p className="mt-2 text-lg sm:text-xl text-gold-dark font-medium">{tagline}</p>
                  <p className="mt-5 text-body leading-relaxed">{summary}</p>
                  <dl className="mt-6 sm:mt-8 grid grid-cols-3 gap-4 border-y border-rule py-6">
                    {facts.map((f: { label: string; value: number; prefix?: string; suffix?: string }) => (
                      <div key={f.label}>
                        <dd className="text-2xl text-navy sm:text-3xl font-bold">
                          <Counter value={f.value} prefix={f.prefix} suffix={f.suffix} />
                        </dd>
                        <dt className="mt-1 text-xs leading-5 sm:text-sm text-body">{f.label}</dt>
                      </div>
                    ))}
                  </dl>
                  <div className="mt-6 sm:mt-8 flex flex-wrap items-center gap-6">
                    <Link href={`/programmes/${p.slug}`} className="btn-secondary">
                      {lang === "hi" ? "विस्तार से जानें" : "Learn more"} <ArrowIcon />
                    </Link>
                    <Link href={`/donate?programme=${p.slug}`} className="link font-semibold">
                      {lang === "hi" ? `${title} हेतु दान दें →` : `Donate to ${p.title.toLowerCase()} →`}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </Section>
      <CtaBand />
    </>
  );
}
