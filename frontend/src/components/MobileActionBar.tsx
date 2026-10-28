"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/config/site";
import { HeartIcon, PhoneIcon, WhatsAppIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";

// Fixed Call · WhatsApp · Donate dock on phones.
// Always fixed at the bottom of the screen in mobile view.
export function MobileActionBar() {
  const pathname = usePathname();
  const { lang } = useLanguage();

  if (pathname.startsWith("/donate")) return null;

  return (
    <>
      {/* Spacer so the dock never covers the end of the page. */}
      <div className="h-24 sm:hidden" aria-hidden="true" />
      <nav
        aria-label="Quick actions"
        className="fixed inset-x-3 bottom-3 z-30 sm:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex items-center gap-2 rounded-full border border-white/60 bg-white/85 p-1.5 shadow-[0_18px_40px_-12px_rgba(11,27,58,0.45)] backdrop-blur-xl">
          <a
            href={site.contact.phoneHref}
            className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[11px] font-medium text-navy transition-colors active:bg-cream"
          >
            <PhoneIcon className="h-5 w-5 text-gold-dark" />
            {lang === "hi" ? "कॉल" : "Call"}
          </a>
          <a
            href={site.contact.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[11px] font-medium text-navy transition-colors active:bg-cream"
          >
            <WhatsAppIcon className="h-5 w-5 text-[#1f9d55]" />
            {lang === "hi" ? "व्हाट्सएप" : "WhatsApp"}
          </a>
          <Link
            href="/donate"
            className="flex flex-[1.4] items-center justify-center gap-2 rounded-full bg-gold py-3 text-sm font-semibold text-navy shadow-[0_8px_20px_-8px_rgba(185,138,46,0.8)] transition-transform active:scale-95"
          >
            <HeartIcon className="h-4 w-4" /> {lang === "hi" ? "दान करें" : "Donate"}
          </Link>
        </div>
      </nav>
    </>
  );
}
