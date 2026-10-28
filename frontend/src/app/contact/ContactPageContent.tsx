"use client";

import { site } from "@/config/site";
import { images } from "@/content/images";
import { EnquiryForm } from "@/components/EnquiryForm";
import { PageHeader, Section } from "@/components/ui";
import { MailIcon, PhoneIcon, PinIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";

export function ContactPageContent() {
  const { lang, t } = useLanguage();
  const c = site.contact;

  const cards = [
    {
      Icon: PinIcon,
      title: lang === "hi" ? "कार्यालय पधारें" : "Visit",
      body: lang === "hi" ? "दरभंगा, बिहार - 846004" : c.address.join(", "),
      link: { href: c.mapUrl, label: lang === "hi" ? "गूगल मैप पर देखें →" : "Open in Google Maps", external: true },
    },
    {
      Icon: PhoneIcon,
      title: lang === "hi" ? "कॉल या व्हाट्सएप" : "Call or WhatsApp",
      body: lang === "hi" ? "सोमवार–शनिवार, 9:30 पूर्वाह्न से 6:00 अपराह्न" : c.hours,
      link: { href: c.phoneHref, label: c.phone, external: false },
    },
    {
      Icon: MailIcon,
      title: lang === "hi" ? "ईमेल करें" : "Email",
      body: lang === "hi" ? "हम दो कार्यदिवसों के भीतर उत्तर देते हैं।" : "We reply within two working days.",
      link: { href: `mailto:${c.email}`, label: c.email, external: false },
    },
  ];

  return (
    <>
      <PageHeader
        eyebrow={lang === "hi" ? "संपर्क" : "Contact"}
        title={lang === "hi" ? "हमसे सीधे बात करें।" : "Talk to a real person."}
        lead={
          lang === "hi"
            ? "हमारे दरभंगा कार्यालय पधारें, कार्यालय समय में कॉल करें, या ऑनलाइन संदेश भेजें।"
            : "Visit our Darbhanga office, call us during office hours, or send a message."
        }
        crumbs={[{ label: lang === "hi" ? "संपर्क" : "Contact" }]}
        image={images.health3}
        imageAlt="A mother holding her infant"
      />

      <div className="container-page relative z-10 -mt-12 grid gap-5 md:grid-cols-3">
        {cards.map(({ Icon, title, body, link }) => (
          <div key={title} className="card card-hover group p-5 sm:p-7">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-cream text-gold-dark">
              <Icon className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-lg sm:text-xl font-bold text-navy">{title}</h2>
            <p className="mt-1 text-[15px] leading-6 text-body">{body}</p>
            <a
              href={link.href}
              className="link mt-3 inline-block font-semibold"
              {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {link.label}
            </a>
          </div>
        ))}
      </div>

      <Section>
        <div className="grid gap-8 sm:gap-12 lg:grid-cols-2">
          <div className="card p-6 sm:p-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-navy">
              {lang === "hi" ? "संदेश भेजें" : "Send a message"}
            </h2>
            <p className="mt-2 mb-8 text-body">
              {lang === "hi"
                ? "दान, स्वयंसेवा, सीएसआर साझेदारी अथवा किसी भी अन्य जानकारी हेतु।"
                : "For donations, volunteering, partnerships or anything else."}
            </p>
            <EnquiryForm />
          </div>
          <div className="min-h-[420px] overflow-hidden rounded-3xl border border-rule">
            <iframe
              title={`Map showing ${site.name} office`}
              src={c.mapEmbed}
              className="h-full min-h-[420px] w-full"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </Section>
    </>
  );
}
