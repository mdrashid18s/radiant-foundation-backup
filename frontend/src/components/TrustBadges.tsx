"use client";

import { useSiteSettings } from "@/lib/site-settings";
import { useLanguage } from "@/context/LanguageContext";
import { LockIcon, ReceiptIcon, ShieldIcon } from "@/components/icons";

export function TrustBadges({ variant = "banner" }: { variant?: "banner" | "compact" }) {
  const { lang, t } = useLanguage();
  const settings = useSiteSettings();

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
    <div className="card relative overflow-hidden p-4 sm:px-5 sm:py-4">
      {/* Subtle warm ambient highlight */}
      <div className="pointer-events-none absolute -top-16 -right-16 h-32 w-32 rounded-full bg-gold/5 blur-2xl" />

      <div className="relative space-y-3">
        {/* Top Row: Medallion + Title/Subtitle + Govt Verified & Reg Pills */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            {/* Official Gold Shield Medallion with Emerald Verified Tick */}
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#E0C179] via-[#B98A2E] to-[#8A6416] text-navy shadow-sm shadow-gold/20 ring-1 ring-gold/30">
              <ShieldIcon className="h-5 w-5 text-navy" />
              <div className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-leaf text-white ring-2 ring-white text-[9px] font-bold">
                ✓
              </div>
            </div>

            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-extrabold text-navy tracking-tight leading-snug">
                {t.taxExemptionTitle}
              </h3>
              <p className="text-xs text-body leading-snug mt-0.5">
                {lang === "hi"
                  ? "सभी दानों पर आधिकारिक आयकर छूट रसीद उपलब्ध है।"
                  : "All donations receive an official IT tax exemption receipt."}
              </p>
            </div>
          </div>

          {/* Right Status Badges */}
          <div className="flex flex-wrap items-center gap-1.5 sm:justify-end shrink-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold bg-leaf/10 text-leaf border border-leaf/25">
              <span className="h-1.5 w-1.5 rounded-full bg-leaf" />
              {lang === "hi" ? "सत्यापित Non-Profit" : "Govt. Verified"}
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-semibold bg-amber-50 text-gold-dark border border-gold/30">
              Reg: {settings.section_80g}
            </span>
          </div>
        </div>

        {/* Bottom Row: Compact 3-Column Trust & Guarantee Strip */}
        <div className="pt-2.5 border-t border-rule/80 grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* 1. Valid 80G ITR Exemption */}
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-pearl/50 border border-rule/80 min-w-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy/5 text-navy shrink-0">
              <ShieldIcon className="h-3.5 w-3.5" />
            </div>
            <div className="text-left min-w-0">
              <p className="text-[11.5px] font-bold text-navy leading-tight truncate">
                12A · 80G · CSR-1
              </p>
              <p className="text-[10px] text-leaf font-semibold leading-tight mt-0.5 truncate">
                {lang === "hi" ? "ITR छूट हेतु 100% मान्य" : "Valid for Section 80G ITR"}
              </p>
            </div>
          </div>

          {/* 2. Official Receipt */}
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-pearl/50 border border-rule/80 min-w-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-gold-dark shrink-0">
              <ReceiptIcon className="h-3.5 w-3.5" />
            </div>
            <div className="text-left min-w-0">
              <p className="text-[11.5px] font-bold text-navy leading-tight truncate">
                {lang === "hi" ? "आधिकारिक रसीद" : "Official Receipt"}
              </p>
              <p className="text-[10px] text-leaf font-semibold leading-tight mt-0.5 truncate">
                {lang === "hi" ? "तुरंत PDF डाउनलोड" : "Instant PDF Download"}
              </p>
            </div>
          </div>

          {/* 3. 256-Bit SSL Encryption */}
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-pearl/50 border border-rule/80 min-w-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-leaf/10 text-leaf shrink-0">
              <LockIcon className="h-3.5 w-3.5" />
            </div>
            <div className="text-left min-w-0">
              <p className="text-[11.5px] font-bold text-navy leading-tight truncate">
                256-Bit SSL
              </p>
              <p className="text-[10px] text-body/75 font-medium leading-tight mt-0.5 truncate">
                {lang === "hi" ? "सुरक्षित एवं ऑडिटेड" : "Bank-Grade Security"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
