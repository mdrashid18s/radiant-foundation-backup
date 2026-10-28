"use client";

import { useLanguage } from "@/context/LanguageContext";
import { LockIcon, ReceiptIcon, ShieldIcon } from "@/components/icons";

export function TrustBadges({ variant = "banner" }: { variant?: "banner" | "compact" }) {
  const { lang, t } = useLanguage();

  if (variant === "compact") {
    return (
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-xs sm:text-sm">
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gold/10 border border-gold/30 font-bold text-navy shadow-2xs">
          <ShieldIcon className="h-4 w-4 text-gold-dark" />
          {lang === "hi" ? "धारा 80G 50% कर छूट" : "Section 80G Tax Benefit"}
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-cream border border-rule font-medium text-body shadow-2xs">
          <ReceiptIcon className="h-4 w-4 text-gold-dark" />
          {lang === "hi" ? "आधिकारिक ई-रसीद तुरंत" : "Instant Tax Receipt by Email"}
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-leaf/10 border border-leaf/25 font-semibold text-leaf shadow-2xs">
          <LockIcon className="h-4 w-4 text-leaf" />
          {lang === "hi" ? "100% सुरक्षित भुगतान" : "100% Secure & Audited"}
        </span>
      </div>
    );
  }

  return (
    <div className="card card-hover relative overflow-hidden p-5 sm:p-6">
      {/* Subtle warm ambient highlight */}
      <div className="absolute -top-20 -right-20 h-40 w-40 rounded-full bg-gold/5 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -left-20 h-40 w-40 rounded-full bg-leaf/5 blur-3xl pointer-events-none" />

      <div className="relative flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 sm:gap-6">
        {/* Left Section: Shield Medallion + Title + Subtitle + Verification Badges */}
        <div className="flex items-start gap-4 flex-1 min-w-0">
          {/* Official Gold Shield Medallion with Emerald Verified Tick */}
          <div className="relative flex h-12 w-12 sm:h-13 sm:w-13 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E0C179] via-[#B98A2E] to-[#8A6416] text-navy shadow-md shadow-gold/20 ring-2 ring-gold/20">
            <ShieldIcon className="h-6 w-6 sm:h-6.5 sm:w-6.5 text-navy drop-shadow-xs" />
            <div className="absolute -bottom-1 -right-1 flex h-4.5 w-4.5 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-leaf text-white ring-2 ring-white text-[9.5px] font-bold shadow-xs">
              ✓
            </div>
          </div>

          <div className="flex-1 min-w-0">
            {/* Title */}
            <h3 className="text-base sm:text-lg font-extrabold text-navy tracking-tight leading-snug">
              {t.taxExemptionTitle}
            </h3>

            {/* Subtitle - Clean without duplicate Reg number */}
            <p className="mt-0.5 text-xs sm:text-[13px] text-body leading-relaxed max-w-xl">
              {lang === "hi"
                ? "सभी दानों पर आधिकारिक आयकर छूट रसीद उपलब्ध है।"
                : "All donations receive an official IT tax exemption receipt."}
            </p>

            {/* Accreditations Row on Left */}
            <div className="mt-2.5 flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-leaf/10 text-leaf border border-leaf/30 shadow-2xs">
                <span className="h-1.5 w-1.5 rounded-full bg-leaf animate-pulse" />
                {lang === "hi" ? "सत्यापित Non-Profit" : "Govt. Verified Non-Profit"}
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-navy/5 text-navy border border-navy/15">
                12A · 80G · CSR-1
              </span>
            </div>
          </div>
        </div>

        {/* Right Section: Registration Accreditation & Trust Guarantees */}
        <div className="flex flex-col gap-2.5 w-full lg:w-auto shrink-0 pt-3 lg:pt-0 border-t border-rule lg:border-t-0">
          {/* Top Row on Right: Registration & ITR Validity Badges */}
          <div className="flex items-center justify-start lg:justify-end gap-2 flex-wrap">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold bg-amber-50 text-gold-dark border border-gold/30">
              Reg: AAATR0000KF20214
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-leaf/10 text-leaf border border-leaf/25">
              <span>🛡️</span>
              {lang === "hi" ? "ITR छूट हेतु 100% मान्य" : "Valid for Section 80G ITR"}
            </span>
          </div>

          {/* Bottom Row on Right: The Two Guarantee Cards */}
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            {/* Guarantee 1: Official Receipt */}
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-pearl/40 border border-rule/80">
              <div className="flex h-7.5 w-7.5 items-center justify-center rounded-xl bg-amber-50 text-gold-dark shrink-0">
                <ReceiptIcon className="h-4 w-4" />
              </div>
              <div className="text-left min-w-0">
                <p className="text-[11.5px] font-bold text-navy leading-tight">
                  {lang === "hi" ? "आधिकारिक रसीद" : "Official Receipt"}
                </p>
                <p className="text-[10px] text-leaf font-semibold leading-tight mt-0.5">
                  {lang === "hi" ? "तुरंत PDF डाउनलोड" : "Instant PDF Download"}
                </p>
              </div>
            </div>

            {/* Guarantee 2: 256-Bit SSL Encryption */}
            <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-pearl/40 border border-rule/80">
              <div className="flex h-7.5 w-7.5 items-center justify-center rounded-xl bg-leaf/10 text-leaf shrink-0">
                <LockIcon className="h-4 w-4" />
              </div>
              <div className="text-left min-w-0">
                <p className="text-[11.5px] font-bold text-navy leading-tight">
                  256-Bit SSL
                </p>
                <p className="text-[10px] text-body/75 font-medium leading-tight mt-0.5">
                  {lang === "hi" ? "सुरक्षित एवं ऑडिटेड" : "Bank-Grade Security"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
