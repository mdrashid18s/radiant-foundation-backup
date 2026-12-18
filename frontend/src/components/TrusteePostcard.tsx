"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import logo from "@/assets/logo.png";
import { Accent, Section, SectionHeading } from "@/components/ui";
import { site } from "@/config/site";
import { useSiteSettings } from "@/lib/site-settings";
import { useLanguage } from "@/context/LanguageContext";

/** Logo on a perforated stamp, cancelled by a Darbhanga postmark. */
function StampAndPostmark() {
  return (
    <div aria-hidden="true" className="relative h-[13.5em] text-[8.5px] sm:text-[9.5px] select-none overflow-hidden">
      <div
        className="absolute top-0 right-0 h-[13.5em] w-[11.2em] p-[1.05em]"
        style={{ background: "radial-gradient(circle at .6em .6em, #fbf7ee .34em, transparent .38em) -.6em -.6em / 1.2em 1.2em, #e9d9ae" }}
      >
        <div className="flex h-full items-center justify-center bg-white">
          <Image src={logo} alt="" className="w-[7.4em]" />
        </div>
      </div>
      <svg
        viewBox="0 0 250 150"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className="absolute top-[1.2em] right-[7.5em] w-[20em] -rotate-[9deg] text-navy-2/55"
      >
        <circle cx="75" cy="75" r="62" />
        <circle cx="75" cy="75" r="42" />
        <path id="postmark-arc" d="M27 75a48 48 0 0 1 96 0" stroke="none" />
        <g fill="currentColor" stroke="none" fontWeight="700" textAnchor="middle">
          <text fontSize="12" letterSpacing="2">
            <textPath href="#postmark-arc" startOffset="50%">DARBHANGA</textPath>
          </text>
          <text x="75" y="80" fontSize="16">{site.contact.postalCode}</text>
        </g>
        {[45, 60, 75, 90, 105].map((y) => (
          <path key={y} d={`M142 ${y}q13-9 26 0t26 0 26 0 26 0`} />
        ))}
      </svg>
    </div>
  );
}

/** Trustees & registered address postcard, matching standard homepage Section & card proportions. */
export function TrusteePostcard() {
  const { lang } = useLanguage();
  const hi = lang === "hi";
  const settings = useSiteSettings();
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wrapperRef.current) return;
    const setHidden = (hidden: boolean) => document.body.toggleAttribute("data-hide-toast", hidden);
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting), { rootMargin: "-75% 0px 0px 0px" });
    observer.observe(wrapperRef.current);
    return () => {
      observer.disconnect();
      setHidden(false);
    };
  }, []);

  return (
    <Section tone="cream" id="trustees" className="scroll-mt-14 sm:scroll-mt-16 lg:scroll-mt-[77px]">
      <div ref={wrapperRef} className="grid gap-10 sm:gap-14 lg:grid-cols-12 lg:gap-16">
        {/* Left Column: Trustees */}
        <div className="flex flex-col justify-between gap-8 lg:col-span-7">
          <SectionHeading
            eyebrow={hi ? "हमारे न्यासी" : "Our trustees"}
            title={
              <>
                {hi ? "हमें नाम से जानिए।" : "Know us by name."}{" "}
                <Accent>
                  {hi
                    ? `${site.contact.locationShortHi} में मिलिए।`
                    : `Find us in ${site.contact.locationShort}.`}
                </Accent>
              </>
            }
          />

          <ul className="reveal divide-y divide-rule border-y border-rule">
            {settings.trustees.map((p, idx) => (
              <li key={`${p.name}-${idx}`} className="flex items-baseline justify-between gap-4 py-4 sm:py-5">
                <h3 className="text-lg font-semibold text-navy sm:text-xl lg:text-[22px]">
                  {hi ? (p.name_hi || p.name) : p.name}
                </h3>
                <span className="shrink-0 text-sm font-semibold text-gold-dark sm:text-[15px]">
                  {hi ? (p.role_hi || p.role) : p.role}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Right Column: Postmark Stamp & Address */}
        <div className="flex flex-col justify-between gap-6 sm:gap-8 border-t border-rule pt-8 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
          <StampAndPostmark />

          <div className="reveal">
            <p className="eyebrow">{hi ? "हमारा पता" : "Our address"}</p>
            <address className="mt-4 divide-y divide-rule border-y border-rule">
              {(hi ? site.contact.addressHi : site.contact.address).map((line) => (
                <span
                  key={line}
                  className="block py-2.5 text-base font-medium text-navy sm:py-3 sm:text-lg"
                >
                  {line}
                </span>
              ))}
            </address>
          </div>
        </div>
      </div>
    </Section>
  );
}
