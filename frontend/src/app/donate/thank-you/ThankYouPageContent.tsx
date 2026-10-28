"use client";

import Link from "next/link";
import { Suspense } from "react";
import { ThankYouDetails } from "./ThankYouDetails";
import { useLanguage } from "@/context/LanguageContext";

export function ThankYouPageContent() {
  const { lang } = useLanguage();

  return (
    <div className="container-page max-w-3xl py-12 sm:py-16 lg:py-24">
      <p className="eyebrow">{lang === "hi" ? "हार्दिक धन्यवाद" : "Thank you"}</p>
      <Suspense fallback={<div className="mt-3 h-40 animate-pulse rounded-2xl bg-pearl" aria-hidden="true" />}>
        <ThankYouDetails />
      </Suspense>

      <div className="mt-8 border-t border-rule pt-8 sm:mt-12">
        <h2 className="text-xl sm:text-2xl font-bold text-navy">
          {lang === "hi" ? "हमारे बारे में और जानें" : "While you are here"}
        </h2>
        <ul className="mt-4 space-y-2">
          <li>
            <Link href="/programmes" className="link font-medium">
              {lang === "hi" ? "देखें आपके दान का उपयोग कैसे होता है →" : "See how your gift is used →"}
            </Link>
          </li>
          <li>
            <Link href="/transparency" className="link font-medium">
              {lang === "hi" ? "हमारी ऑडिटेड वार्षिक रिपोर्ट पढ़ें →" : "Read our annual reports →"}
            </Link>
          </li>
          <li>
            <Link href="/get-involved" className="link font-medium">
              {lang === "hi" ? "स्वयंसेवक के रूप में हमारे साथ जुड़ें →" : "Volunteer with us →"}
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}
