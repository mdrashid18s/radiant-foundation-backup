"use client";

import { useState } from "react";
import Image from "next/image";
import { images } from "@/content/images";
import { useLanguage } from "@/context/LanguageContext";

export function VideoModal() {
  const { lang, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2.5 rounded-full border border-gold/40 bg-cream/90 px-4 py-2 text-xs sm:text-sm font-semibold text-navy transition-all duration-300 hover:border-gold hover:bg-gold hover:text-navy hover:shadow-md active:scale-95 cursor-pointer"
        aria-label="Watch field documentary"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gold text-navy shadow-xs">
          <svg className="h-3 w-3 fill-current ml-0.5" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
        <span>{t.watchVideo}</span>
      </button>

      {/* Modal Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0"
            onClick={() => setIsOpen(false)}
          />

          <div className="relative z-10 w-full max-w-3xl overflow-hidden rounded-3xl bg-navy border border-white/20 shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" />
                <span className="text-xs font-semibold uppercase tracking-wider text-gold-light">
                  {lang === "hi" ? "ज़मीनी वृत्तचित्र · 1 मिनट" : "Field Documentary · 1 Minute"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-rose-500 transition cursor-pointer"
                aria-label="Close video"
              >
                ✕
              </button>
            </div>

            {/* Video Player / Presentation Area */}
            <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
              <Image
                src={images.education}
                alt="Documentary preview"
                fill
                className="object-cover opacity-60"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/30 to-transparent" />

              {/* Centered Play Presentation */}
              <div className="relative z-10 text-center p-6 max-w-lg">
                <div className="mx-auto flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-gold text-navy shadow-[0_0_40px_rgba(185,138,46,0.8)] transition-transform hover:scale-110">
                  <svg className="h-8 w-8 fill-current ml-1" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </div>
                <h4 className="mt-4 text-lg sm:text-xl font-bold text-white">
                  {lang === "hi"
                    ? "दरभंगा के 120 गाँवों में बदलाव की एक झलक"
                    : "A Journey of Hope Across 120 Villages in Bihar"}
                </h4>
                <p className="mt-2 text-xs sm:text-sm text-white/80">
                  {lang === "hi"
                    ? "देखिए कैसे Mr. Faishal और हमारी ज़मीनी टीम हर बच्चे को स्कूल और हर परिवार को स्वास्थ्य सहायता पहुँचा रही है।"
                    : "See how Mr. Faishal and our local village teams ensure schooling and medical care reach the last mile."}
                </p>
                <div className="mt-4 flex items-center justify-center gap-3">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-medium text-gold-light">
                    📍 Darbhanga, Bihar
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[11px] font-medium text-white/80">
                    ⏱ 1:15 Mins
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Footer with Direct Action */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/10 bg-navy-2 px-5 py-3.5 text-white">
              <p className="text-xs text-white/70">
                {lang === "hi"
                  ? "प्रत्येक ₹2,500 के दान से एक बच्चे को 1 साल की स्कूल किट मिलती है।"
                  : "Every ₹2,500 supports a child's complete schooling kit for a year."}
              </p>
              <a
                href="/ngo/donate"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gold px-4 py-2 text-xs font-bold text-navy hover:bg-gold-light transition"
              >
                {lang === "hi" ? "दान देकर भागीदार बनें →" : "Support this mission →"}
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
