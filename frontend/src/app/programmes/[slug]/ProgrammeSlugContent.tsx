"use client";

import Image from "next/image";
import Link from "next/link";
import { type Programme, programmes } from "@/content/programmes";
import { getProgrammeHref } from "@/lib/programmes-live";
import { formatINR } from "@/lib/donation";
import { stashDonationPreset } from "@/lib/completed-donation";
import { Counter } from "@/components/Counter";
import { TiltCard } from "@/components/TiltCard";
import { CtaBand, PageHeader, Section, SectionHeading } from "@/components/ui";
import { ArrowIcon, HeartIcon, QuoteIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";

export function ProgrammeSlugContent({
  programme: p,
  siblings: customSiblings,
}: {
  programme: Programme;
  siblings?: Programme[];
}) {
  const { lang } = useLanguage();
  const siblings = (customSiblings && customSiblings.length > 0
    ? customSiblings
    : programmes.filter((x) => x.slug !== p.slug)
  ).slice(0, 3);

  const hiData: Record<
    string,
    {
      title: string;
      tagline: string;
      summary: string;
      where: string;
      problem: string;
      approach: { title: string; text: string }[];
      facts: { label: string; value: number; prefix?: string; suffix?: string }[];
      giftExamples: { amount: number; covers: string }[];
      story: { name: string; place: string; quote: string };
    }
  > = {
    education: {
      title: "शिक्षा कार्यक्रम (Education)",
      tagline: "बच्चों को स्कूल में बनाए रखना और बेहतर सिखाना।",
      summary:
        "32 सांध्य शिक्षण केंद्रों के माध्यम से कक्षा 1 से 12 तक के बच्चों को निशुल्क कोचिंग, स्कूल बैग, किताबें और पोशाक सहायता उपलब्ध कराई जाती है।",
      where: "बेनीपुर एवं बहादुरपुर प्रखंड",
      problem:
        "हमारे कार्यक्षेत्र में कक्षा 10 से पहले हर चार में से एक बेटी पढ़ाई छोड़ देती है। छोटी सी फीस या घर के काम के कारण बच्चों को स्कूल से निकाल लिया जाता है। कक्षा 3 तक बुनियादी पठन-पाठन कमजोर रहने पर बच्चे आगे पिछड़ते जाते हैं।",
      approach: [
        { title: "सांध्य शिक्षण केंद्र", text: "प्रतिदिन शाम को दो घंटे स्थानीय प्रशिक्षित शिक्षक द्वारा अध्यापन। कक्षाएं छोटी होती हैं और उम्र के बजाय सीखने के स्तर के आधार पर समूह बनते हैं।" },
        { title: "फीस, किताबें व पोशाक", text: "गरीब परिवारों के बच्चों की स्कूल फीस और किताबों का खर्च हम सीधे उठाते हैं ताकि कोई भी बच्चा अभाव के कारण पढ़ाई न छोड़े।" },
        { title: "नियमित उपस्थिति अनुवर्ती", text: "लगातार 3 दिन अनुपस्थित रहने वाले किसी भी बच्चे के घर हमारे फील्ड कार्यकर्ता पहुँचकर अभिभावकों से बात करते हैं।" },
        { title: "बोर्ड परीक्षा विशेष तैयारी", text: "कक्षा 9 से 12 के विद्यार्थियों हेतु सप्ताहांत में गणित, विज्ञान व अंग्रेजी की विशेष कक्षाएं और मॉडल पेपर अभ्यास।" },
      ],
      facts: [
        { label: "इस वर्ष नामांकित बच्चे", value: 2400, suffix: "+" },
        { label: "सक्रिय शिक्षण केंद्र", value: 32 },
        { label: "मैट्रिक पास दर", value: 86, suffix: "%" },
      ],
      giftExamples: [
        { amount: 1000, covers: "1 बच्चे के लिए 1 वर्ष की किताबें, कॉपियाँ व स्कूल बैग" },
        { amount: 2500, covers: "पूरी स्कूल किट (पोशाक, जूते, बैग व पाठ्य सामग्री)" },
        { amount: 6000, covers: "1 बच्चे की पूरे वर्ष की स्कूल फीस व केंद्र कोचिंग खर्च" },
      ],
      story: {
        name: "अंजलि, 15",
        place: "बेनीपुर, दरभंगा",
        quote: "मेरे पिता चाहते थे कि मैं 8वीं के बाद पढ़ाई छोड़ दूँ। केंद्र के शिक्षक ने घर आकर उनसे दो बार बात की। आज मैं 10वीं में हूँ और नर्स बनना चाहती हूँ।",
      },
    },
    health: {
      title: "स्वास्थ्य सेवाएँ (Health)",
      tagline: "गाँव-गाँव प्राथमिक स्वास्थ्य सेवा और निःशुल्क दवा वितरण।",
      summary:
        "हर महीने दूरदराज के गाँवों में मोबाइल स्वास्थ्य शिविर लगाए जाते हैं जहाँ एमबीबीएस डॉक्टरों द्वारा मुफ्त जांच, दवाएं और गंभीर मरीजों को जिला अस्पताल तक रेफरल सहायता दी जाती है।",
      where: "केवटी, जाले और बेनीपुर प्रखंड",
      problem:
        "गाँवों में निकटतम प्राथमिक स्वास्थ्य केंद्र 8 से 12 किलोमीटर दूर है। मामूली बुखार या संक्रमण भी सही इलाज न मिलने पर गंभीर रूप ले लेता है, और झोलाछाप इलाज में परिवारों की बचत खत्म हो जाती है।",
      approach: [
        { title: "मोबाइल स्वास्थ्य क्लिनिक", text: "हर गाँव में हर 30 दिन में तय स्थल पर मेडिकल टीम का दौरा, जिसमें डॉक्टर, नर्स और बुनियादी पैथोलॉजी जांच शामिल हैं।" },
        { title: "निःशुल्क दवा वितरण", text: "जांच के उपरांत प्रमाणित जेनरिक दवाएं व सिरप मरीजों को मुफ्त दिए जाते हैं।" },
        { title: "मातृ एवं शिशु पोषण", text: "गर्भवती व धात्री माताओं की रक्तचाप, हीमोग्लोबिन जांच और आयरन-कैल्शियम की खुराक।" },
        { title: "रेफरल एवं एम्बुलेंस सहायता", text: "गंभीर मरीजों को दरभंगा मेडिकल कॉलेज अस्पताल पहुँचाने में मदद।" },
      ],
      facts: [
        { label: "मरीजों का निःशुल्क इलाज", value: 18000, suffix: "+" },
        { label: "मासिक स्वास्थ्य शिविर", value: 12 },
        { label: "नियमित टीकाकरण कवरेज", value: 94, suffix: "%" },
      ],
      giftExamples: [
        { amount: 1000, covers: "4 मरीजों के लिए 1 माह की जरूरी दवाएं" },
        { amount: 2500, covers: "1 मोबाइल स्वास्थ्य शिविर हेतु आवश्यक मेडिकल किट" },
        { amount: 6000, covers: "1 गाँव में पूरे एक स्वास्थ्य शिविर का आयोजन व मुफ्त दवाएं" },
      ],
      story: {
        name: "कौशल्या देवी, 58",
        place: "केवटी, दरभंगा",
        quote: "मुझे दो साल से घुटनों का दर्द था, बस पर चढ़ना मुश्किल था। शिविर के डॉक्टर ने गाँव में ही देखा और दवा दी। अब मैं घर का काम आसानी से कर लेती हूँ।",
      },
    },
    livelihoods: {
      title: "महिला आजीविका (Women's Livelihoods)",
      tagline: "ग्रामीण महिलाओं को आत्मनिर्भर बनाकर नियमित आय के साधन।",
      summary:
        "स्वयं सहायता समूहों के माध्यम से महिलाओं को सिलाई-कढ़ाई, खाद्य प्रसंस्करण और वित्तीय बचत का प्रशिक्षण दिया जाता है।",
      where: "हायाघाट और मनीगाछी प्रखंड",
      problem:
        "गाँवों में 80% से अधिक महिलाएं खेती के मौसमी काम के अलावा किसी आर्थिक स्रोत से वंचित रहती हैं। पारिवारिक आय पर उनका कोई नियंत्रण नहीं होता।",
      approach: [
        { title: "स्वयं सहायता समूह गठन", text: "10-15 महिलाओं का समूह बनाकर साप्ताहिक बचत और वित्तीय साक्षरता प्रशिक्षण।" },
        { title: "व्यावसायिक कौशल प्रशिक्षण", text: "सिलाई, जूट हस्तकला, मखाना प्रसंस्करण और अगरबत्ती निर्माण की 90-दिवसीय कार्यशाला।" },
        { title: "बाजार से सीधा जुड़ाव", text: "तैयार उत्पादों को स्थानीय मेलों और थोक बाजारों में उचित मूल्य पर बिकवाना।" },
      ],
      facts: [
        { label: "स्वयं सहायता समूह सदस्य", value: 850, suffix: "+" },
        { label: "सक्रिय महिला समूह", value: 48 },
        { label: "मासिक औसत आय वृद्धि", value: 4200, prefix: "₹" },
      ],
      giftExamples: [
        { amount: 1000, covers: "1 महिला हेतु सिलाई व हस्तकला का कच्चा माल" },
        { amount: 2500, covers: "1 महिला का पूर्ण व्यावसायिक प्रशिक्षण व टूलकिट" },
        { amount: 6000, covers: "1 महिला को काम शुरू करने हेतु सिलाई मशीन व उपकरण" },
      ],
      story: {
        name: "सुनीता देवी, 34",
        place: "हायाघाट, दरभंगा",
        quote: "समूह से जुड़ने से पहले मेरे पास अपने खर्च के लिए 10 रुपये भी नहीं होते थे। अब मैं ब्लाउज सिलकर हर महीने 4,000 रुपये कमाती हूँ और बच्चों की फीस खुद देती हूँ।",
      },
    },
    environment: {
      title: "पर्यावरण एवं वृक्षारोपण (Environment)",
      tagline: "गाँवों में हरित आवरण, जल संरक्षण और जलवायु सुरक्षा।",
      summary:
        "गाँवों की सामुदायिक भूमि, तालाबों के किनारे और स्कूलों में फलदार व छायादार पौधे रोपे जाते हैं। स्थानीय महिला समूह उत्तरजीविता सुनिश्चित करते हैं।",
      where: "दरभंगा के सभी 120 गाँव",
      problem:
        "बाढ़ और सूखे के चक्र में तेजी से पेड़ कटने के कारण भूजल स्तर गिर रहा है और मिट्टी का कटाव बढ़ रहा है।",
      approach: [
        { title: "देशी फलदार व छायादार पौधे", text: "नीम, शीशम, जामुन, आंवला और आम जैसे स्थानीय जलवायु अनुकूल पौधे।" },
        { title: "महिला समूहों द्वारा देखरेख", text: "पौधों को 3 साल तक पानी देने व सुरक्षित रखने हेतु स्थानीय महिलाओं को मानदेय।" },
        { title: "तालाब व पोखर पुनरुद्धार", text: "पारंपरिक पोखरों की सफाई और किनारों पर वृक्षारोपण।" },
      ],
      facts: [
        { label: "जीवित रोपे गए पौधे", value: 45000, suffix: "+" },
        { label: "पौधों की उत्तरजीविता दर", value: 82, suffix: "%" },
        { label: "पुनर्जीवित सामुदायिक पोखर", value: 14 },
      ],
      giftExamples: [
        { amount: 1000, covers: "10 फलदार पौधे रोपना व 1 वर्ष की खाद-पानी" },
        { amount: 2500, covers: "25 पेड़ों का रोपण व सुरक्षा घेरा (Tree guard)" },
        { amount: 6000, covers: "1 पूरे स्कूल परिसर में हरित वाटिका की स्थापना" },
      ],
      story: {
        name: "रमेश यादव, 48",
        place: "मनीगाछी, दरभंगा",
        quote: "गाँव के पोखर के किनारे जब हमने पेड़ लगाए थे, लोग कहते थे बचेंगे नहीं। आज तीन साल बाद पूरा बांध हरा-भरा है और गर्मियों में भी पानी नहीं सूखता।",
      },
    },
  };

  const h = hiData[p.slug];
  const title = lang === "hi" && h ? h.title : p.title;
  const summary = lang === "hi" && h ? h.summary : p.summary;
  const where = lang === "hi" && h ? h.where : p.where;
  const problem = lang === "hi" && h ? h.problem : p.problem;
  const approach = lang === "hi" && h ? h.approach : p.approach;
  const facts = lang === "hi" && h ? h.facts : p.facts;
  const giftExamples = lang === "hi" && h ? h.giftExamples : p.giftExamples;
  const story = lang === "hi" && h ? h.story : p.story;

  return (
    <>
      <PageHeader
        eyebrow={`${where} · ${lang === "hi" ? `${p.since} से` : `Since ${p.since}`}`}
        title={title}
        lead={summary}
        crumbs={[{ label: lang === "hi" ? "कार्यक्रम" : "Programmes", href: "/programmes" }, { label: title }]}
        image={p.image}
        imageAlt={p.imageAlt}
      />

      {/* Key figures */}
      <div className="border-b border-rule bg-white">
        <dl className="container-page grid grid-cols-3 divide-x divide-rule">
          {facts.map((f) => (
            <div key={f.label} className="px-3 py-8 text-center sm:px-6 sm:py-10">
              <dd className="text-3xl text-navy sm:text-5xl font-bold">
                <Counter value={f.value} prefix={f.prefix} suffix={f.suffix} />
              </dd>
              <dt className="mt-2 text-xs sm:text-[15px] text-body">{f.label}</dt>
            </div>
          ))}
        </dl>
      </div>

      <Section>
        <div className="grid gap-10 sm:gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow">{lang === "hi" ? "जमीनी समस्या" : "The problem"}</p>
            <p className="reveal mt-5 text-xl sm:text-2xl leading-10 text-navy font-semibold">{problem}</p>

            <p className="eyebrow mt-10 sm:mt-16">{lang === "hi" ? "हमारी कार्यप्रणाली" : "What we do"}</p>
            <ol className="mt-6 grid gap-5 sm:grid-cols-2">
              {approach.map((a, i) => (
                <li key={a.title} className="reveal card card-hover p-6">
                  <span className="text-2xl sm:text-3xl text-gold font-bold">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-3 text-lg sm:text-xl font-bold text-navy">{a.title}</h3>
                  <p className="mt-2 text-[15px] leading-6 sm:leading-7 text-body">{a.text}</p>
                </li>
              ))}
            </ol>
          </div>

          <aside className="lg:col-span-4 lg:col-start-9">
            <div className="sticky top-28 rounded-3xl border border-rule bg-cream p-5 sm:p-7 shadow-[0_20px_50px_-30px_rgba(11,27,58,0.35)]">
              <h2 className="text-xl sm:text-2xl font-bold text-navy">
                {lang === "hi" ? `${title} में सहयोग करें` : `Support ${p.title.toLowerCase()}`}
              </h2>
              <ul className="mt-5 space-y-3">
                {giftExamples.map((g) => (
                  <li key={g.amount}>
                    <Link
                      href={`/donate?programme=${p.slug}`}
                      onClick={() => stashDonationPreset(g.amount)}
                      className="block rounded-2xl border border-rule bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:border-gold hover:shadow-[0_16px_30px_-16px_rgba(11,27,58,0.35)]"
                    >
                      <span className="text-xl sm:text-2xl font-bold text-navy">{formatINR(g.amount)}</span>
                      <span className="mt-1 block text-[15px] leading-6 text-body">{g.covers}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={`/donate?programme=${p.slug}`} className="btn-primary mt-6 w-full">
                <HeartIcon /> {lang === "hi" ? "इस कार्यक्रम हेतु दान करें" : "Donate to this programme"}
              </Link>
              <p className="mt-3 text-center text-sm text-body">
                {lang === "hi" ? "धारा 80G आयकर छूट रसीद उपलब्ध" : "Official donation receipt provided"}
              </p>
            </div>
          </aside>
        </div>
      </Section>

      {/* Story */}
      <Section tone="navy">
        <div className="reveal mx-auto max-w-3xl text-center">
          <QuoteIcon className="mx-auto h-10 w-10 text-gold" />
          <blockquote className="mt-6 text-xl leading-8 text-white sm:text-2xl sm:leading-10 lg:text-[30px] lg:leading-[46px]">
            {story.quote}
          </blockquote>
          <p className="mt-6 sm:mt-8 text-white">
            <strong>{story.name}</strong> <span className="text-white/60">· {story.place}</span>
          </p>
        </div>
      </Section>

      {/* Gallery */}
      <Section>
        <SectionHeading
          eyebrow={lang === "hi" ? "जमीनी झलक" : "From the field"}
          title={lang === "hi" ? "कार्यक्रम की वास्तविक तस्वीरें" : "Photographs from the programme"}
        />
        <div className="mt-6 sm:mt-10 grid gap-4 sm:grid-cols-3">
          {p.gallery.map((g, idx) => (
            <div key={`${g.alt}-${idx}`} className="img-zoom reveal relative aspect-[4/5] overflow-hidden rounded-3xl">
              <Image
                src={g.src}
                alt={g.alt}
                fill
                sizes="(min-width: 640px) 33vw, 100vw"
                placeholder={typeof g.src === "string" ? "empty" : "blur"}
                className="object-cover"
              />
            </div>
          ))}
        </div>
      </Section>

      {/* Siblings */}
      <Section tone="cream">
        <SectionHeading
          eyebrow={lang === "hi" ? "अन्य कार्य" : "Explore"}
          title={lang === "hi" ? "अन्य प्रमुख कार्यक्रम" : "Other programmes"}
        />
        <ul className="mt-6 sm:mt-10 grid gap-6 sm:grid-cols-3">
          {siblings.map((s) => (
            <li key={s.slug} className="reveal">
              <TiltCard className="h-full rounded-3xl">
                <Link href={getProgrammeHref(s.slug)} className="img-zoom card card-hover group block overflow-hidden">
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <Image
                      src={s.image}
                      alt={s.imageAlt}
                      fill
                      sizes="(min-width: 640px) 33vw, 100vw"
                      placeholder={typeof s.image === "string" ? "empty" : "blur"}
                      className="object-cover"
                    />
                  </div>
                  <div className="p-6">
                    <h3 className="text-lg sm:text-xl font-bold text-navy">{s.title}</h3>
                    <p className="mt-1 text-[15px] leading-6 text-body">{s.tagline}</p>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-gold-dark">
                      {lang === "hi" ? "विस्तार से पढ़ें" : "Read more"} <ArrowIcon />
                    </span>
                  </div>
                </Link>
              </TiltCard>
            </li>
          ))}
        </ul>
      </Section>

      <CtaBand href={`/donate?programme=${p.slug}`} title={lang === "hi" ? `${title} में सहयोग करें।` : `Fund ${p.title.toLowerCase()} work in ${p.where}.`} image={p.gallery[0]?.src ?? p.image} />
    </>
  );
}
