"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { mainNav, site } from "@/config/site";
import { Logo } from "@/components/Logo";
import { useLanguage } from "@/context/LanguageContext";
import { ngoApi } from "@/lib/api-sdk";
import {
  ChartIcon,
  ChevronIcon,
  CloseIcon,
  GridIcon,
  HeartIcon,
  HomeIcon,
  InfoIcon,
  MailIcon,
  MenuIcon,
  PhoneIcon,
  UserIcon,
  UsersIcon,
  WhatsAppIcon,
  socialIcons,
} from "@/components/icons";

const navIcons: Record<string, (p: { className?: string }) => React.JSX.Element> = {
  "/": HomeIcon,
  "/about": InfoIcon,
  "/programmes": GridIcon,
  "/get-involved": UsersIcon,
  "/transparency": ChartIcon,
  "/contact": MailIcon,
};

export function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { lang, setLang, t } = useLanguage();
  const [donor, setDonor] = useState<{ id?: number; name?: string; email?: string; phone?: string; pan?: string } | null>(null);
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);

  const navLabels: Record<string, string> = {
    "/": t.navHome,
    "/about": t.navAbout,
    "/programmes": t.navProgrammes,
    "/get-involved": t.navGetInvolved,
    "/transparency": t.navTransparency,
    "/contact": t.navContact,
  };

  // Fixed pixel slot widths for nav links: balanced & elegant with 0px shift
  const navItemWidths: Record<string, number> = {
    "/": 72,            // Home / होम
    "/about": 118,       // About / हमारे बारे में
    "/programmes": 106,  // Programmes / कार्यक्रम
    "/get-involved": 110,// Get Involved / सहयोग करें
    "/transparency": 112,// Transparency / पारदर्शिता
    "/contact": 76,      // Contact / संपर्क
  };

  // Close the menu on navigation.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Load donor from localStorage and listen to updates
  useEffect(() => {
    function loadDonor() {
      try {
        const token = localStorage.getItem("ngo_donor_token");
        const raw = localStorage.getItem("ngo_donor");
        if (raw && token) {
          setDonor(JSON.parse(raw));
        } else {
          if (raw) {
            localStorage.removeItem("ngo_donor");
            localStorage.removeItem("ngo_donor_donations");
          }
          setDonor(null);
        }
      } catch {
        setDonor(null);
      }
    }
    loadDonor();
    window.addEventListener("ngo_donor_updated", loadDonor);
    return () => window.removeEventListener("ngo_donor_updated", loadDonor);
  }, []);

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  function confirmLogout() {
    try {
      ngoApi.donors.logout().catch(() => {});
      localStorage.removeItem("ngo_donor_token");
      localStorage.removeItem("ngo_donor");
      localStorage.removeItem("ngo_donor_donations");
      window.dispatchEvent(new Event("ngo_donor_updated"));
      setDonor(null);
      setShowLogoutConfirm(false);
    } catch {}
  }

  // Lock body scroll while the menu is open; Escape closes it.
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-rule/80 bg-white/95 backdrop-blur-md shadow-[0_2px_16px_-6px_rgba(11,27,58,0.05)]">
      <div className="mx-auto w-full max-w-[1440px] px-3.5 sm:px-6 lg:px-8 xl:px-10 flex h-14 sm:h-16 lg:h-[76px] items-center justify-between gap-3 lg:gap-6">
        {/* Left: Brand Identity */}
        <div className="flex items-center shrink-0">
          <Logo />
        </div>

        {/* Center: Main Navigation (Balanced & Centered) */}
        <nav aria-label="Main" className="hidden lg:flex items-center justify-center shrink-0" style={{ width: 620 }}>
          <ul className="flex items-center justify-between w-full">
            {mainNav.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const label = navLabels[item.href] || item.label;
              const width = navItemWidths[item.href] || 100;
              return (
                <li key={item.href} className="shrink-0" style={{ width }}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    style={{ width: "100%" }}
                    className={`inline-flex items-center justify-center text-center whitespace-nowrap rounded-xl px-1.5 py-1.5 text-[14px] font-medium transition-all duration-150 border ${
                      active
                        ? "bg-gold border-gold text-navy font-bold shadow-xs ring-1 ring-gold/30"
                        : "border-transparent text-body hover:text-navy hover:bg-cream/70 hover:border-gold/60 active:scale-[0.98]"
                    }`}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Right: Premium Streamlined Actions Cluster */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 xl:gap-3 shrink-0">
          {/* Donate Button: Hero Golden CTA */}
          {/* Donate Button: Hero Golden CTA */}
          <Link
            href="/donate"
            style={{ width: 114 }}
            className="hidden sm:inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-gold via-[#c89832] to-gold py-2 text-[13.5px] font-bold text-navy shadow-sm hover:shadow-md ring-1 ring-gold/40 hover:brightness-105 transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0 text-center cursor-pointer"
          >
            <HeartIcon className="h-4 w-4 animate-pulse text-navy shrink-0" />
            <span className="whitespace-nowrap">{t.navDonate}</span>
          </Link>
          <Link
            href="/donate"
            style={{ width: 84 }}
            className="sm:hidden inline-flex items-center justify-center gap-1 rounded-lg bg-gold py-1.5 text-xs font-bold text-navy shadow-md ring-2 ring-gold/30 hover:bg-gold-light hover:shadow-lg transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0 text-center"
          >
            <HeartIcon className="h-3.5 w-3.5 animate-pulse text-navy shrink-0" />
            <span className="whitespace-nowrap">{t.navDonate}</span>
          </Link>

          {/* User Controls Cluster */}
          <div className="flex items-center gap-2 shrink-0 sm:ml-2">
            {/* Language Switcher: Placed before Account */}
            <div
              style={{ width: 74, height: 38 }}
              className="hidden sm:inline-flex items-center rounded-full border border-rule/90 bg-pearl p-1 text-xs font-bold text-navy shadow-2xs shrink-0 justify-between"
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                style={{ width: 33, height: 30 }}
                className={`flex items-center justify-center rounded-full transition-all cursor-pointer ${
                  lang === "en" ? "bg-navy text-gold-light shadow-2xs font-bold" : "text-body/70 hover:text-navy"
                }`}
                title="Switch to English"
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("hi")}
                style={{ width: 33, height: 30 }}
                className={`flex items-center justify-center rounded-full transition-all cursor-pointer ${
                  lang === "hi" ? "bg-navy text-gold-light shadow-2xs font-bold" : "text-body/70 hover:text-navy"
                }`}
                title="हिन्दी में बदलें"
              >
                हिं
              </button>
            </div>

            {/* Donor Account Icon Button (Icon Only - Clean Circle, placed at the end/side) */}
            <div className="relative group shrink-0">
              <Link
                href="/profile"
                className="flex items-center justify-center h-[38px] w-[38px] rounded-full border border-rule/90 hover:border-gold/60 bg-pearl hover:bg-cream/90 text-navy transition-all duration-200 cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                title={donor ? (donor.name ? donor.name : "Donor Account") : (lang === "hi" ? "दानकर्ता खाता" : "Donor Account")}
                aria-label={donor ? "Donor Profile" : "Donor Account"}
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-navy text-gold-light text-xs font-bold shrink-0 shadow-2xs">
                  {donor ? (
                    donor.name ? donor.name.charAt(0).toUpperCase() : donor.email?.charAt(0).toUpperCase()
                  ) : (
                    <UserIcon className="h-3.5 w-3.5 text-gold-light" />
                  )}
                </div>
              </Link>

              {/* Hover Floating Dropdown Menu */}
              <div className="invisible opacity-0 translate-y-2 group-hover:visible group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 absolute right-0 top-full pt-2 z-50 w-64">
                <div className="overflow-hidden rounded-2xl bg-white p-2 shadow-2xl border border-gold/30 ring-1 ring-black/5 text-navy">
                  {donor ? (
                    <>
                      <div className="px-3 py-2.5 bg-cream/70 rounded-xl mb-1.5 border border-gold/25">
                        <p className="text-[10px] font-semibold text-gold-dark uppercase tracking-wider">{lang === "hi" ? "सत्यापित दानकर्ता" : "Verified Donor"}</p>
                        <p className="text-sm font-bold text-navy truncate mt-0.5">{donor.name || (lang === "hi" ? "सहयोगी दानकर्ता" : "Donor Supporter")}</p>
                        <p className="text-xs text-body/80 truncate">{donor.email}</p>
                      </div>

                      <Link
                        href="/profile"
                        className="flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium text-navy rounded-xl hover:bg-cream hover:text-gold-dark transition"
                      >
                        <UserIcon className="h-4 w-4 text-gold-dark" />
                        <span>{lang === "hi" ? "मेरा खाता" : "My Account"}</span>
                      </Link>

                      <div className="my-1.5 border-t border-rule" />

                      <button
                        type="button"
                        onClick={() => setShowLogoutConfirm(true)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50/80 hover:bg-rose-100 rounded-xl border border-rose-200/70 transition text-left cursor-pointer shadow-2xs"
                      >
                        <svg className="h-4 w-4 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        <span>{lang === "hi" ? "लॉग आउट करें" : "Sign Out"}</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="p-3">
                        <p className="text-xs font-bold text-navy">{lang === "hi" ? "दानकर्ता पोर्टल" : "Donor Portal"}</p>
                        <p className="text-[11px] text-body mt-1 leading-normal">
                          {lang === "hi" ? "अपने योगदान देखें, आधिकारिक 80G दान रसीदें डाउनलोड करें।" : "Track contributions, download donation receipts, and view donation history."}
                        </p>
                      </div>

                      <Link
                        href="/profile"
                        className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-bold text-navy bg-gold hover:bg-gold-light rounded-xl transition shadow-sm"
                      >
                        <UserIcon className="h-4 w-4" />
                        <span>{lang === "hi" ? "लॉग इन / मेरी प्रोफाइल" : "Sign In / My Profile"}</span>
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Prominent Mobile Menu Button */}
          <button
            type="button"
            className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-pearl hover:bg-cream border border-rule/80 hover:border-gold/60 text-navy transition-all duration-200 active:scale-95 shadow-xs lg:hidden shrink-0 cursor-pointer"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={lang === "hi" ? "मेनू खोलें" : "Open menu"}
            title={lang === "hi" ? "मेनू" : "Menu"}
            onClick={() => setOpen(true)}
          >
            <MenuIcon className="h-5 w-5 text-navy" />
          </button>
        </div>
      </div>
    </header>

      {open && (
        <div id="mobile-menu" className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="absolute inset-0 animate-fade-in bg-navy/50 backdrop-blur-sm"
          />

          {/* Sheet */}
          <div className="absolute inset-y-0 right-0 flex w-[88%] max-w-sm animate-slide-in flex-col overflow-y-auto rounded-l-[28px] bg-white shadow-[-20px_0_60px_-20px_rgba(11,27,58,0.5)]">
            <div className="flex shrink-0 items-center justify-between px-5 pt-5 pb-3">
              <Logo />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-pearl text-navy transition-all duration-300 hover:rotate-90 hover:bg-navy hover:text-white"
              >
                <CloseIcon />
              </button>
            </div>

            {/* Mobile Menu Language Switcher */}
            <div className="mx-4 my-2 px-3.5 py-2.5 rounded-2xl bg-pearl/60 border border-rule flex items-center justify-between shadow-xs">
              <span className="text-xs font-bold text-navy flex items-center gap-1.5">
                <span className="text-sm">🌐</span>
                <span className="w-20">{lang === "hi" ? "भाषा चुनें" : "Language"}</span>
              </span>
              <div className="flex items-center rounded-xl border border-rule bg-white p-0.5 text-xs font-bold text-navy shadow-inner">
                <button
                  type="button"
                  onClick={() => setLang("en")}
                  className={`w-18 text-center rounded-lg py-1 transition-all cursor-pointer ${
                    lang === "en" ? "bg-navy text-gold-light shadow-xs" : "text-body/70 hover:text-navy"
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang("hi")}
                  className={`w-18 text-center rounded-lg py-1 transition-all cursor-pointer ${
                    lang === "hi" ? "bg-navy text-gold-light shadow-xs" : "text-body/70 hover:text-navy"
                  }`}
                >
                  हिन्दी
                </button>
              </div>
            </div>

            {/* Mobile Account Section with Interactive Dropdown (Positioned directly under Language) */}
            <div className="mx-4 my-2">
              <div className="rounded-2xl border border-gold/40 bg-cream/70 overflow-hidden shadow-xs transition-all">
                {/* Trigger Button */}
                <button
                  type="button"
                  onClick={() => setMobileAccountOpen(!mobileAccountOpen)}
                  className="w-full flex items-center gap-3 p-3 text-left transition hover:bg-cream active:scale-[0.99] cursor-pointer"
                  aria-expanded={mobileAccountOpen}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy text-gold-light shadow-xs">
                    {donor ? (
                      <span className="text-sm font-bold">
                        {donor.name ? donor.name.charAt(0).toUpperCase() : donor.email?.charAt(0).toUpperCase()}
                      </span>
                    ) : (
                      <UserIcon className="h-5 w-5 text-gold-light" />
                    )}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13.5px] font-bold text-navy truncate">
                      {donor ? (donor.name || (lang === "hi" ? "सहयोगी दानकर्ता" : "Donor Supporter")) : (lang === "hi" ? "दानकर्ता खाता" : "Donor Account")}
                    </p>
                    <p className="text-[11px] text-body/75 truncate mt-0.5">
                      {donor ? donor.email : (lang === "hi" ? "लॉग इन या रसीदें ट्रैक करें" : "Sign in to track receipts")}
                    </p>
                  </div>
                  <ChevronIcon
                    className={`h-4 w-4 text-gold-dark transition-transform duration-200 shrink-0 ${
                      mobileAccountOpen ? "rotate-180" : "rotate-0"
                    }`}
                  />
                </button>

                {/* Dropdown Menu Content */}
                {mobileAccountOpen && (
                  <div className="p-2.5 pt-1 border-t border-gold/25 bg-white/95 space-y-1.5 animate-fade-in">
                    {donor ? (
                      <>
                        <div className="px-3 py-2 bg-cream/70 rounded-xl border border-gold/25">
                          <p className="text-[10px] font-semibold text-gold-dark uppercase tracking-wider">
                            {lang === "hi" ? "सत्यापित दानकर्ता" : "Verified Donor"}
                          </p>
                          <p className="text-xs font-bold text-navy truncate mt-0.5">{donor.name || "Supporter"}</p>
                          <p className="text-[11px] text-body/75 truncate">{donor.email}</p>
                        </div>

                        <Link
                          href="/profile"
                          onClick={() => setOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2.5 text-xs font-bold text-navy rounded-xl hover:bg-cream hover:text-gold-dark border border-transparent hover:border-gold/30 transition"
                        >
                          <UserIcon className="h-4 w-4 text-gold-dark" />
                          <span>{lang === "hi" ? "मेरा खाता" : "My Account"}</span>
                        </Link>

                        <div className="pt-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setShowLogoutConfirm(true);
                              setOpen(false);
                            }}
                            className="w-full flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl border border-rose-200/80 transition text-left cursor-pointer shadow-2xs"
                          >
                            <div className="flex items-center gap-2">
                              <svg className="h-4 w-4 text-rose-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                              </svg>
                              <span>{lang === "hi" ? "लॉग आउट करें" : "Sign Out"}</span>
                            </div>
                            <span className="text-[10.5px] font-normal text-rose-600/70 truncate max-w-[120px]">
                              {donor.email}
                            </span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="p-2 space-y-2">
                        <p className="text-[11px] text-body leading-relaxed">
                          {lang === "hi"
                            ? "अपने दान का इतिहास देखें और 80G कर रसीदें डाउनलोड करें।"
                            : "Access your contributions and download 80G donation receipts."}
                        </p>
                        <Link
                          href="/profile"
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-navy bg-gold hover:bg-gold-light rounded-xl transition shadow-xs"
                        >
                          <UserIcon className="h-4 w-4" />
                          <span>{lang === "hi" ? "लॉग इन / मेरा खाता" : "Sign In / My Account"}</span>
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <nav aria-label="Mobile" className="shrink-0 px-3 pt-1">
              <ul className="space-y-0.5">
                {mainNav.map((item, i) => {
                  const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                  const Icon = navIcons[item.href] ?? InfoIcon;
                  const label = navLabels[item.href] || item.label;
                  return (
                    <li key={item.href} className="animate-item-in" style={{ animationDelay: `${80 + i * 45}ms` }}>
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`group flex items-center gap-3.5 rounded-xl px-3 py-2.5 transition-all duration-200 border ${
                          active
                            ? "bg-gold border-gold text-navy font-semibold shadow-xs"
                            : "border-transparent text-navy hover:border-gold active:scale-[0.98]"
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
                            active ? "bg-navy/10 text-navy" : "bg-cream text-gold-dark group-hover:bg-white"
                          }`}
                        >
                          <Icon />
                        </span>
                        <span className="flex-1 text-[15px] font-medium">{label}</span>
                        <ChevronIcon className={`h-4 w-4 transition-transform group-hover:translate-x-0.5 ${active ? "text-navy" : "text-body/40"}`} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Donate card */}
            <div className="mx-5 mt-5 shrink-0 animate-item-in overflow-hidden rounded-3xl bg-gradient-to-br from-navy to-ink p-5 text-white" style={{ animationDelay: "380ms" }}>
              <p className="text-[15px] font-semibold">{lang === "hi" ? "आज ही बदलाव का हिस्सा बनें" : "Make a difference today"}</p>
              <p className="mt-1 text-sm text-white/70">{lang === "hi" ? "प्रत्येक दान पर धारा 80G आयकर छूट रसीद उपलब्ध है।" : "Every gift gets an official donation receipt."}</p>
              <Link href="/donate" className="btn-primary mt-4 w-full">
                <HeartIcon /> {t.donateNow}
              </Link>
            </div>

            {/* Quick contact */}
            <div className="mt-auto shrink-0 px-5 pt-5 pb-6">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { href: site.contact.phoneHref, label: lang === "hi" ? "कॉल" : "Call", Icon: PhoneIcon, external: false },
                  { href: site.contact.whatsappHref, label: lang === "hi" ? "व्हाट्सएप" : "WhatsApp", Icon: WhatsAppIcon, external: true },
                  { href: `mailto:${site.contact.email}`, label: lang === "hi" ? "ईमेल" : "Email", Icon: MailIcon, external: false },
                ].map(({ href, label, Icon, external }) => (
                  <a
                    key={label}
                    href={href}
                    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="flex flex-col items-center gap-1.5 rounded-2xl bg-pearl py-3 text-xs font-medium text-navy transition-colors hover:bg-cream"
                  >
                    <Icon className="h-5 w-5 text-gold-dark" />
                    {label}
                  </a>
                ))}
              </div>
              <div className="mt-5 flex justify-center gap-2">
                {site.social.map((s) => {
                  const Icon = socialIcons[s.label];
                  return (
                    <a
                      key={s.label}
                      href={s.href}
                      aria-label={`${site.name} on ${s.label}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-10 w-10 items-center justify-center rounded-full text-body transition-colors hover:bg-cream hover:text-gold-dark"
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DONOR SIGN OUT CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-xs animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-rule/80 text-center animate-scale-in">
            {/* Header Icon */}
            <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </div>

            <h3 className="mt-4 text-lg font-bold text-navy">
              Sign out of your account?
            </h3>

            <p className="mt-2 text-xs sm:text-sm text-body leading-relaxed">
              Are you sure you want to sign out? You can sign back in at any time with your email and OTP.
            </p>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-rule hover:border-gold/50 bg-pearl hover:bg-cream text-xs font-semibold text-navy transition cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={confirmLogout}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white shadow-sm transition cursor-pointer"
              >
                Yes, Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
