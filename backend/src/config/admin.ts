import type { SiteSettingsData, ProgramItem } from "@/lib/api-sdk";
import type { AdminIconName } from "@/config/icons";

export type AdminTabId =
  | "dashboard"
  | "amount"
  | "programs"
  | "giftpay"
  | "trustees"
  | "testimonials"
  | "inquiries"
  | "profile";

export type PrimaryAdminTabId = Exclude<AdminTabId, "inquiries">;

export const ADMIN_CONFIG = {
  donationsPerPage: 10,
  publicSiteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3002/ngo").replace(/\/+$/, ""),
  showInquiries: true,
} as const;

export interface AdminNavItem {
  id: Exclude<PrimaryAdminTabId, "profile">;
  label: string;
  title: string;
  path: string;
  icon: AdminIconName;
}

/** Single source of truth for Admin sidebar links, routes, and top breadcrumb labels. */
export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { id: "dashboard", label: "Dashboard", title: "Executive Dashboard", path: "/admin/dashboard", icon: "dashboard" },
  { id: "amount", label: "Donations", title: "Donations", path: "/admin/donations", icon: "donations" },
  { id: "programs", label: "Programmes", title: "Programmes", path: "/admin/programs", icon: "programs" },
  { id: "giftpay", label: "GiftPay", title: "GiftPay", path: "/admin/giftpay", icon: "giftpay" },
  { id: "trustees", label: "Trustees", title: "Board of Trustees", path: "/admin/trustees", icon: "trustees" },
  { id: "testimonials", label: "Testimonials", title: "Testimonials", path: "/admin/testimonials", icon: "testimonials" },
];

export const TAB_TITLES: Record<AdminTabId, string> = {
  dashboard: "Executive Dashboard",
  amount: "Donations",
  programs: "Programmes",
  giftpay: "GiftPay",
  trustees: "Board of Trustees",
  testimonials: "Testimonials",
  profile: "My Profile",
  inquiries: "Inquiries (Contact & CSR)",
};

export const TAB_ROUTES: Record<AdminTabId, string> = {
  dashboard: "/admin/dashboard",
  amount: "/admin/donations",
  programs: "/admin/programs",
  giftpay: "/admin/giftpay",
  trustees: "/admin/trustees",
  testimonials: "/admin/testimonials",
  inquiries: "/admin/inquiries",
  profile: "/admin/profile",
};

/** Default fallback settings used across Profile editor, Dashboard Compliance Banner, and Receipt Modal. */
export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  org_name: "Radiant India Foundation",
  org_subtitle: "Charitable Trust & Welfare Society",
  legal_form: "Registered Public Charitable Trust",
  address: "At Gairpur, Post Loam, Via Muria, District Darbhanga, Bihar 847115",
  phone: "+91 98100 00000",
  email: "hello@radiantfoundation.org",
  pan: "AAATR0000K",
  registration_no: "IV-1402/2014 (Sub-Registrar, Darbhanga)",
  section_12a: "AAATR0000KE20214",
  section_80g: "AAATR0000KF20214",
  darpan: "BR/2014/0000000",
  csr1: "CSR00000000",
  bank_branch: "SBI Darbhanga Main Branch",
  authorized_signatory: "M. Faishal",
  signatory_title: "Authorized Signatory",
  trustees: [
    { name: "Md Ragbar Bedar", name_hi: "मो. रगबर बेदार", role: "Chairman", role_hi: "चेयरमैन" },
    { name: "Faisal Hasan", name_hi: "फैसल हसन", role: "President", role_hi: "अध्यक्ष" },
    { name: "Rambabu Sharma", name_hi: "रामबाबू शर्मा", role: "Member", role_hi: "सदस्य" },
  ],
};

export interface ProgramMetaStyle {
  slug: string;
  title: string;
  emoji: string;
  barColor: string;
  badgeClass: string;
}

export const KNOWN_PROGRAM_STYLES: Record<string, ProgramMetaStyle> = {
  education: {
    slug: "education",
    title: "Education",
    emoji: "📚",
    barColor: "bg-blue-500",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
  },
  health: {
    slug: "health",
    title: "Health",
    emoji: "🩺",
    barColor: "bg-emerald-500",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  livelihoods: {
    slug: "livelihoods",
    title: "Women's Livelihoods",
    emoji: "🧵",
    barColor: "bg-purple-500",
    badgeClass: "bg-purple-50 text-purple-800 border-purple-200",
  },
  environment: {
    slug: "environment",
    title: "Environment",
    emoji: "🌱",
    barColor: "bg-teal-500",
    badgeClass: "bg-teal-50 text-teal-800 border-teal-200",
  },
};

const EXTRA_PALETTE: Omit<ProgramMetaStyle, "slug" | "title">[] = [
  { emoji: "✨", barColor: "bg-indigo-500", badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200" },
  { emoji: "🤝", barColor: "bg-amber-500", badgeClass: "bg-amber-50 text-amber-800 border-amber-200" },
  { emoji: "🌿", barColor: "bg-cyan-500", badgeClass: "bg-cyan-50 text-cyan-800 border-cyan-200" },
];

export function resolveProgramMeta(slug?: string, programsList: ProgramItem[] = [], indexHint = 0): ProgramMetaStyle {
  const key = (slug || "education").toLowerCase();
  const known = KNOWN_PROGRAM_STYLES[key] || KNOWN_PROGRAM_STYLES[key === "general" ? "environment" : ""];
  const fromDb = programsList.find((p) => p.slug.toLowerCase() === key);

  if (known) {
    return {
      ...known,
      title: fromDb?.title || known.title,
    };
  }

  const extra = EXTRA_PALETTE[indexHint % EXTRA_PALETTE.length];
  const fallbackTitle = key
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");

  return {
    slug: key,
    title: fromDb?.title || fallbackTitle || "General",
    ...extra,
  };
}
