"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import girlImage from "@/assets/images/404-girl.png";
import { site } from "@/config/site";
import { useLanguage } from "@/context/LanguageContext";

export default function NotFound() {
  const { lang } = useLanguage();

  // Suppress layout's global Header, 5-column Footer, and Mobile Action Dock on 404
  useEffect(() => {
    document.documentElement.classList.add("page-404");
    document.body.classList.add("page-404");
    return () => {
      document.documentElement.classList.remove("page-404");
      document.body.classList.remove("page-404");
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex min-h-screen w-full max-w-full flex-col justify-between overflow-y-auto overflow-x-hidden bg-gradient-to-br from-[#faf7f2] via-[#f7f3ec] to-[#f3ece4] text-[#0b1b3a] select-none box-border">
      {/* ========================================================================= */}
      {/* 1 · TOP BRAND HEADER (ONLY REAL RADIANT LOGO — NO FULL NAVBAR) */}
      {/* ========================================================================= */}
      <header className="relative z-10 w-full px-4 sm:px-8 lg:px-10 py-4 sm:py-5 shrink-0">
        <div className="w-full max-w-6xl mx-auto flex items-center">
          <Logo />
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2 · MAIN CONTENT (404 ERROR + BEAUTIFUL ARTWORK) */}
      {/* ========================================================================= */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-8 lg:px-10 py-4 sm:py-6 w-full min-w-0">
        <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center min-w-0">
          
          {/* Left Column: 404 Text & Navigation Actions */}
          <div className="lg:col-span-7 flex flex-col justify-center space-y-4 sm:space-y-6 max-w-lg min-w-0 w-full">
            {/* Custom 404 with Radiant Theme: Navy digits, Golden Heart cutout & Golden Leaf Flourish */}
            <div className="flex items-center gap-1 sm:gap-2">
              {/* First '4' */}
              <span className="text-7xl sm:text-8xl md:text-9xl font-black tracking-tighter text-[#0b1b3a] drop-shadow-xs">
                4
              </span>

              {/* Middle '0' with Radiant Gold Heart Cutout */}
              <div className="relative inline-flex items-center justify-center">
                <span className="text-7xl sm:text-8xl md:text-9xl font-black tracking-tighter text-[#0b1b3a] drop-shadow-xs">
                  0
                </span>
                <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <svg
                    className="h-7 w-7 sm:h-9 sm:w-9 md:h-11 md:w-11 text-[#b98a2e]"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                  </svg>
                </span>
              </div>

              {/* Second '4' with Radiant Gold Sprout */}
              <div className="relative inline-flex items-center pr-6 sm:pr-8">
                <span className="text-7xl sm:text-8xl md:text-9xl font-black tracking-tighter text-[#0b1b3a] drop-shadow-xs">
                  4
                </span>
                <span className="absolute right-0 top-3 sm:top-5">
                  <svg
                    className="h-6 w-6 sm:h-8 sm:w-8 text-[#b98a2e]"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A4.49 4.49 0 008 20C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z" />
                  </svg>
                </span>
              </div>
            </div>

            {/* Friendly Headline in Radiant Navy */}
            <h1 className="font-serif italic font-bold text-3xl sm:text-4xl md:text-5xl text-[#0b1b3a] tracking-tight">
              {lang === "hi" ? "क्षमा करें! पृष्ठ नहीं मिला" : "Oops! Page Not Found"}
            </h1>

            {/* Description Paragraph */}
            <p className="text-sm sm:text-base md:text-[17px] text-[#4a5265] leading-relaxed max-w-lg">
              {lang === "hi"
                ? "आप जिस पृष्ठ की तलाश कर रहे हैं वह स्थानांतरित कर दिया गया है या मौजूद नहीं है।"
                : "The page you are looking for might have been moved, deleted, or never existed."}
            </p>

            {/* Warm Reassurance in Radiant Gold Dark */}
            <div className="pt-1">
              <h2 className="font-serif italic font-semibold text-lg sm:text-xl text-[#8a6416] mb-1.5">
                {lang === "hi" ? "परंतु चिंता न करें..." : "But don't worry..."}
              </h2>
              <p className="text-sm sm:text-base md:text-[17px] text-[#4a5265] leading-relaxed max-w-lg">
                {lang === "hi"
                  ? "आप हमारे मुख्य पृष्ठ (होम) पर लौटकर हमारे सामाजिक कार्यों के बारे में जान सकते हैं।"
                  : "You can go back to our homepage and continue exploring how we create a better tomorrow."}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 flex flex-wrap items-center gap-3.5 sm:gap-4">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 px-6 sm:px-7 py-3 sm:py-3.5 rounded-full bg-[#0b1b3a] hover:bg-[#16294f] text-white font-bold text-sm sm:text-[15px] shadow-md shadow-navy/20 transition-all hover:scale-105 active:scale-95"
              >
                <svg
                  className="h-4 w-4 text-[#e0c179]"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" />
                </svg>
                <span>{lang === "hi" ? "मुख्य पृष्ठ (होम) पर जाएं" : "Go to Homepage"}</span>
              </Link>

              <Link
                href="/contact"
                className="inline-flex items-center gap-2.5 px-6 sm:px-7 py-3 sm:py-3.5 rounded-full border-2 border-[#0b1b3a]/30 hover:border-[#0b1b3a] bg-white/80 hover:bg-white text-[#0b1b3a] font-bold text-sm sm:text-[15px] shadow-xs transition-all hover:scale-105 active:scale-95"
              >
                <svg
                  className="h-4 w-4 text-[#8a6416]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.2}
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
                <span>{lang === "hi" ? "संपर्क करें" : "Contact Us"}</span>
              </Link>
            </div>
          </div>

          {/* Right Column: High-Res Child Artwork with Cardboard Sign */}
          <div className="lg:col-span-5 flex justify-center items-center py-2 sm:py-4 min-w-0 w-full">
            <div className="relative w-full max-w-[320px] sm:max-w-[380px] md:max-w-[400px] lg:max-w-[420px] min-w-0">
              <div className="relative rounded-3xl overflow-hidden shadow-xs">
                <Image
                  src={girlImage}
                  alt="Child with sign: Still working for a better tomorrow"
                  className="w-full h-auto object-contain block"
                  priority
                />
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* ========================================================================= */}
      {/* 3 · DARK NAVY BOTTOM STRIP (COPYRIGHT + DEVELOPED BY AREEZSOFTWARE ONLY) */}
      {/* ========================================================================= */}
      <footer className="relative z-10 w-full bg-[#071328] text-white/85 py-3 sm:py-3.5 px-4 sm:px-8 lg:px-10 border-t border-white/10 shrink-0">
        <div className="w-full max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs sm:text-sm">
          <p className="text-center sm:text-left">
            © {new Date().getFullYear()} {site.legalName}. {lang === "hi" ? "सर्वाधिकार सुरक्षित।" : "All rights reserved."}
          </p>
          <p className="text-center sm:text-right">
            {lang === "hi" ? "विकास:" : "Developed by"}{" "}
            <a
              href="https://areezsoftware.com/"
              target="_blank"
              rel="noopener"
              className="font-bold text-white hover:text-gold-light transition-colors"
            >
              AreezSoftware
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
