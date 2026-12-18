"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  ngoApi,
  type AdminUser,
  type EnquiryItem,
  type DonationItem,
  type ProgramItem,
  type GiftPayItem,
  type TestimonialItem,
  type SiteSettingsData,
} from "@/lib/api-sdk";
import { displayMobile, mobileForLink } from "@/lib/validation";
import { translateEnglishToHindi, transliterateToHindi } from "@/lib/transliterate";
import AdminProfileView from "@/components/AdminProfileView";
import AdminTrusteesView from "@/components/AdminTrusteesView";
import BilingualTextarea from "@/components/BilingualTextarea";
import DashboardMobileSummary from "@/components/DashboardMobileSummary";
import DonationMobileBar from "@/components/DonationMobileBar";
import DonationSummary, { type DonationFilter } from "@/components/DonationSummary";
import Pagination from "@/components/Pagination";
import { Loading, Skeleton } from "@/components/Skeleton";
import StatusPillButton from "@/components/StatusPillButton";
import { AdminIcon } from "@/config/icons";
import {
  ADMIN_CONFIG,
  ADMIN_NAV_ITEMS,
  DEFAULT_SITE_SETTINGS,
  KNOWN_PROGRAM_STYLES,
  TAB_ROUTES,
  TAB_TITLES,
  resolveProgramMeta,
  type AdminTabId,
} from "@/config/admin";
import { formatCompactINR } from "@/lib/format";

const DONATIONS_PER_PAGE = ADMIN_CONFIG.donationsPerPage;
const PUBLIC_SITE_URL = ADMIN_CONFIG.publicSiteUrl;

/**
 * Every donation, newest first. The API sends at most 50 at a time, and the cards,
 * tabs and search on this screen all work on the full list.
 */
async function fetchAllDonations() {
  const load = (page: number) =>
    ngoApi.donations.handle({ action: "list", filters: { page, per_page: 50 } });

  const first = await load(1);
  if (!first.success || !first.data) return null;

  const pages = first.pagination?.last_page ?? 1;
  const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => load(i + 2)));
  const rows = [first, ...rest].flatMap((res) => (res.data as DonationItem[] | undefined) ?? []);

  return {
    // A donation made while loading can push a row onto two pages.
    rows: [...new Map(rows.map((d) => [d.id, d])).values()],
    incomplete: rest.some((res) => !res.success),
  };
}

function CardTooltip({ text }: { text: string }) {
  return (
    <div
      className="relative group/tip shrink-0"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-label={text}
        className="w-6 h-6 rounded-full border border-slate-200 bg-slate-50 text-slate-400 hover:text-navy hover:border-slate-300 hover:bg-slate-100 flex items-center justify-center text-[11px] font-bold transition cursor-help"
      >
        i
      </button>
      <div
        role="tooltip"
        className="pointer-events-none opacity-0 group-hover/tip:opacity-100 group-focus-within/tip:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-2 w-56 max-w-[calc(100vw-3rem)] rounded-xl bg-slate-900 text-white text-[11px] leading-relaxed px-3 py-2 shadow-xl z-30 border border-white/10 font-normal normal-case tracking-normal text-left"
      >
        {text}
      </div>
    </div>
  );
}

export default function AdminDashboard({
  initialTab = "amount",
}: {
  initialTab?: AdminTabId;
}) {
  const router = useRouter();
  const pathname = usePathname();

  // Master Toggle: Set to true whenever you want to restore the Inquiries system in Admin
  const SHOW_INQUIRIES = ADMIN_CONFIG.showInquiries;

  // Determine starting tab from URL path or prop
  const getTabFromPath = (): "dashboard" | "amount" | "programs" | "giftpay" | "trustees" | "testimonials" | "inquiries" | "profile" => {
    if (typeof window !== "undefined") {
      if (window.location.pathname.includes("/donations")) return "amount";
      if (window.location.pathname.includes("/programs")) return "programs";
      if (window.location.pathname.includes("/giftpay")) return "giftpay";
      if (window.location.pathname.includes("/trustees")) return "trustees";
      if (window.location.pathname.includes("/testimonials")) return "testimonials";
      if (window.location.pathname.includes("/inquiries")) return "inquiries";
      if (window.location.pathname.includes("/profile")) return "profile";
    }
    if (pathname?.includes("/donations")) return "amount";
    if (pathname?.includes("/programs")) return "programs";
    if (pathname?.includes("/giftpay")) return "giftpay";
    if (pathname?.includes("/trustees")) return "trustees";
    if (pathname?.includes("/testimonials")) return "testimonials";
    if (pathname?.includes("/inquiries")) return "inquiries";
    if (pathname?.includes("/profile")) return "profile";
    return initialTab;
  };

  // Navigation State
  const [activeTab, setActiveTab] = useState<"dashboard" | "amount" | "programs" | "giftpay" | "trustees" | "testimonials" | "inquiries" | "profile">(getTabFromPath);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState(true);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [sidebarReady, setSidebarReady] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const savedPinned = localStorage.getItem("ngo_admin_sidebar_pinned");
        if (savedPinned !== null) {
          setSidebarPinned(savedPinned === "true");
        } else if (localStorage.getItem("ngo_admin_sidebar_collapsed") === "true") {
          setSidebarPinned(false);
        }
      } catch {
        // ignore storage failure
      } finally {
        requestAnimationFrame(() => setSidebarReady(true));
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  function toggleSidebarPin() {
    setSidebarPinned((prev) => {
      const next = !prev;
      if (!next) {
        setSidebarHovered(false);
      }
      try {
        localStorage.setItem("ngo_admin_sidebar_pinned", String(next));
      } catch {
        // ignore storage failure
      }
      return next;
    });
  }

  const sidebarExpanded = sidebarPinned || sidebarHovered;
  const [greeting, setGreeting] = useState<{ icon: string; label: string; dateStr: string }>({
    icon: "☀️",
    label: "Good Morning",
    dateStr: "",
  });

  useEffect(() => {
    const t = setTimeout(() => {
      const now = new Date();
      const hour = now.getHours();
      const icon = hour < 12 ? "☀️" : hour < 17 ? "🌤️" : "🌙";
      const label = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
      const dateStr = now.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      setGreeting({ icon, label, dateStr });
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!showProfileMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowProfileMenu(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [showProfileMenu]);

  // Sync activeTab & optional ?programme= query param whenever URL pathname or browser history changes
  useEffect(() => {
    const syncFromLocation = () => {
      const currentPath = typeof window !== "undefined" ? window.location.pathname : pathname || "";
      if (currentPath.includes("/donations")) {
        setActiveTab("amount");
        if (typeof window !== "undefined") {
          const progParam = new URLSearchParams(window.location.search).get("programme");
          setDonationProgramFilter(progParam ? progParam : "all");
        }
      } else if (currentPath.includes("/programs")) {
        setActiveTab("programs");
      } else if (currentPath.includes("/giftpay")) {
        setActiveTab("giftpay");
      } else if (currentPath.includes("/trustees")) {
        setActiveTab("trustees");
      } else if (currentPath.includes("/testimonials")) {
        setActiveTab("testimonials");
      } else if (currentPath.includes("/profile")) {
        setActiveTab("profile");
      } else if (currentPath.includes("/dashboard")) {
        setActiveTab("dashboard");
      }
    };

    syncFromLocation();
    window.addEventListener("popstate", syncFromLocation);
    return () => window.removeEventListener("popstate", syncFromLocation);
  }, [pathname]);

  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileSidebarOpen(false);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [mobileSidebarOpen]);

  // Switch tabs in-place without unmounting/remounting the Admin shell (prevents sidebar & skeleton vibration)
  function navigateTab(
    tab: AdminTabId,
    options?: { programSlug?: string }
  ) {
    setActiveTab(tab);
    setMobileSidebarOpen(false);

    let targetUrl = TAB_ROUTES[tab] || TAB_ROUTES.dashboard;
    if (tab === "amount") {
      const slug = options?.programSlug;
      if (slug && slug !== "all") {
        setDonationProgramFilter(slug);
        setDonationStatusFilter("all");
        targetUrl = `${TAB_ROUTES.amount}?programme=${encodeURIComponent(slug)}`;
      } else {
        setDonationProgramFilter("all");
        setDonationStatusFilter("all");
        setDonationSearch("");
      }
    }

    if (typeof window !== "undefined") {
      const currentFullUrl = `${window.location.pathname}${window.location.search}`;
      const canSwapInPlace =
        !window.location.pathname.includes("/activity") &&
        window.location.pathname.startsWith("/admin");

      if (canSwapInPlace) {
        if (currentFullUrl !== targetUrl) {
          window.history.pushState(null, "", targetUrl);
        }
        window.scrollTo({ top: 0, behavior: "auto" });
        return;
      }
    }

    router.push(targetUrl);
  }

  function handleDonationProgramChange(slug: string) {
    setDonationProgramFilter(slug);
    if (typeof window !== "undefined" && window.location.pathname.includes("/donations")) {
      const nextUrl = slug === "all" ? "/admin/donations" : `/admin/donations?programme=${encodeURIComponent(slug)}`;
      window.history.replaceState(null, "", nextUrl);
    }
  }

  // Dynamic Data States
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Section 1: Inquiries State
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState("all");
  const [enquirySearch, setEnquirySearch] = useState("");
  const [selectedEnquiry, setSelectedEnquiry] = useState<EnquiryItem | null>(null);
  const [updatingEnquiry, setUpdatingEnquiry] = useState(false);

  // Section 2: Donations & Amount State
  const [donations, setDonations] = useState<DonationItem[]>([]);
  const [donationStatusFilter, setDonationStatusFilter] = useState("all");
  const [donationProgramFilter, setDonationProgramFilter] = useState("all");
  const [donationSearch, setDonationSearch] = useState("");
  const [donationPage, setDonationPage] = useState(1);
  const [donationsIncomplete, setDonationsIncomplete] = useState(false);
  const donationListRef = useRef<HTMLDivElement>(null);
  const donationToolbarRef = useRef<HTMLDivElement>(null);
  // A new filter or search starts again from page 1
  const donationView = `${donationStatusFilter}|${donationProgramFilter}|${donationSearch}`;
  const [lastDonationView, setLastDonationView] = useState(donationView);
  if (donationView !== lastDonationView) {
    setLastDonationView(donationView);
    setDonationPage(1);
  }
  const [selectedDonation, setSelectedDonation] = useState<DonationItem | null>(null);
  const [copiedDetails, setCopiedDetails] = useState(false);
  const [syncingGateway, setSyncingGateway] = useState(false);
  const [syncingDonationId, setSyncingDonationId] = useState<number | null>(null);
  const [syncBanner, setSyncBanner] = useState<{
    show: boolean;
    message: string;
    summary?: {
      checked_count: number;
      confirmed_count: number;
      failed_count: number;
      still_pending_count: number;
      total_confirmed_amount: number;
    };
  } | null>(null);

  // Section 3: Foundation Programs State (Database `programms` table)
  const [programsList, setProgramsList] = useState<ProgramItem[]>([]);
  const [programFilter, setProgramFilter] = useState<"all" | "active" | "inactive">("all");
  const [programSearch, setProgramSearch] = useState("");
  const [programBanner, setProgramBanner] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isProgramModalOpen, setIsProgramModalOpen] = useState(false);
  const [programModalMode, setProgramModalMode] = useState<"add" | "edit">("add");
  const [programFormData, setProgramFormData] = useState<Partial<ProgramItem>>({});
  const [programModalErrors, setProgramModalErrors] = useState<Record<string, string>>({});
  const [isSubmittingProgram, setIsSubmittingProgram] = useState(false);
  const [deletingProgram, setDeletingProgram] = useState<ProgramItem | null>(null);
  const [isDeletingProgram, setIsDeletingProgram] = useState(false);
  const [togglingProgramId, setTogglingProgramId] = useState<number | null>(null);

  // Section 4: GiftPay Cards State (Database `gift_pays` table)
  const [giftPaysList, setGiftPaysList] = useState<GiftPayItem[]>([]);
  const [giftPayFilter, setGiftPayFilter] = useState<"all" | "active" | "inactive">("all");
  const [giftPaySearch, setGiftPaySearch] = useState("");
  const [giftPayBanner, setGiftPayBanner] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isGiftPayModalOpen, setIsGiftPayModalOpen] = useState(false);
  const [giftPayModalMode, setGiftPayModalMode] = useState<"add" | "edit">("add");
  const [giftPayFormData, setGiftPayFormData] = useState<Partial<GiftPayItem>>({});
  const [giftPayModalErrors, setGiftPayModalErrors] = useState<Record<string, string>>({});
  const [isSubmittingGiftPay, setIsSubmittingGiftPay] = useState(false);
  const [deletingGiftPay, setDeletingGiftPay] = useState<GiftPayItem | null>(null);
  const [isDeletingGiftPay, setIsDeletingGiftPay] = useState(false);
  const [togglingGiftPayId, setTogglingGiftPayId] = useState<number | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettingsData | null>(null);

  // Section 5: Testimonials State (Database `testimonials` table)
  const [testimonialsList, setTestimonialsList] = useState<TestimonialItem[]>([]);
  const [testimonialFilter, setTestimonialFilter] = useState<"all" | "active" | "inactive">("all");
  const [testimonialSearch, setTestimonialSearch] = useState("");
  const [testimonialBanner, setTestimonialBanner] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [isTestimonialModalOpen, setIsTestimonialModalOpen] = useState(false);
  const [testimonialModalMode, setTestimonialModalMode] = useState<"add" | "edit">("add");
  const [testimonialFormData, setTestimonialFormData] = useState<Partial<TestimonialItem>>({});
  const [testimonialModalErrors, setTestimonialModalErrors] = useState<Record<string, string>>({});
  const [isSubmittingTestimonial, setIsSubmittingTestimonial] = useState(false);
  const [deletingTestimonial, setDeletingTestimonial] = useState<TestimonialItem | null>(null);
  const [isDeletingTestimonial, setIsDeletingTestimonial] = useState(false);
  const [togglingTestimonialId, setTogglingTestimonialId] = useState<number | null>(null);


  // Sync all pending donations with Cashfree (and legacy Razorpay) API
  async function handleSyncGateway() {
    setSyncingGateway(true);
    try {
      const res = await ngoApi.donations.handle({
        action: "sync_cashfree",
      });

      if (res.success) {
        setSyncBanner({
          show: true,
          message: res.message || "Cashfree sync completed successfully.",
          summary: res.summary,
        });
        await loadData();
      } else {
        setSyncBanner({
          show: true,
          message: res.message || "Unable to sync with Cashfree gateway.",
        });
      }
    } catch {
      setSyncBanner({
        show: true,
        message: "Failed to connect to Cashfree sync endpoint. Please verify credentials.",
      });
    } finally {
      setSyncingGateway(false);
    }
  }

  // Sync a single pending donation with Cashfree (or legacy Razorpay) API
  async function handleSyncSingle(id: number) {
    setSyncingDonationId(id);
    try {
      const res = await ngoApi.donations.handle({
        action: "sync_single",
        id,
      });
      if (res.success) {
        setSyncBanner({
          show: true,
          message: res.message || "Donation status refreshed from payment gateway.",
        });
        await loadData();
        setSelectedDonation((curr) => {
          if (!curr || curr.id !== id) return curr;
          const synced = res.data as Partial<DonationItem> | undefined;
          return {
            ...curr,
            payment_status: String(synced?.payment_status ?? curr.payment_status ?? "pending"),
            admin_notes: synced?.admin_notes ?? curr.admin_notes,
            receipt_number: synced?.receipt_number ?? curr.receipt_number,
          };
        });
      } else {
        setSyncBanner({
          show: true,
          message: res.message || "Unable to refresh donation status from gateway.",
        });
      }
    } catch {
      setSyncBanner({
        show: true,
        message: "Failed to reach gateway sync endpoint.",
      });
    } finally {
      setSyncingDonationId(null);
    }
  }

  // Authenticate session on mount with Sanctum Token verification
  useEffect(() => {
    const token = localStorage.getItem("ngo_admin_token");
    const userStr = localStorage.getItem("ngo_admin_user");
    if (!token) {
      router.push("/login");
      return;
    }
    if (userStr) {
      setTimeout(() => {
        try {
          setAdminUser(JSON.parse(userStr));
        } catch {
          // ignore
        }
      }, 0);
    }

    // Verify token validity against Laravel Sanctum /auth/me
    ngoApi.auth.handle({ action: "me" }).then((res) => {
      if (!res.success) {
        localStorage.removeItem("ngo_admin_token");
        localStorage.removeItem("ngo_admin_user");
        router.push("/login");
      } else if (res.user) {
        setAdminUser(res.user);
        localStorage.setItem("ngo_admin_user", JSON.stringify(res.user));
      }
    }).catch(() => {
      // retain session on offline network glitch
    });

    loadData();
  }, [router]);

  // Load live data from Laravel API via single-parameterized shared SDK
  async function loadData() {
    setLoading(true);
    setLoadError(null);
    try {
      // 1. Fetch Inquiries via EnquiryService (when enabled)
      if (SHOW_INQUIRIES) {
        const enqRes = await ngoApi.enquiries.handle({
          action: "list",
          filters: { status: enquiryStatusFilter !== "all" ? enquiryStatusFilter : undefined },
        });

        if (enqRes.success && Array.isArray(enqRes.data)) {
          setEnquiries(enqRes.data as EnquiryItem[]);
        } else {
          setEnquiries([]);
        }
      }

      // 2. Fetch Donations via DonationService
      const allDonations = await fetchAllDonations();
      setDonationsIncomplete(allDonations?.incomplete ?? false);

      if (allDonations) {
        setDonations(allDonations.rows);
      } else {
        setDonations([]);
        setLoadError("Unable to load live donations from the API server. Please verify the backend is running.");
      }

      // 3. Fetch Programs via ProgramService from database `programms` table
      try {
        const progRes = await ngoApi.programs.handle({
          action: "list",
          filters: { status: "all" },
        });
        if (progRes.success && Array.isArray(progRes.data)) {
          setProgramsList(progRes.data);
        }
      } catch {
        // keep local data on glitch
      }

      // 4. Fetch GiftPay Cards from database `gift_pays` table
      try {
        const giftRes = await ngoApi.giftPays.handle({
          action: "list",
          filters: { status: "all" },
        });
        if (giftRes.success && Array.isArray(giftRes.data)) {
          setGiftPaysList(giftRes.data);
        }
      } catch {
        // ignore glitch
      }

      // 5. Fetch Organisation Receipt & Compliance settings
      try {
        const settingsRes = await ngoApi.siteSettings.get();
        if (settingsRes.success && settingsRes.data) {
          setSiteSettings(settingsRes.data);
        }
      } catch {
        // ignore glitch
      }

      // 6. Fetch Testimonials from database `testimonials` table
      try {
        const testimonialRes = await ngoApi.testimonials.handle({
          action: "list",
          filters: { status: "all" },
        });
        if (testimonialRes.success && Array.isArray(testimonialRes.data)) {
          setTestimonialsList(testimonialRes.data);
        }
      } catch {
        // ignore glitch
      }
    } catch {
      setLoadError("Unable to connect to the API server. Please check your network and retry.");
    } finally {
      setLoading(false);
    }
  }

  async function reloadPrograms() {
    try {
      const res = await ngoApi.programs.handle({
        action: "list",
        filters: { status: "all" },
      });
      if (res.success && Array.isArray(res.data)) {
        setProgramsList(res.data);
      }
    } catch {
      // ignore
    }
  }

  async function reloadGiftPays() {
    try {
      const res = await ngoApi.giftPays.handle({
        action: "list",
        filters: { status: "all" },
      });
      if (res.success && Array.isArray(res.data)) {
        setGiftPaysList(res.data);
      }
    } catch {
      // ignore
    }
  }

  function handleOpenAddGiftPay() {
    setGiftPayModalMode("add");
    setGiftPayFormData({
      amount: 500,
      covers: "",
      covers_hi: "",
      programme_slug: programsList[0]?.slug || "education",
      status: "active",
      sort_order: giftPaysList.length + 1,
    });
    setGiftPayModalErrors({});
    setIsGiftPayModalOpen(true);
  }

  function handleOpenEditGiftPay(item: GiftPayItem) {
    setGiftPayModalMode("edit");
    setGiftPayFormData({
      id: item.id,
      amount: item.amount,
      covers: item.covers,
      covers_hi: item.covers_hi || "",
      programme_slug: item.programme_slug,
      status: item.status,
      sort_order: item.sort_order,
    });
    setGiftPayModalErrors({});
    setIsGiftPayModalOpen(true);
  }

  async function handleSaveGiftPay(e: React.FormEvent) {
    e.preventDefault();
    const errors: Record<string, string> = {};
    const amt = Number(giftPayFormData.amount);
    if (!amt || Number.isNaN(amt) || amt < 100) errors.amount = "Enter a valid amount (minimum ₹100)";
    if (!giftPayFormData.covers?.trim()) errors.covers = "Description is required";
    if (!giftPayFormData.programme_slug?.trim()) errors.programme_slug = "Target programme is required";

    if (Object.keys(errors).length > 0) {
      setGiftPayModalErrors(errors);
      return;
    }

    setIsSubmittingGiftPay(true);
    try {
      const payload = {
        amount: amt,
        covers: giftPayFormData.covers?.trim(),
        covers_hi: giftPayFormData.covers_hi?.trim() || null,
        programme_slug: giftPayFormData.programme_slug?.trim(),
        status: giftPayFormData.status || "active",
        sort_order: Number(giftPayFormData.sort_order ?? 0),
      };
      const res =
        giftPayModalMode === "add"
          ? await ngoApi.giftPays.handle({ action: "create", payload })
          : await ngoApi.giftPays.handle({ action: "update", id: giftPayFormData.id, payload });

      if (res.success) {
        setIsGiftPayModalOpen(false);
        await reloadGiftPays();
        setGiftPayBanner({
          type: "success",
          message:
            giftPayModalMode === "add"
              ? `New ₹${amt.toLocaleString("en-IN")} GiftPay card created.`
              : `GiftPay card (₹${amt.toLocaleString("en-IN")}) updated successfully.`,
        });
        setTimeout(() => setGiftPayBanner(null), 4000);
      } else {
        setGiftPayModalErrors({ form: res.message || "Failed to save GiftPay card." });
      }
    } catch (err: unknown) {
      setGiftPayModalErrors({ form: err instanceof Error ? err.message : "Request failed. Please check network." });
    } finally {
      setIsSubmittingGiftPay(false);
    }
  }

  async function handleToggleGiftPayStatus(item: GiftPayItem) {
    setTogglingGiftPayId(item.id);
    const nextStatus = item.status === "active" ? "inactive" : "active";
    try {
      const res = await ngoApi.giftPays.handle({
        action: "update_status",
        id: item.id,
        status: nextStatus,
      });
      if (res.success) {
        setGiftPaysList((prev) =>
          prev.map((g) => (g.id === item.id ? { ...g, status: nextStatus } : g))
        );
        setGiftPayBanner({
          type: "success",
          message: `₹${item.amount.toLocaleString("en-IN")} card marked as ${nextStatus.toUpperCase()}.`,
        });
        setTimeout(() => setGiftPayBanner(null), 3500);
      } else {
        setGiftPayBanner({ type: "error", message: res.message || "Failed to update GiftPay status." });
      }
    } catch {
      setGiftPayBanner({ type: "error", message: "Network error while updating status." });
    } finally {
      setTogglingGiftPayId(null);
    }
  }

  async function handleDeleteGiftPay() {
    if (!deletingGiftPay) return;
    setIsDeletingGiftPay(true);
    try {
      const res = await ngoApi.giftPays.handle({
        action: "delete",
        id: deletingGiftPay.id,
      });
      if (res.success) {
        setGiftPaysList((prev) => prev.filter((g) => g.id !== deletingGiftPay.id));
        setDeletingGiftPay(null);
        setGiftPayBanner({
          type: "success",
          message: `₹${deletingGiftPay.amount.toLocaleString("en-IN")} GiftPay card deleted.`,
        });
        setTimeout(() => setGiftPayBanner(null), 4000);
      } else {
        setGiftPayBanner({ type: "error", message: res.message || "Failed to delete GiftPay card." });
      }
    } catch (err: unknown) {
      setGiftPayBanner({ type: "error", message: err instanceof Error ? err.message : "Error deleting GiftPay card." });
    } finally {
      setIsDeletingGiftPay(false);
    }
  }

  async function reloadTestimonials() {
    try {
      const res = await ngoApi.testimonials.handle({
        action: "list",
        filters: { status: "all" },
      });
      if (res.success && Array.isArray(res.data)) {
        setTestimonialsList(res.data);
      }
    } catch {
      // ignore
    }
  }

  function handleOpenAddTestimonial() {
    setTestimonialModalMode("add");
    setTestimonialFormData({
      name: "",
      name_hi: "",
      role: "",
      role_hi: "",
      quote: "",
      quote_hi: "",
      status: "active",
      sort_order: testimonialsList.length + 1,
    });
    setTestimonialModalErrors({});
    setIsTestimonialModalOpen(true);
  }

  function handleOpenEditTestimonial(item: TestimonialItem) {
    setTestimonialModalMode("edit");
    setTestimonialFormData({
      id: item.id,
      name: item.name,
      name_hi: item.name_hi || "",
      role: item.role,
      role_hi: item.role_hi || "",
      quote: item.quote,
      quote_hi: item.quote_hi || "",
      status: item.status,
      sort_order: item.sort_order,
    });
    setTestimonialModalErrors({});
    setIsTestimonialModalOpen(true);
  }

  async function handleSaveTestimonial(e: React.FormEvent) {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!testimonialFormData.name?.trim()) errors.name = "Author name is required";
    if (!testimonialFormData.role?.trim()) errors.role = "Role / organisation is required";
    if (!testimonialFormData.quote?.trim()) errors.quote = "Testimonial quote is required";

    if (Object.keys(errors).length > 0) {
      setTestimonialModalErrors(errors);
      return;
    }

    setIsSubmittingTestimonial(true);
    try {
      const payload = {
        name: testimonialFormData.name?.trim(),
        name_hi: testimonialFormData.name_hi?.trim() || null,
        role: testimonialFormData.role?.trim(),
        role_hi: testimonialFormData.role_hi?.trim() || null,
        quote: testimonialFormData.quote?.trim(),
        quote_hi: testimonialFormData.quote_hi?.trim() || null,
        status: testimonialFormData.status || "active",
        sort_order: Number(testimonialFormData.sort_order ?? 0),
      };
      const res =
        testimonialModalMode === "add"
          ? await ngoApi.testimonials.handle({ action: "create", payload })
          : await ngoApi.testimonials.handle({ action: "update", id: testimonialFormData.id, payload });

      if (res.success) {
        setIsTestimonialModalOpen(false);
        await reloadTestimonials();
        setTestimonialBanner({
          type: "success",
          message:
            testimonialModalMode === "add"
              ? `Testimonial from "${payload.name}" added.`
              : `Testimonial from "${payload.name}" updated successfully.`,
        });
        setTimeout(() => setTestimonialBanner(null), 4000);
      } else {
        setTestimonialModalErrors({ form: res.message || "Failed to save testimonial." });
      }
    } catch (err: unknown) {
      setTestimonialModalErrors({ form: err instanceof Error ? err.message : "Request failed. Please check network." });
    } finally {
      setIsSubmittingTestimonial(false);
    }
  }

  async function handleToggleTestimonialStatus(item: TestimonialItem) {
    setTogglingTestimonialId(item.id);
    const nextStatus = item.status === "active" ? "inactive" : "active";
    try {
      const res = await ngoApi.testimonials.handle({
        action: "update_status",
        id: item.id,
        status: nextStatus,
      });
      if (res.success) {
        setTestimonialsList((prev) =>
          prev.map((t) => (t.id === item.id ? { ...t, status: nextStatus } : t))
        );
        setTestimonialBanner({
          type: "success",
          message: `Testimonial from "${item.name}" marked as ${nextStatus}.`,
        });
        setTimeout(() => setTestimonialBanner(null), 3500);
      } else {
        setTestimonialBanner({ type: "error", message: res.message || "Failed to update testimonial status." });
      }
    } catch {
      setTestimonialBanner({ type: "error", message: "Network error while updating status." });
    } finally {
      setTogglingTestimonialId(null);
    }
  }

  async function handleDeleteTestimonial() {
    if (!deletingTestimonial) return;
    setIsDeletingTestimonial(true);
    try {
      const res = await ngoApi.testimonials.handle({
        action: "delete",
        id: deletingTestimonial.id,
      });
      if (res.success) {
        setTestimonialsList((prev) => prev.filter((t) => t.id !== deletingTestimonial.id));
        setDeletingTestimonial(null);
        setTestimonialBanner({
          type: "success",
          message: `Testimonial from "${deletingTestimonial.name}" deleted.`,
        });
        setTimeout(() => setTestimonialBanner(null), 4000);
      } else {
        setTestimonialBanner({ type: "error", message: res.message || "Failed to delete testimonial." });
      }
    } catch (err: unknown) {
      setTestimonialBanner({ type: "error", message: err instanceof Error ? err.message : "Error deleting testimonial." });
    } finally {
      setIsDeletingTestimonial(false);
    }
  }

  async function handleToggleProgramStatus(prog: ProgramItem) {
    setTogglingProgramId(prog.id);
    try {
      const newStatus = prog.status === "active" ? "inactive" : "active";
      const res = await ngoApi.programs.handle({
        action: "update_status",
        id: prog.id,
        status: newStatus,
      });
      if (res.success) {
        setProgramsList((prev) =>
          prev.map((p) => (p.id === prog.id ? { ...p, status: newStatus } : p))
        );
        setProgramBanner({
          type: "success",
          message: `Program "${prog.title}" status changed to ${newStatus.toUpperCase()}.`,
        });
        setTimeout(() => setProgramBanner(null), 4000);
      } else {
        setProgramBanner({
          type: "error",
          message: res.message || "Failed to update program status.",
        });
      }
    } catch (err: unknown) {
      setProgramBanner({
        type: "error",
        message: err instanceof Error ? err.message : "Failed to update program status.",
      });
    } finally {
      setTogglingProgramId(null);
    }
  }

  function handleOpenAddProgram() {
    setProgramModalMode("add");
    setProgramFormData({
      title: "",
      slug: "",
      tagline: "",
      summary: "",
      problem: "",
      where_location: "",
      since_year: new Date().getFullYear().toString(),
      image: "education",
      image_alt: "",
      status: "active",
      sort_order: programsList.length + 1,
    });
    setProgramModalErrors({});
    setIsProgramModalOpen(true);
  }

  function handleOpenEditProgram(prog: ProgramItem) {
    setProgramModalMode("edit");
    setProgramFormData({ ...prog });
    setProgramModalErrors({});
    setIsProgramModalOpen(true);
  }

  async function handleSaveProgram(e: React.FormEvent) {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (!programFormData.title?.trim()) errors.title = "Title is required";
    if (!programFormData.tagline?.trim()) errors.tagline = "Tagline is required";
    if (!programFormData.summary?.trim()) errors.summary = "Summary is required";

    if (Object.keys(errors).length > 0) {
      setProgramModalErrors(errors);
      return;
    }

    setIsSubmittingProgram(true);
    try {
      if (programModalMode === "add") {
        const res = await ngoApi.programs.handle({
          action: "create",
          payload: programFormData,
        });
        if (res.success) {
          setIsProgramModalOpen(false);
          await reloadPrograms();
          setProgramBanner({
            type: "success",
            message: `New program "${programFormData.title}" created successfully in database.`,
          });
          setTimeout(() => setProgramBanner(null), 4000);
        } else {
          setProgramModalErrors({ form: res.message || "Failed to create program." });
        }
      } else {
        const res = await ngoApi.programs.handle({
          action: "update",
          id: programFormData.id,
          payload: programFormData,
        });
        if (res.success) {
          setIsProgramModalOpen(false);
          await reloadPrograms();
          setProgramBanner({
            type: "success",
            message: `Program "${programFormData.title}" updated successfully in database.`,
          });
          setTimeout(() => setProgramBanner(null), 4000);
        } else {
          setProgramModalErrors({ form: res.message || "Failed to update program." });
        }
      }
    } catch (err: unknown) {
      setProgramModalErrors({ form: err instanceof Error ? err.message : "Request failed. Please check network." });
    } finally {
      setIsSubmittingProgram(false);
    }
  }

  async function handleDeleteProgram() {
    if (!deletingProgram) return;
    setIsDeletingProgram(true);
    try {
      const res = await ngoApi.programs.handle({
        action: "delete",
        id: deletingProgram.id,
      });
      if (res.success) {
        setProgramsList((prev) => prev.filter((p) => p.id !== deletingProgram.id));
        setDeletingProgram(null);
        setProgramBanner({
          type: "success",
          message: `Program "${deletingProgram.title}" was deleted successfully from database.`,
        });
        setTimeout(() => setProgramBanner(null), 4000);
      } else {
        setProgramBanner({
          type: "error",
          message: res.message || "Failed to delete program.",
        });
      }
    } catch (err: unknown) {
      setProgramBanner({
        type: "error",
        message: err instanceof Error ? err.message : "Error deleting program.",
      });
    } finally {
      setIsDeletingProgram(false);
    }
  }

  // Handle Enquiry Status Update
  async function handleUpdateEnquiryStatus(newStatus: string) {
    if (!selectedEnquiry) return;
    setUpdatingEnquiry(true);
    try {
      const res = await ngoApi.enquiries.handle({
        action: "update_status",
        id: selectedEnquiry.id,
        statusUpdate: { status: newStatus },
      });
      if (res.success) {
        setEnquiries((prev) =>
          prev.map((item) => (item.id === selectedEnquiry.id ? { ...item, status: newStatus as EnquiryItem["status"] } : item))
        );
        setSelectedEnquiry(null);
      }
    } finally {
      setUpdatingEnquiry(false);
    }
  }

  async function handleLogout() {
    try {
      await ngoApi.auth.handle({ action: "logout" });
    } catch {
      // ignore
    } finally {
      localStorage.removeItem("ngo_admin_token");
      localStorage.removeItem("ngo_admin_user");
      router.push("/login");
    }
  }

  // Dynamic programme badge resolved from DB programmes + central config palette
  const getProgramBadge = (designation?: string) => {
    const meta = resolveProgramMeta(designation, programsList);
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1 shadow-2xs ${meta.badgeClass}`}>
        <span>{meta.emoji}</span> {meta.title}
      </span>
    );
  };

  // Filtered views
  const filteredEnquiries = enquiries.filter((e) => {
    const matchesStatus = enquiryStatusFilter === "all" || e.status === enquiryStatusFilter;
    const matchesSearch =
      !enquirySearch ||
      e.name.toLowerCase().includes(enquirySearch.toLowerCase()) ||
      e.email.toLowerCase().includes(enquirySearch.toLowerCase()) ||
      (e.phone && e.phone.includes(enquirySearch));
    return matchesStatus && matchesSearch;
  });

  const matchesProgramFilter = (d: DonationItem, programSlug: string) => {
    if (programSlug === "all") return true;
    const des = (d.designation || "").toLowerCase();
    const target = programSlug.toLowerCase();
    return des === target || (target === "environment" && des === "general");
  };

  const programScopedDonations =
    donationProgramFilter === "all"
      ? donations
      : donations.filter((d) => matchesProgramFilter(d, donationProgramFilter));

  const filteredDonations = programScopedDonations.filter((d) => {
    const matchesStatus =
      donationStatusFilter === "all" ||
      (donationStatusFilter === "80g" ? d.wants_80g : d.payment_status === donationStatusFilter);
    if (!donationSearch.trim()) return matchesStatus;

    const query = donationSearch.trim().toLowerCase();

    // Human program labels mapping for synonyms (the 4 official programmes)
    const programLabels: Record<string, string> = {
      education: "education school children student kits kit study",
      health: "health healthcare medical clinic patient doctor medicine",
      livelihoods: "livelihoods livelihood women skill training employment",
      environment: "environment trees water climate green nature",
    };
    const programKeywords = programLabels[d.designation] || "";

    const matchesSearch =
      Boolean(d.reference && d.reference.toLowerCase().includes(query)) ||
      Boolean(d.donor_name && d.donor_name.toLowerCase().includes(query)) ||
      Boolean(d.donor_email && d.donor_email.toLowerCase().includes(query)) ||
      Boolean(d.donor_phone && d.donor_phone.toLowerCase().includes(query)) ||
      Boolean(d.designation && d.designation.toLowerCase().includes(query)) ||
      programKeywords.includes(query) ||
      Boolean(d.transaction_id && d.transaction_id.toLowerCase().includes(query)) ||
      Boolean(d.receipt_number && d.receipt_number.toLowerCase().includes(query)) ||
      Boolean(d.pan_masked && d.pan_masked.toLowerCase().includes(query)) ||
      String(d.amount).includes(query);

    return matchesStatus && matchesSearch;
  });

  // The list can get shorter after a refresh, so never stay on a page that no longer exists
  const currentDonationPage = Math.min(
    donationPage,
    Math.max(1, Math.ceil(filteredDonations.length / DONATIONS_PER_PAGE))
  );
  const pagedDonations = filteredDonations.slice(
    (currentDonationPage - 1) * DONATIONS_PER_PAGE,
    currentDonationPage * DONATIONS_PER_PAGE
  );

  function goToDonationPage(page: number) {
    setDonationPage(page);
    donationListRef.current?.scrollIntoView({ block: "start" });
  }

  // From a summary card: filter the list, and bring it into view when it is low on the screen (phones)
  function openDonations(filter: DonationFilter) {
    setDonationStatusFilter(filter);
    const listTop = donationListRef.current?.getBoundingClientRect().top ?? 0;
    if (listTop > window.innerHeight * 0.8) {
      donationToolbarRef.current?.scrollIntoView({ block: "start" });
    }
  }

  const totalVerifiedSum = donations
    .filter((d) => d.payment_status === "verified")
    .reduce((sum, d) => sum + Number(d.amount), 0);

  const pendingCount = donations.filter((d) => d.payment_status === "pending").length;
  const failedCount = donations.filter((d) => d.payment_status === "failed").length;
  const verifiedCount = donations.filter((d) => d.payment_status === "verified").length;

  const programFilterOptions = (() => {
    const base =
      programsList.length > 0
        ? programsList.map((p) => ({ slug: p.slug, title: p.title }))
        : [
            { slug: "education", title: "Education" },
            { slug: "health", title: "Health" },
            { slug: "livelihoods", title: "Women's Livelihoods" },
            { slug: "environment", title: "Environment" },
          ];
    const seen = new Set(base.map((p) => p.slug.toLowerCase()));
    for (const d of donations) {
      const des = (d.designation || "").trim();
      if (!des) continue;
      const low = des.toLowerCase();
      if (low === "general" && seen.has("environment")) continue;
      if (!seen.has(low)) {
        seen.add(low);
        base.push({ slug: des, title: des.charAt(0).toUpperCase() + des.slice(1) });
      }
    }
    if (donationProgramFilter !== "all" && !seen.has(donationProgramFilter.toLowerCase())) {
      base.push({
        slug: donationProgramFilter,
        title: donationProgramFilter.charAt(0).toUpperCase() + donationProgramFilter.slice(1),
      });
    }
    return base.map((p) => {
      const rows = donations.filter((d) => matchesProgramFilter(d, p.slug));
      const paidSum = rows
        .filter((d) => d.payment_status === "verified")
        .reduce((sum, d) => sum + Number(d.amount || 0), 0);
      return { slug: p.slug, title: p.title, count: rows.length, paidSum };
    });
  })();

  const selectedProgramOption = programFilterOptions.find(
    (p) => p.slug.toLowerCase() === donationProgramFilter.toLowerCase()
  );

  const scopedPendingCount = programScopedDonations.filter((d) => d.payment_status === "pending").length;
  const scopedFailedCount = programScopedDonations.filter((d) => d.payment_status === "failed").length;
  const scopedVerifiedCount = programScopedDonations.filter((d) => d.payment_status === "verified").length;
  const scopedTax80gCount = programScopedDonations.filter((d) => d.wants_80g).length;
  const donationFilters = [
    { key: "all", label: "All Donations", count: programScopedDonations.length },
    { key: "verified", label: "Paid", count: scopedVerifiedCount },
    { key: "pending", label: "Pending", count: scopedPendingCount },
    { key: "failed", label: "Failed", count: scopedFailedCount },
    { key: "80g", label: "80G", count: scopedTax80gCount },
  ];

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex bg-[#f8fafc] text-slate-700 font-sans relative selection:bg-gold-light selection:text-navy">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ========================================================================= */}
      {/* SIDEBAR (Mobile Drawer; Hover-Expand & Pin/Unpin Fixed Rail on Desktop)   */}
      {/* ========================================================================= */}
      <aside
        onMouseEnter={() => {
          if (!sidebarPinned && typeof window !== "undefined" && window.innerWidth >= 1024) {
            setSidebarHovered(true);
          }
        }}
        onMouseLeave={() => setSidebarHovered(false)}
        className={`fixed top-0 bottom-0 left-0 z-40 bg-white text-slate-700 border-r border-slate-200 flex flex-col justify-between select-none w-64 ${
          sidebarReady ? "transition-[width,box-shadow,transform] duration-200 ease-out" : ""
        } ${
          sidebarExpanded ? "lg:w-64" : "lg:w-[76px]"
        } ${
          !sidebarPinned && sidebarHovered ? "lg:shadow-2xl" : "shadow-xl lg:shadow-xs"
        } ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
        aria-label="Executive Navigation Sidebar"
      >
        {/* Brand Header */}
        <div className={`h-16 px-4 flex items-center justify-between gap-2 border-b border-slate-100 shrink-0 bg-slate-50/70 ${!sidebarExpanded ? "lg:px-2 lg:justify-center" : ""}`}>
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white p-1 shadow-xs border border-slate-200/80 shrink-0 flex items-center justify-center">
              <img
                src="/logo.png"
                alt="Radiant Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className={`whitespace-nowrap min-w-0 ${!sidebarExpanded ? "lg:hidden" : ""}`}>
              <h2 className="font-bold text-sm tracking-wide text-slate-900 leading-tight">
                Radiant India
              </h2>
            </div>
          </div>
          {sidebarExpanded && (
            <button
              type="button"
              onClick={toggleSidebarPin}
              className="hidden lg:flex w-8 h-8 items-center justify-center bg-transparent text-slate-400 hover:text-slate-500 transition cursor-pointer shrink-0"
              aria-label={sidebarPinned ? "Unpin sidebar" : "Pin sidebar"}
              aria-pressed={sidebarPinned}
              title={sidebarPinned ? "Unpin sidebar (open on hover)" : "Pin sidebar open"}
            >
              <AdminIcon
                name="pin"
                filled={sidebarPinned}
                className={`w-4 h-4 transition-transform duration-200 ${sidebarPinned ? "" : "rotate-45"}`}
              />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden w-8 h-8 rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 flex items-center justify-center text-lg font-bold transition cursor-pointer shrink-0"
            aria-label="Close navigation menu"
          >
            &times;
          </button>
        </div>

        {/* Primary Navigation Links */}
        <div className={`flex-1 py-4 px-3 space-y-1.5 overflow-y-auto overflow-x-hidden ${!sidebarExpanded ? "lg:px-2" : ""}`}>
          {ADMIN_NAV_ITEMS.map((nav) => {
            const isCurrent = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                onClick={() => navigateTab(nav.id)}
                className={`w-full flex items-center rounded-xl px-3 py-2.5 transition-colors cursor-pointer ${
                  !sidebarExpanded ? "lg:px-0 lg:justify-center" : ""
                } ${
                  isCurrent
                    ? "bg-slate-900 text-white font-semibold shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
                title={nav.title}
              >
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  isCurrent ? "text-gold-light" : "text-slate-500"
                }`}>
                  <AdminIcon name={nav.icon} className="w-5 h-5 shrink-0" />
                </div>
                <div className={`ml-2.5 flex-1 flex items-center justify-between whitespace-nowrap overflow-hidden ${!sidebarExpanded ? "lg:hidden" : ""}`}>
                  <span className="text-xs font-semibold">{nav.label}</span>
                </div>
              </button>
            );
          })}

          {/* Inquiries & CSR */}
          {SHOW_INQUIRIES && (
            <button
              onClick={() => navigateTab("inquiries")}
              className={`w-full flex items-center rounded-xl px-3 py-2.5 transition-colors cursor-pointer ${
                !sidebarExpanded ? "lg:px-0 lg:justify-center" : ""
              } ${
                activeTab === "inquiries"
                  ? "bg-slate-900 text-white font-semibold shadow-xs"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
              title="Inquiries (Contact & CSR)"
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                activeTab === "inquiries" ? "text-gold-light" : "text-slate-500"
              }`}>
                <AdminIcon name="inquiries" className="w-5 h-5 shrink-0" />
              </div>
              <div className={`ml-2.5 flex-1 flex items-center justify-between whitespace-nowrap overflow-hidden ${!sidebarExpanded ? "lg:hidden" : ""}`}>
                <span className="text-xs font-semibold">Inquiries & CSR</span>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                  activeTab === "inquiries"
                    ? "bg-white/20 text-white"
                    : "bg-amber-50 text-amber-800 border border-amber-200"
                }`}>
                  {enquiries.filter((e) => e.status === "new").length} New
                </span>
              </div>
            </button>
          )}

          {/* Section Divider & Quick Utilities */}
          <div className="pt-3 border-t border-slate-100 space-y-1.5">
            {/* Visit Live Public Portal */}
            <a
              href={`${PUBLIC_SITE_URL}/`}
              target="_blank"
              rel="noopener noreferrer"
              className={`w-full flex items-center rounded-xl px-3 py-2.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer ${
                !sidebarExpanded ? "lg:px-0 lg:justify-center" : ""
              }`}
              title="Open Live Public Portal"
            >
              <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-slate-100 text-slate-600">
                <AdminIcon name="publicPortal" className="w-5 h-5 shrink-0" />
              </div>
              <div className={`ml-2.5 flex-1 whitespace-nowrap overflow-hidden text-left ${!sidebarExpanded ? "lg:hidden" : ""}`}>
                <span className="text-xs font-semibold block">Public Portal</span>
                <span className="text-[10px] text-slate-400 block">External site &rarr;</span>
              </div>
            </a>
          </div>
        </div>

        {/* User Session Profile & Logout */}
        <div className={`p-3 border-t border-slate-100 bg-slate-50/80 shrink-0 overflow-hidden ${!sidebarExpanded ? "lg:p-2" : ""}`}>
          <div className={`flex items-center space-x-3 ${!sidebarExpanded ? "lg:flex-col lg:space-x-0 lg:gap-2" : ""}`}>
            <button
              type="button"
              onClick={() => navigateTab("profile")}
              className={`flex items-center space-x-3 flex-1 min-w-0 text-left rounded-lg hover:bg-slate-100/80 p-1 -m-1 transition cursor-pointer ${
                !sidebarExpanded ? "lg:space-x-0 lg:flex-none lg:justify-center lg:m-0" : ""
              }`}
              title="Open My Profile"
            >
              <div className="w-9 h-9 rounded-full bg-slate-800 text-gold-light font-bold flex items-center justify-center text-xs shrink-0 shadow-xs border border-slate-200">
                {adminUser?.name ? adminUser.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() : "AD"}
              </div>
              <div className={`flex-1 whitespace-nowrap overflow-hidden min-w-0 ${!sidebarExpanded ? "lg:hidden" : ""}`}>
                <p className="text-xs font-bold text-slate-900 truncate">{adminUser?.name || "Admin"}</p>
                <p className="text-[10px] text-slate-500 truncate">{adminUser?.email || ""}</p>
              </div>
            </button>
            <button
              onClick={() => {
                setMobileSidebarOpen(false);
                setShowLogoutConfirm(true);
              }}
              className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer shrink-0 transition"
              title="Sign Out"
            >
              <AdminIcon name="signOut" className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* RIGHT MAIN EXECUTIVE WORKSPACE (Offset dynamically by Pinned Sidebar)     */}
      {/* ========================================================================= */}
      <div className={`flex-1 min-h-screen w-full max-w-full min-w-0 overflow-x-clip flex flex-col ${
        sidebarReady ? "transition-[margin] duration-200 ease-out" : ""
      } ${
        sidebarPinned ? "lg:ml-64" : "lg:ml-[76px]"
      }`}>
        {/* Top Header matching Radiant Brand Aesthetic */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-rule shadow-2xs">
          <div className="w-full px-3.5 sm:px-6">
            <div className="flex justify-between items-center h-16 gap-2 min-w-0">
              {/* Left: Mobile Drawer Toggle + Active Section Breadcrumb */}
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(true)}
                  className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl border border-rule bg-pearl/70 hover:bg-pearl text-navy shrink-0 cursor-pointer transition"
                  aria-label="Open navigation menu"
                >
                  <AdminIcon name="menu" className="w-5 h-5" />
                </button>
                <div className="flex items-center space-x-2 text-xs min-w-0">
                  <span className="hidden sm:inline text-gray-400 font-medium shrink-0">Radiant Portal</span>
                  <span className="hidden sm:inline text-gray-300 shrink-0">/</span>
                  <span className="font-bold text-navy text-sm sm:text-base truncate">
                    {TAB_TITLES[activeTab]}
                  </span>
                </div>
              </div>

              {/* Right: Admin DP Profile Button & Dropdown */}
              <div ref={profileMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setShowProfileMenu((open) => !open)}
                  aria-expanded={showProfileMenu}
                  aria-haspopup="menu"
                  className="flex items-center gap-2.5 rounded-xl px-1.5 py-1 transition cursor-pointer hover:opacity-90"
                >
                  <div className="hidden sm:block text-right">
                    <p className="text-xs font-bold text-navy leading-tight">
                      {adminUser?.name || "Admin"}
                    </p>
                    <p className="text-[10px] text-gold-dark font-medium leading-tight">
                      {adminUser?.designation || (adminUser?.role === "manager" ? "Manager" : "Admin")}
                    </p>
                  </div>
                  <div className="relative w-9 h-9 rounded-full bg-[#0B1B3A] text-gold-light font-bold flex items-center justify-center text-xs shrink-0 border border-gold/40 shadow-xs">
                    {adminUser?.name
                      ? adminUser.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")
                          .slice(0, 2)
                          .toUpperCase()
                      : "AD"}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white"></span>
                  </div>
                  <svg
                    className={`w-3.5 h-3.5 text-slate-500 transition-transform ${showProfileMenu ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {showProfileMenu && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-60 max-w-[calc(100vw-1.5rem)] rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-40 animate-fade-in"
                  >
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <p className="text-xs font-bold text-navy truncate">
                        {adminUser?.name || "Admin"}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {adminUser?.email || ""}
                      </p>
                    </div>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowProfileMenu(false);
                        navigateTab("profile");
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-navy flex items-center gap-2.5 transition cursor-pointer"
                    >
                      <AdminIcon name="user" className="w-4 h-4 text-gold-dark shrink-0" />
                      <span>My Profile</span>
                    </button>

                    <div className="my-1 border-t border-slate-100" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setShowProfileMenu(false);
                        setShowLogoutConfirm(true);
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition cursor-pointer"
                    >
                      <AdminIcon name="signOut" className="w-4 h-4 shrink-0" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Executive Body */}
        <main className="flex-1 w-full max-w-full overflow-x-clip px-3.5 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6">

        {loadError && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 flex flex-wrap items-center justify-between gap-3">
            <span className="font-medium">{loadError}</span>
            <button
              type="button"
              onClick={loadData}
              className="px-3 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-semibold cursor-pointer transition"
            >
              Retry
            </button>
          </div>
        )}

        {activeTab === "profile" && (
          <AdminProfileView
            adminUser={adminUser}
            onProfileUpdated={(updatedUser) => setAdminUser(updatedUser)}
            onSiteSettingsUpdated={(updated) => setSiteSettings(updated)}
            onBack={() => navigateTab("dashboard")}
          />
        )}

        {activeTab === "trustees" && (
          <AdminTrusteesView
            siteSettings={siteSettings}
            loading={loading}
            onTrusteesUpdated={(updated) => setSiteSettings(updated)}
          />
        )}

        {/* ========================================================================= */}
        {/* DYNAMIC SECTION 0: EXECUTIVE DASHBOARD OVERVIEW                           */}
        {/* ========================================================================= */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <DashboardMobileSummary
              greeting={greeting}
              name={adminUser?.name || "Admin"}
              loading={loading}
              received={totalVerifiedSum}
              transactions={donations.length}
              paid={verifiedCount}
              pending={pendingCount}
              programs={programsList}
              onOpenDonations={() => navigateTab("amount")}
              onOpenPrograms={() => navigateTab("programs")}
            />

            {/* Greeting Welcome Card (tablets and up) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-6 hidden md:flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
              <div className="space-y-1 min-w-0">
                <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gold-dark">
                  <span>{greeting.icon}</span>
                  <span>{greeting.label}</span>
                </p>
                <h1 className="text-xl sm:text-2xl font-bold text-navy tracking-tight break-words">
                  Welcome Back, {adminUser?.name || "Admin"}! <span aria-hidden="true">👋</span>
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 break-words">
                  Here&apos;s your live overview of Radiant India Foundation&apos;s donations, programmes, and impact.
                </p>
              </div>
              {greeting.dateStr && (
                <div className="self-start sm:self-center shrink-0 rounded-xl bg-pearl border border-rule px-3.5 py-2 text-xs font-semibold text-navy">
                  {greeting.dateStr}
                </div>
              )}
            </div>

            {/* 1. High-Level Foundation Metric Overview Cards */}
            <div className={`hidden md:grid grid-cols-2 gap-4 ${SHOW_INQUIRIES ? "lg:grid-cols-5" : "lg:grid-cols-4"}`}>
              {/* Card 1: Total Donations */}
              <div
                onClick={() => navigateTab("amount")}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer"
                title="View All Donations"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <AdminIcon name="donations" className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">
                        Total Donations
                      </span>
                    </div>
                    <CardTooltip text={`Verified funds received (Exact: ₹${totalVerifiedSum.toLocaleString("en-IN")}.00). Click card to view all donations.`} />
                  </div>
                  <div className="mt-3">
                    <p
                      className="text-2xl font-bold text-slate-900 tracking-tight"
                      title={loading ? undefined : `₹${totalVerifiedSum.toLocaleString("en-IN")}.00`}
                    >
                      <Loading on={loading} width="w-28">{formatCompactINR(totalVerifiedSum)}</Loading>
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 min-w-0 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                    <span className="truncate"><Loading on={loading} width="w-8">{formatCompactINR(totalVerifiedSum)}</Loading> Received</span>
                  </span>
                  <span className="text-xs font-semibold text-slate-500 shrink-0">
                    View &rarr;
                  </span>
                </div>
              </div>

              {/* Card 2: Total Donors */}
              <div
                onClick={() => navigateTab("amount")}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer"
                title="View Donor Records"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                        <AdminIcon name="donors" className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">
                        Total Donors
                      </span>
                    </div>
                    <CardTooltip text={`Total donation records (${verifiedCount} paid, ${pendingCount} pending, ${failedCount} failed).`} />
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-bold text-slate-900 tracking-tight">
                      <Loading on={loading}>{donations.length}</Loading> Donors
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200/80 min-w-0 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0"></span>
                    <span className="truncate">
                      <Loading on={loading} width="w-4">{verifiedCount}</Loading> Paid · <Loading on={loading} width="w-4">{pendingCount}</Loading> Pending
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-slate-500 shrink-0">
                    View &rarr;
                  </span>
                </div>
              </div>

              {/* Card 3: Inquiries */}
              {SHOW_INQUIRIES && (
                <div
                  onClick={() => navigateTab("inquiries")}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer"
                  title="Review Inquiries"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                          <AdminIcon name="inquiries" className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">
                          Inquiries
                        </span>
                      </div>
                      <CardTooltip text="Public messages, volunteer signups, and CSR partnership inquiries." />
                    </div>
                    <div className="mt-3">
                      <p className="text-2xl font-bold text-slate-900 tracking-tight">
                        {enquiries.length} Requests
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200/80 min-w-0 truncate">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                      <span className="truncate">{enquiries.filter((e) => e.status === "new").length} New Message{enquiries.filter((e) => e.status === "new").length === 1 ? "" : "s"}</span>
                    </span>
                    <span className="text-xs font-semibold text-slate-500 shrink-0">
                      View &rarr;
                    </span>
                  </div>
                </div>
              )}

              {/* Card 4: Programmes */}
              {(() => {
                const activeProgs = programsList.filter((p) => p.status === "active");
                const count = activeProgs.length;
                const subtitleList =
                  activeProgs.slice(0, 3).map((p) => p.title).join(", ") || "Education, Health, Livelihoods";
                return (
                  <div
                    onClick={() => navigateTab("programs")}
                    className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-pointer group hover:border-indigo-300 transition-all"
                    title="View All Foundation Programmes & Donation Allocations"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                            <AdminIcon name="programs" className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">
                            Programmes
                          </span>
                        </div>
                        <CardTooltip text="Active foundation programmes stored in MySQL and open for donations." />
                      </div>
                      <div className="mt-3">
                        <p className="text-2xl font-bold text-slate-900 tracking-tight">
                          <Loading on={loading} width="w-24">{count} {count === 1 ? "Programme" : "Programmes"}</Loading>
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/80 min-w-0 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                        <span className="truncate">{subtitleList}</span>
                      </span>
                      <span className="text-xs font-semibold text-slate-500 shrink-0">
                        View &rarr;
                      </span>
                    </div>
                  </div>
                );
              })()}

              {/* Card 5: Reach (Read-only informational card) */}
              <div
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5 flex flex-col justify-between cursor-default"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                        <AdminIcon name="reach" className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider truncate">
                        Reach
                      </span>
                    </div>
                    <CardTooltip text="Ground coverage across 120 villages in Darbhanga district, Bihar." />
                  </div>
                  <div className="mt-3">
                    <p className="text-2xl font-bold text-slate-900 tracking-tight">
                      120 Villages
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200/80 min-w-0 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-500 shrink-0"></span>
                    <span className="truncate">Darbhanga, Bihar</span>
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    Active Ground
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Executive Quick Hub Shortcuts */}
            <div className={`grid grid-cols-1 ${SHOW_INQUIRIES ? "md:grid-cols-3" : "md:grid-cols-2"} gap-5`}>
              {/* Hub 1: Donations Jump */}
              <div
                onClick={() => navigateTab("amount")}
                className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between min-w-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center space-x-3 mb-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-base shadow-xs shrink-0">
                      ₹
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-900 text-sm group-hover:text-navy transition-colors">
                        Donations & Payments
                      </h4>
                      <p className="text-[11px] text-slate-500">Cashfree status, NEFT pledges & audit</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    Review and verify all donor contributions, perform gateway audits, and download 80G tax exemptions.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-emerald-700">
                  <span><Loading on={loading}>{formatCompactINR(totalVerifiedSum)}</Loading> settled</span>
                  <span className="group-hover:translate-x-1 transition-transform">View Donations &rarr;</span>
                </div>
              </div>

              {/* Hub 2: Citizen Inquiries Jump */}
              {SHOW_INQUIRIES && (
                <div
                  onClick={() => navigateTab("inquiries")}
                  className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between min-w-0"
                >
                  <div className="min-w-0">
                    <div className="flex items-center space-x-3 mb-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shadow-xs shrink-0">
                        <AdminIcon name="inquiries" className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-slate-900 text-sm group-hover:text-navy transition-colors">
                          Inquiries & CSR Proposals
                        </h4>
                        <p className="text-[11px] text-slate-500">Public messages, volunteers & partnerships</p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      Address incoming inquiries, corporate CSR partnership requests, and citizen feedback directly.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-amber-700">
                    <span>{enquiries.filter((e) => e.status === "new").length} New Awaiting Action</span>
                    <span className="group-hover:translate-x-1 transition-transform">Review Messages &rarr;</span>
                  </div>
                </div>
              )}

              {/* Hub 2: Programmes Jump */}
              {(() => {
                const activeProgs = programsList.filter((p) => p.status === "active");
                const count = activeProgs.length;
                const namesLine =
                  activeProgs.slice(0, 4).map((p) => p.title).join(", ") || "Education, Health, Livelihoods & Environment";
                return (
                  <div
                    onClick={() => navigateTab("programs")}
                    className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between min-w-0"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center space-x-3 mb-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center shadow-xs shrink-0">
                          <AdminIcon name="programs" className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 text-sm group-hover:text-navy transition-colors">
                            Foundation Programmes
                          </h4>
                          <p className="text-[11px] text-slate-500 truncate">{namesLine}</p>
                        </div>
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        Review ground initiatives, active learning centres, healthcare camps, and live donor fund allocation across 8 blocks.
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-indigo-700">
                      <span>{count} Active {count === 1 ? "Initiative" : "Initiatives"} &bull; 84k+ Citizens</span>
                      <span className="group-hover:translate-x-1 transition-transform">View Programmes &rarr;</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* 3. 2-Column Executive Intelligence Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left Widget: Recent Donations Activity */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 flex flex-col justify-between min-w-0">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-sm shrink-0">
                        ₹
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 text-sm">Recent Donations</h3>
                        <p className="text-[11px] text-slate-500 truncate">Live payment activity across gateway</p>
                      </div>
                    </div>
                    <button
                      onClick={() => navigateTab("amount")}
                      className="text-xs font-semibold text-gold-dark hover:text-navy hover:underline flex items-center space-x-1 cursor-pointer shrink-0"
                    >
                      <span>View All Donations</span>
                      <span>&rarr;</span>
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 mt-2">
                    {loading ? (
                      [1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="py-3 flex items-center justify-between px-2">
                          <div className="space-y-2 flex-1 max-w-[200px]">
                            <Skeleton className="h-3.5 w-3/4 rounded-full" />
                            <Skeleton className="h-2.5 w-1/2 rounded-full" />
                          </div>
                          <div className="space-y-1.5 flex flex-col items-end">
                            <Skeleton className="h-3.5 w-16 rounded-full" />
                            <Skeleton className="h-3 w-12 rounded-full" />
                          </div>
                        </div>
                      ))
                    ) : donations.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        No recent donations recorded yet.
                      </div>
                    ) : (
                      donations.slice(0, 5).map((don) => (
                        <div
                          key={don.id}
                          onClick={() => setSelectedDonation(don)}
                          className="py-3 flex items-center justify-between hover:bg-slate-50/70 px-2 rounded-lg transition cursor-pointer"
                          title="Click to view details"
                        >
                          <div className="min-w-0 pr-3">
                            <p className="text-xs font-semibold text-slate-900 truncate">{don.donor_name}</p>
                            <p className="text-[11px] text-slate-400 font-mono mt-0.5">{don.reference}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-bold text-slate-900">
                              ₹{Number(don.amount).toLocaleString("en-IN")}.00
                            </p>
                            <span
                              className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mt-0.5 ${
                                don.payment_status === "verified"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : don.payment_status === "pending"
                                  ? "bg-amber-50 text-amber-700 border border-amber-200"
                                  : don.payment_status === "failed"
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : "bg-slate-100 text-slate-700 border border-slate-200"
                              }`}
                            >
                              {don.payment_status === "verified" ? "PAID" : (don.payment_status?.toUpperCase() || "PENDING")}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-medium">Total Paid: <Loading on={loading}>{formatCompactINR(totalVerifiedSum)}</Loading></span>
                  <button
                    onClick={() => navigateTab("amount")}
                    className="font-semibold text-navy hover:underline cursor-pointer"
                  >
                    View All <Loading on={loading} width="w-5">{donations.length}</Loading> Donations &rarr;
                  </button>
                </div>
              </div>

              {/* Right Widget: Programme Donations Allocation */}
              {(() => {
                const allocationItems = (
                  programsList.length > 0
                    ? programsList.map((p, idx) => resolveProgramMeta(p.slug, programsList, idx))
                    : Object.values(KNOWN_PROGRAM_STYLES)
                );
                return (
                  <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 sm:p-5 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
                        <div className="flex items-center space-x-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-sm shrink-0">
                            <AdminIcon name="programs" className="w-4 h-4 text-indigo-600" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-900 text-sm">Programme Donations Allocation</h3>
                            <p className="text-[11px] text-slate-500 truncate">
                              Live funds distributed across {allocationItems.length} ground missions
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 shrink-0">
                          {allocationItems.length} {allocationItems.length === 1 ? "Programme" : "Programmes"}
                        </span>
                      </div>

                      <div className="space-y-3.5 mt-3.5">
                        {loading ? (
                          [1, 2, 3, 4].map((i) => (
                            <div key={i} className="space-y-2">
                              <div className="flex items-center justify-between">
                                <Skeleton className="h-3.5 w-32 rounded-full" />
                                <div className="flex items-center space-x-2">
                                  <Skeleton className="h-3 w-14 rounded-full" />
                                  <Skeleton className="h-3 w-20 rounded-full" />
                                </div>
                              </div>
                              <Skeleton className="h-2 w-full rounded-full" />
                            </div>
                          ))
                        ) : (
                          allocationItems.map((p) => {
                            const pDons = donations.filter((d) => matchesProgramFilter(d, p.slug));
                            const pSum = pDons
                              .filter((d) => d.payment_status === "verified")
                              .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
                            const percent = totalVerifiedSum > 0 ? Math.round((pSum / totalVerifiedSum) * 100) : 0;

                            return (
                              <div key={p.slug} className="space-y-1">
                                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-xs">
                                  <span className="font-semibold text-slate-800 min-w-0">{p.title}</span>
                                  <div className="flex items-center space-x-2 shrink-0">
                                    <span className="text-slate-400 font-mono text-[11px]">{pDons.length} Donors</span>
                                    <span
                                      className="font-bold text-slate-900 font-mono"
                                      title={`₹${pSum.toLocaleString("en-IN")}.00`}
                                    >
                                      {formatCompactINR(pSum)}
                                    </span>
                                  </div>
                                </div>
                                <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                  <div
                                    className={`h-2 rounded-full ${p.barColor} transition-all duration-500`}
                                    style={{ width: `${Math.max(percent, 4)}%` }}
                                  ></div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-slate-100 mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="font-medium">Total Settled: <Loading on={loading}>{formatCompactINR(totalVerifiedSum)}</Loading></span>
                      <span className="font-semibold text-emerald-700">100% Allocated</span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* 4. Statutory Compliance & Accreditation Banner */}
            <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-3.5 px-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 min-w-0">
              <div className="flex items-center space-x-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                <span className="font-bold text-slate-900">
                  {siteSettings?.org_name || DEFAULT_SITE_SETTINGS.org_name} Statutory Compliance:
                </span>
              </div>
              <div className="flex items-center gap-2 sm:gap-4 flex-wrap text-[11px] min-w-0">
                <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                  Sec 12A: {siteSettings?.section_12a || DEFAULT_SITE_SETTINGS.section_12a}
                </span>
                <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                  Sec 80G: {siteSettings?.section_80g || DEFAULT_SITE_SETTINGS.section_80g} (50% Exemption)
                </span>
                <span className="font-mono bg-white px-2 py-0.5 rounded border border-slate-200">
                  NITI Darpan: {siteSettings?.darpan || DEFAULT_SITE_SETTINGS.darpan}
                </span>
                <span className="text-slate-500">
                  Bank: {siteSettings?.bank_branch || DEFAULT_SITE_SETTINGS.bank_branch}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* DYNAMIC SECTION 1: INQUIRIES                                              */}
        {/* ========================================================================= */}
        {SHOW_INQUIRIES && activeTab === "inquiries" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-lg border border-rule">
              {/* Status Filter Buttons */}
              <div className="flex flex-wrap gap-2 shrink-0">
                {[
                  { key: "all", label: "All Inquiries" },
                  { key: "new", label: "New" },
                  { key: "reviewed", label: "Reviewed" },
                  { key: "in_progress", label: "In Progress" },
                  { key: "resolved", label: "Resolved" },
                ].map((item) => (
                  <button
                    key={item.key}
                    onClick={() => setEnquiryStatusFilter(item.key)}
                    className={`px-3 py-1.5 rounded text-xs font-medium transition ${
                      enquiryStatusFilter === item.key
                        ? "bg-navy text-white"
                        : "bg-pearl text-body hover:bg-gray-200"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="relative flex-1 w-full lg:max-w-3xl lg:ml-4">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#b98a2e]">
                  <AdminIcon name="search" className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  placeholder="Search by name, email, phone..."
                  value={enquirySearch}
                  onChange={(e) => setEnquirySearch(e.target.value)}
                  className="w-full text-xs sm:text-sm pl-10 pr-9 py-2.5 bg-white border border-[#c59b27] hover:border-[#a0741e] focus:border-[#8a6416] rounded-xl text-slate-800 placeholder-slate-400 transition-colors outline-none focus:outline-none focus:ring-0 shadow-none focus:shadow-none"
                />
                {enquirySearch && (
                  <button
                    onClick={() => setEnquirySearch("")}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 transition cursor-pointer"
                    title="Clear search"
                  >
                    <AdminIcon name="close" className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Inquiries Table */}
            <div className="bg-white shadow-sm border border-rule rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-rule text-left text-xs table-fixed">
                  <thead className="bg-cream text-navy uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-3.5 w-[110px]">Received</th>
                      <th className="px-4 py-3.5 w-[100px]">Type</th>
                      <th className="px-4 py-3.5 w-[220px]">Sender Details</th>
                      <th className="px-4 py-3.5">Message Excerpt</th>
                      <th className="px-4 py-3.5 w-[130px]">Status</th>
                      <th className="px-4 py-3.5 w-[120px] text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule bg-white">
                    {filteredEnquiries.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                          No inquiries found matching current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredEnquiries.map((enq) => (
                        <tr key={enq.id}>
                          <td className="px-4 py-3.5 whitespace-nowrap text-gray-500">
                            {new Date(enq.created_at).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            <span className="uppercase text-[10px] font-bold tracking-wider px-2 py-0.5 rounded bg-navy/10 text-navy border border-navy/20">
                              {enq.type}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-navy">{enq.name}</p>
                            <p className="text-gray-500">{enq.email}</p>
                            <p className="text-[11px] text-gray-400">{displayMobile(enq.phone) || "—"}</p>
                          </td>
                          <td className="px-4 py-3.5 max-w-xs truncate text-body">
                            {enq.message}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <span
                              className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                                enq.status === "new"
                                  ? "bg-red-100 text-red-800 border border-red-200"
                                  : enq.status === "reviewed"
                                  ? "bg-blue-100 text-blue-800 border border-blue-200"
                                  : enq.status === "in_progress"
                                  ? "bg-amber-100 text-amber-800 border border-amber-200"
                                  : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                              }`}
                            >
                              {enq.status.replace("_", " ").toUpperCase()}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap align-middle">
                            <button
                              onClick={() => setSelectedEnquiry(enq)}
                              className="w-[96px] h-[30px] inline-flex items-center justify-center text-xs font-semibold text-navy bg-pearl hover:bg-navy hover:text-white border border-rule/80 rounded-md transition shadow-2xs hover:shadow cursor-pointer active:scale-95"
                            >
                              Review & Act
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* DYNAMIC SECTION 2: AMOUNT & DONATIONS                                    */}
        {/* ========================================================================= */}
        {activeTab === "amount" && (
          <div className="space-y-6">
            <DonationSummary
              donations={programScopedDonations}
              loading={loading}
              active={donationStatusFilter}
              onSelect={openDonations}
              scopeLabel={selectedProgramOption ? selectedProgramOption.title : "All time"}
            />

            {/* Top Toolbar: Filters Dropdowns, Search & Refresh/Sync Button */}
            <div ref={donationToolbarRef} className="scroll-mt-20 md:scroll-mt-24">
            <DonationMobileBar
              filters={donationFilters}
              programOptions={programFilterOptions}
              activeProgram={donationProgramFilter}
              onProgramFilter={handleDonationProgramChange}
              totalCount={donations.length}
              totalPaidSum={totalVerifiedSum}
              loading={loading}
              active={donationStatusFilter}
              onFilter={setDonationStatusFilter}
              search={donationSearch}
              onSearch={setDonationSearch}
              refreshing={syncingGateway}
              onRefresh={handleSyncGateway}
            />
            <div className="hidden md:flex flex-col xl:flex-row justify-between items-stretch xl:items-center gap-3 bg-white p-4 rounded-xl border border-rule shadow-sm">
              {/* Filter Dropdowns: Status + Program */}
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="flex items-center gap-2">
                  <label htmlFor="donation-status-filter" className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Status
                  </label>
                  <select
                    id="donation-status-filter"
                    value={donationStatusFilter}
                    onChange={(e) => setDonationStatusFilter(e.target.value)}
                    className="h-10 pl-3 pr-8 rounded-xl border border-slate-200 bg-white hover:border-slate-300 focus:border-[#e0c179] focus:ring-2 focus:ring-[#e0c179]/30 text-xs sm:text-sm font-semibold text-navy outline-none cursor-pointer transition-all"
                  >
                    {donationFilters.map((item) => (
                      <option key={item.key} value={item.key}>
                        {item.label} ({item.count})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="donation-program-filter" className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Program
                  </label>
                  <select
                    id="donation-program-filter"
                    value={donationProgramFilter}
                    onChange={(e) => handleDonationProgramChange(e.target.value)}
                    className="h-10 pl-3 pr-8 rounded-xl border border-slate-200 bg-white hover:border-slate-300 focus:border-[#e0c179] focus:ring-2 focus:ring-[#e0c179]/30 text-xs sm:text-sm font-semibold text-navy outline-none cursor-pointer transition-all max-w-[260px]"
                  >
                    <option value="all">
                      All Programmes ({donations.length} &bull; {formatCompactINR(totalVerifiedSum)})
                    </option>
                    {programFilterOptions.map((prog) => (
                      <option key={prog.slug} value={prog.slug}>
                        {prog.title} ({prog.count} &bull; {formatCompactINR(prog.paidSum)})
                      </option>
                    ))}
                  </select>
                </div>

                {(donationStatusFilter !== "all" || donationProgramFilter !== "all" || donationSearch.trim() !== "") && (
                  <button
                    type="button"
                    onClick={() => {
                      setDonationStatusFilter("all");
                      handleDonationProgramChange("all");
                      setDonationSearch("");
                    }}
                    className="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 hover:text-navy transition cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>

              {/* Search Toolbar & Refresh Button */}
              <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
                <div className="relative flex-1 w-full group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#b98a2e] transition-colors">
                    <AdminIcon name="search" className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    placeholder="Search program, donor name, reference, phone, email..."
                    value={donationSearch}
                    onChange={(e) => setDonationSearch(e.target.value)}
                    className="w-full text-xs sm:text-sm pl-10 pr-9 py-2.5 bg-white border border-slate-200 hover:border-slate-300 focus:border-[#e0c179] focus:ring-2 focus:ring-[#e0c179]/30 rounded-xl text-slate-800 placeholder-slate-400 transition-all outline-none"
                  />
                  {donationSearch && (
                    <button
                      onClick={() => setDonationSearch("")}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 transition cursor-pointer"
                      title="Clear search"
                    >
                      <AdminIcon name="close" className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Refresh Button */}
                <button
                  onClick={handleSyncGateway}
                  disabled={syncingGateway}
                  className="inline-flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-gold hover:bg-gold-dark text-white text-xs font-semibold shadow-xs transition-all disabled:opacity-60 cursor-pointer whitespace-nowrap active:scale-95 shrink-0"
                  title="Refresh and check pending payments status from Cashfree"
                >
                  <AdminIcon name="refresh" className={`w-4 h-4 ${syncingGateway ? "animate-spin" : ""}`} />
                  <span>{syncingGateway ? "Refreshing..." : "Refresh"}</span>
                </button>
              </div>
            </div>
            </div>

            {/* Slim Real-Time Notification Strip (After Refresh/Sync Click) */}
            {syncBanner && syncBanner.show && (
              <div className="relative overflow-hidden bg-white text-slate-800 border border-slate-200/90 rounded-xl p-3 sm:px-4 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-fade-in">
                <div className="flex items-center space-x-3 flex-wrap gap-y-1">
                  <span className="flex h-2.5 w-2.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                  <span className="font-bold text-slate-900">Cashfree Gateway Audit:</span>
                  <span className="text-slate-600">{syncBanner.message}</span>
                  {syncBanner.summary && (
                    <div className="flex items-center gap-2 ml-1 flex-wrap">
                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md font-mono font-bold">
                        ₹{Number(syncBanner.summary.total_confirmed_amount).toLocaleString("en-IN")}.00 Confirmed
                      </span>
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-md text-[11px] font-semibold">
                        ✓ {syncBanner.summary.confirmed_count} Paid
                      </span>
                      {syncBanner.summary.failed_count > 0 && (
                        <span className="bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-md text-[11px] font-semibold">
                          ✕ {syncBanner.summary.failed_count} Failed
                        </span>
                      )}
                      {syncBanner.summary.still_pending_count > 0 && (
                        <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-md text-[11px] font-semibold">
                          ⏳ {syncBanner.summary.still_pending_count} Still Pending
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setSyncBanner(null)}
                  className="text-slate-400 hover:text-slate-700 text-xs px-2 py-1 rounded transition cursor-pointer self-end sm:self-auto"
                >
                  Dismiss ✕
                </button>
              </div>
            )}

            {/* Donations Ledger: Responsive Mobile Cards + Desktop Table */}
            {donationsIncomplete && (
              <p role="alert" className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                Some donations could not be loaded, so the list and totals here are not complete. Please reload the page.
              </p>
            )}
            <div ref={donationListRef} className="scroll-mt-24 md:bg-white md:shadow-sm md:border md:border-rule md:rounded-xl md:overflow-hidden">
              {/* Phones: one small card per donation, the rest is in the details popup */}
              <div className="md:hidden">
                {loading ? (
                  <div className="space-y-2.5" aria-hidden="true">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div key={i} className="flex items-center gap-3 px-4 py-3 bg-white border border-rule rounded-xl shadow-2xs">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm"><Loading on width="w-32">{null}</Loading></p>
                          <p className="text-lg leading-tight"><Loading on width="w-20">{null}</Loading></p>
                        </div>
                        <Skeleton className="h-6 w-14 shrink-0" />
                        <svg aria-hidden="true" className="w-4 h-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    ))}
                  </div>
                ) : filteredDonations.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-500 bg-white border border-rule rounded-xl">
                    {donationSearch
                      ? `No donation records found matching "${donationSearch}".`
                      : "No donation records found matching the selected filters."}
                  </div>
                ) : (
                  <ul className="space-y-2.5">
                    {pagedDonations.map((don) => {
                      const status =
                        don.payment_status === "verified"
                          ? { label: "Paid", style: "bg-emerald-100 text-emerald-800" }
                          : don.payment_status === "failed"
                            ? { label: "Failed", style: "bg-rose-100 text-rose-800" }
                            : { label: "Pending", style: "bg-amber-100 text-amber-800" };
                      return (
                        <li key={don.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedDonation(don)}
                            aria-haspopup="dialog"
                            className="w-full flex items-center gap-3 px-4 py-3 text-left bg-white border border-rule rounded-xl shadow-2xs active:bg-pearl transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-gold"
                          >
                            <span className="flex-1 min-w-0">
                              <span className="block truncate text-sm font-medium text-body">
                                {don.donor_name || don.donor?.name || "Donor"}
                              </span>
                              <span className="block text-lg leading-tight font-bold text-navy">
                                ₹{Number(don.amount).toLocaleString("en-IN")}
                              </span>
                            </span>
                            <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${status.style}`}>
                              {status.label}
                            </span>
                            <svg aria-hidden="true" className="w-4 h-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                            </svg>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Desktop Table View (md+) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="min-w-full divide-y divide-rule text-left text-xs table-fixed">
                  <thead className="bg-cream text-navy uppercase font-semibold">
                    <tr>
                      <th className="px-4 py-3.5 w-[160px]">Reference & Date</th>
                      <th className="px-4 py-3.5 w-[280px]">Donor Name & Contact</th>
                      <th className="px-4 py-3.5 w-[130px]">Program</th>
                      <th className="px-4 py-3.5 w-[130px]">Amount (INR)</th>
                      <th className="px-4 py-3.5 w-[130px]">80G Tax Exemption</th>
                      <th className="px-4 py-3.5 w-[170px]">Payment Status</th>
                      <th className="px-4 py-3.5 w-[110px] text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rule bg-white">
                    {loading ? (
                      [1, 2, 3, 4, 5, 6].map((i) => (
                        <tr key={i}>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <Skeleton className="h-3.5 w-28 rounded-full mb-1.5" />
                            <Skeleton className="h-2.5 w-20 rounded-full" />
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            <Skeleton className="h-3.5 w-32 rounded-full mb-1.5" />
                            <Skeleton className="h-2.5 w-40 rounded-full" />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <Skeleton className="h-5 w-20 rounded-md" />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <Skeleton className="h-4 w-24 rounded-md" />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <Skeleton className="h-4 w-16 rounded-md" />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <Skeleton className="h-6 w-20 rounded-full" />
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle text-right">
                            <Skeleton className="h-6 w-14 rounded-md ml-auto" />
                          </td>
                        </tr>
                      ))
                    ) : filteredDonations.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                          {donationSearch ? (
                            <span>
                              No donation records found matching &ldquo;<span className="font-semibold text-slate-700">{donationSearch}</span>&rdquo;.
                            </span>
                          ) : (
                            "No donation records found matching the selected filters."
                          )}
                        </td>
                      </tr>
                    ) : (
                      pagedDonations.map((don) => (
                        <tr key={don.id}>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <span className="font-mono font-bold text-navy">{don.reference}</span>
                            <p className="text-gray-400 text-[11px] mt-0.5">
                              {new Date(don.created_at).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </p>
                            {don.transaction_id && (
                              <p className="font-mono text-[10px] text-gray-400 truncate max-w-[140px] mt-0.5" title={don.transaction_id}>
                                ID: {don.transaction_id}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-middle">
                            <div className="flex items-center gap-1.5">
                              <p className="font-semibold text-navy truncate">{don.donor_name || don.donor?.name}</p>
                              {don.donor_id && (
                                <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[10px] font-mono font-medium bg-slate-100 text-slate-600 border border-slate-200" title={`Registered Donor ID #${don.donor_id}`}>
                                  #{don.donor_id}
                                </span>
                              )}
                            </div>
                            <p className="text-gray-500 truncate text-[11px]">{don.donor_email || don.donor?.email}</p>
                            <p className="text-[11px] text-gray-400">{displayMobile(don.donor_phone || don.donor?.phone)}</p>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            {getProgramBadge(don.designation)}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <span className="font-bold text-navy text-sm">
                              ₹{Number(don.amount).toLocaleString("en-IN")}.00
                            </span>
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            {don.wants_80g ? (
                              <div>
                                <span className="text-emerald-700 font-semibold">Yes (80G)</span>
                                {don.pan_masked && (
                                  <p className="font-mono text-gray-500 text-[11px] mt-0.5">
                                    PAN: {don.pan_masked}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-400">Standard</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 whitespace-nowrap align-middle">
                            <div className="flex flex-col items-start justify-center">
                              {don.payment_status === "verified" && (
                                <span className="w-[88px] h-6 inline-flex items-center justify-center rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-2xs">
                                  ✓ PAID
                                </span>
                              )}
                              {don.payment_status === "pending" && (
                                <span className="w-[88px] h-6 inline-flex items-center justify-center rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse shadow-2xs">
                                  ⏳ PENDING
                                </span>
                              )}
                              {don.payment_status === "failed" && (
                                <span className="w-[88px] h-6 inline-flex items-center justify-center rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs">
                                  ✕ FAILED
                                </span>
                              )}

                              {/* Dedicated subtitle slot with clean spacing, never overlapping */}
                              <div className="h-4 flex items-center mt-1.5 overflow-hidden">
                                {don.receipt_number && (
                                  <span className="text-[10px] text-gray-500 font-mono tracking-tight leading-none">
                                    {don.receipt_number}
                                  </span>
                                )}
                                {don.admin_notes && don.payment_status === "failed" && (
                                  <span className="text-[10px] text-rose-700 font-medium truncate max-w-[130px] leading-none" title={don.admin_notes}>
                                    {don.admin_notes}
                                  </span>
                                )}
                                {don.payment_status === "pending" && (
                                  <span className="text-[10px] text-amber-700 font-medium leading-none">
                                    In Checkout / Sync
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap align-middle">
                            <button
                              onClick={() => setSelectedDonation(don)}
                              className="w-[96px] h-[30px] inline-flex items-center justify-center space-x-1.5 rounded-md bg-pearl hover:bg-navy hover:text-white text-navy font-semibold text-xs border border-rule/80 transition-all shadow-2xs hover:shadow cursor-pointer active:scale-95 group shrink-0"
                              title="View donation details"
                            >
                              <svg
                                className="w-3.5 h-3.5 text-navy group-hover:text-gold transition-colors shrink-0"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth="2"
                                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                />
                              </svg>
                              <span>Details</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <Pagination
                page={currentDonationPage}
                pageSize={DONATIONS_PER_PAGE}
                total={filteredDonations.length}
                loading={loading}
                onChange={goToDonationPage}
                label="donations"
              />
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* DYNAMIC SECTION 3: FOUNDATION PROGRAMMES & DATABASE CONTROL CENTER        */}
        {/* (Backed by MySQL table `programms` with full Add/Edit/Status/Delete)      */}
        {/* ========================================================================= */}
        {activeTab === "programs" && (
          <div className="space-y-6">
            {/* Real-time Action Banner / Toast */}
            {programBanner && (
              <div
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-xs font-semibold shadow-xs transition-all animate-fade-in ${
                  programBanner.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-rose-50 text-rose-800 border-rose-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>{programBanner.type === "success" ? "✓" : "⚠"}</span>
                  <span>{programBanner.message}</span>
                </div>
                <button
                  onClick={() => setProgramBanner(null)}
                  className="text-slate-400 hover:text-slate-700 text-sm font-bold"
                >
                  &times;
                </button>
              </div>
            )}

            {/* Header / Intro Banner */}
            <div className="bg-white rounded-2xl border border-rule p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    MySQL Table: programms
                  </span>
                  <span className="text-xs text-slate-400">&bull;</span>
                  <span className="text-xs text-slate-500 font-medium">District Darbhanga, Bihar</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-navy mt-1">
                  Foundation Programmes & Database Control Center
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                  Manage foundation programmes stored in the <code>programms</code> table — create, edit, delete, or switch programmes between active and inactive.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  onClick={handleOpenAddProgram}
                  className="px-4 py-2.5 rounded-xl bg-gold hover:bg-gold-dark text-navy text-xs font-bold shadow-xs hover:shadow transition cursor-pointer flex items-center space-x-2 active:scale-95"
                >
                  <span className="text-sm">+</span>
                  <span>Add New Programme</span>
                </button>

                <button
                  onClick={() => {
                    setDonationSearch("");
                    navigateTab("amount");
                  }}
                  className="px-4 py-2.5 rounded-xl bg-navy hover:bg-navy-2 text-white text-xs font-semibold shadow-xs transition cursor-pointer flex items-center space-x-2"
                >
                  <span>All Donations &rarr;</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics Bar across all programmes */}
            {(() => {
              const activeCount = programsList.filter((p) => p.status === "active").length;
              const inactiveCount = programsList.filter((p) => p.status === "inactive").length;
              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
                    <span className="text-xs font-semibold text-slate-500 block uppercase">Total in Database</span>
                    <p className="text-xl font-bold text-navy mt-0.5"><Loading on={loading} width="w-5">{programsList.length}</Loading> Initiatives</p>
                    <p className="text-[11px] text-slate-500 mt-1">Stored in table <code>programms</code></p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
                    <span className="text-xs font-semibold text-slate-500 block uppercase">Active</span>
                    <p className="text-xl font-bold text-emerald-700 mt-0.5"><Loading on={loading} width="w-5">{activeCount}</Loading> Live on Website</p>
                    <p className="text-[11px] text-emerald-600 mt-1">Publicly accepting donations</p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
                    <span className="text-xs font-semibold text-slate-500 block uppercase">Inactive</span>
                    <p className="text-xl font-bold text-slate-600 mt-0.5"><Loading on={loading} width="w-5">{inactiveCount}</Loading> Inactive</p>
                    <p className="text-[11px] text-slate-500 mt-1">Hidden from public donation form</p>
                  </div>
                  <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs">
                    <span className="text-xs font-semibold text-slate-500 block uppercase">Settled Program Funds</span>
                    <p
                      className="text-xl font-bold text-emerald-700 mt-0.5"
                      title={loading ? undefined : `₹${totalVerifiedSum.toLocaleString("en-IN")}.00`}
                    >
                      <Loading on={loading} width="w-16">{formatCompactINR(totalVerifiedSum)}</Loading>
                    </p>
                    <p className="text-[11px] text-emerald-600 mt-1">100% routed to verified bank account</p>
                  </div>
                </div>
              );
            })()}

            {/* Filter & Search Bar */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all", label: "All Programmes", count: programsList.length },
                  { id: "active", label: "Active", count: programsList.filter((p) => p.status === "active").length },
                  { id: "inactive", label: "Inactive", count: programsList.filter((p) => p.status === "inactive").length },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setProgramFilter(f.id as "all" | "active" | "inactive")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
                      programFilter === f.id
                        ? "bg-navy text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      programFilter === f.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}>
                      <Loading on={loading} width="w-3">{f.count}</Loading>
                    </span>
                  </button>
                ))}
              </div>

              {/* Search Bar */}
              <div className="relative w-full sm:w-72">
                <input
                  type="text"
                  value={programSearch}
                  onChange={(e) => setProgramSearch(e.target.value)}
                  placeholder="Search by title, slug, location..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-navy"
                />
                <span className="absolute left-2.5 top-2 text-slate-400 text-xs">🔍</span>
                {programSearch && (
                  <button
                    onClick={() => setProgramSearch("")}
                    className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    &times;
                  </button>
                )}
              </div>
            </div>

            {/* Programmes Cards Grid */}
            {(() => {
              const displayList = programsList.filter((prog) => {
                const matchStatus = programFilter === "all" ? true : prog.status === programFilter;
                const q = programSearch.toLowerCase().trim();
                const matchSearch =
                  !q ||
                  prog.title.toLowerCase().includes(q) ||
                  prog.slug.toLowerCase().includes(q) ||
                  prog.tagline.toLowerCase().includes(q) ||
                  (prog.where_location && prog.where_location.toLowerCase().includes(q));
                return matchStatus && matchSearch;
              });

              if (loading && programsList.length === 0) {
                return (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-hidden="true">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 shadow-xs min-w-0">
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-5 w-32 mt-3" />
                        <Skeleton className="h-3.5 w-3/4 mt-2" />
                        <Skeleton className="h-3 w-full mt-4" />
                        <Skeleton className="h-3 w-5/6 mt-2" />
                        <div className="mt-4 bg-pearl/60 rounded-xl p-3.5 border border-rule/70 space-y-2.5">
                          <p className="text-xs font-bold text-slate-700 uppercase tracking-wide border-b border-rule/60 pb-2">
                            Live Donation Allocation
                          </p>
                          <div className="grid grid-cols-1 xs:grid-cols-3 gap-2.5">
                            {["Funds Raised:", "Donors:", "Pending Funds:"].map((label) => (
                              <div key={label}>
                                <span className="text-[10px] text-slate-500 uppercase block font-medium">{label}</span>
                                <Skeleton className="h-4 w-14 mt-1" />
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              }

              if (displayList.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center shadow-xs">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto text-xl mb-3">
                      📂
                    </div>
                    <h3 className="text-base font-bold text-navy">No Programmes Found</h3>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                      {programSearch
                        ? `No programmes matching "${programSearch}". Try clearing your search.`
                        : `No programmes with status "${programFilter}". Click below to add a new initiative.`}
                    </p>
                    <button
                      onClick={handleOpenAddProgram}
                      className="mt-4 px-4 py-2 rounded-xl bg-navy text-white text-xs font-semibold shadow-xs hover:bg-navy-2 transition"
                    >
                      + Add New Programme
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {displayList.map((prog) => {
                    const progDonations = donations.filter(
                      (d) =>
                        d.designation === prog.slug ||
                        (prog.slug === "environment" && (d.designation === "environment" || d.designation === "general"))
                    );
                    const verifiedSum = progDonations
                      .filter((d) => d.payment_status === "verified")
                      .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
                    const pendingSum = progDonations
                      .filter((d) => d.payment_status === "pending")
                      .reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
                    const donorsCount = progDonations.length;

                    const isActive = prog.status === "active";

                    return (
                      <div
                        key={prog.id || prog.slug}
                        className={`bg-white rounded-2xl border transition-all p-4 sm:p-6 flex flex-col justify-between shadow-xs hover:shadow-md min-w-0 ${
                          isActive ? "border-slate-200/90" : "border-slate-300 bg-slate-50/50 opacity-90"
                        }`}
                      >
                        <div>
                          {/* Top Bar: Badges, Status & Quick Controls */}
                          <div className="flex items-start justify-between gap-3 flex-wrap">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                {prog.since_year && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                    Since {prog.since_year}
                                  </span>
                                )}
                                {prog.where_location && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                                    📍 {prog.where_location}
                                  </span>
                                )}
                                <span className="text-[10px] text-slate-400 font-mono">
                                  slug: {prog.slug}
                                </span>
                              </div>

                              <h3 className="text-lg font-bold text-navy mt-1 flex items-center gap-2">
                                <span>{prog.title}</span>
                              </h3>
                              <p className="text-xs font-semibold text-gold-dark">
                                &ldquo;{prog.tagline}&rdquo;
                              </p>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-2 shrink-0">
                              {/* Edit Button */}
                              <button
                                onClick={() => handleOpenEditProgram(prog)}
                                className="w-8 h-8 rounded-lg border border-slate-200 hover:border-navy text-slate-600 hover:text-navy flex items-center justify-center transition cursor-pointer bg-white"
                                title="Edit Programme Details"
                              >
                                ✎
                              </button>

                              {/* Delete Button */}
                              <button
                                onClick={() => setDeletingProgram(prog)}
                                className="w-8 h-8 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 flex items-center justify-center transition cursor-pointer bg-white"
                                title="Delete Programme"
                              >
                                🗑
                              </button>
                            </div>
                          </div>

                          <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                            {prog.summary}
                          </p>

                          {prog.problem && (
                            <p className="text-[11px] text-slate-500 mt-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                              <strong className="text-slate-700">Problem Addressed: </strong>
                              {prog.problem}
                            </p>
                          )}

                          {/* Live Donation Funding Box */}
                          <div className="mt-4 bg-pearl/60 rounded-xl p-3.5 border border-rule/70 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule/60 pb-2">
                              <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                                Live Donation Allocation
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                Verified
                              </span>
                            </div>

                            <div className="grid grid-cols-1 xs:grid-cols-3 gap-2.5 text-left">
                              <div>
                                <span className="text-[10px] text-slate-500 uppercase block font-medium">Funds Raised:</span>
                                <span
                                  className="text-sm sm:text-base font-bold text-emerald-800"
                                  title={`₹${verifiedSum.toLocaleString("en-IN")}.00`}
                                >
                                  {formatCompactINR(verifiedSum)}
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 uppercase block font-medium">Donors:</span>
                                <span className="text-sm sm:text-base font-bold text-navy">
                                  {donorsCount} Donors
                                </span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 uppercase block font-medium">Pending Funds:</span>
                                <span
                                  className="text-sm sm:text-base font-bold text-amber-700"
                                  title={`Awaiting verification: ₹${pendingSum.toLocaleString("en-IN")}.00`}
                                >
                                  {formatCompactINR(pendingSum)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Facts preview if available */}
                          {prog.facts && Array.isArray(prog.facts) && prog.facts.length > 0 && (
                            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {prog.facts.slice(0, 3).map((s: { prefix?: string; value: number | string; suffix?: string; label: string }, idx: number) => (
                                <div key={idx} className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 text-center">
                                  <span className="text-xs font-bold text-navy block">
                                    {s.prefix || ""}{s.value}{s.suffix || ""}
                                  </span>
                                  <span className="text-[10px] text-slate-500 block leading-tight mt-0.5">
                                    {s.label}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Bottom Action Footer with Toggle & Links */}
                        <div className="mt-5 pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                          <StatusPillButton
                            status={prog.status}
                            updating={togglingProgramId === prog.id}
                            onClick={() => handleToggleProgramStatus(prog)}
                          />

                          <div className="flex items-center gap-2">
                            <a
                              href={
                                ["education", "health", "livelihoods", "environment"].includes(prog.slug)
                                  ? `${PUBLIC_SITE_URL}/programmes/${encodeURIComponent(prog.slug)}`
                                  : `${PUBLIC_SITE_URL}/programmes/view?slug=${encodeURIComponent(prog.slug)}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs font-semibold text-slate-600 hover:text-navy transition flex items-center space-x-1"
                            >
                              <span>Public Page</span>
                              <span>↗</span>
                            </a>

                            <button
                              onClick={() => {
                                setDonationSearch("");
                                navigateTab("amount", { programSlug: prog.slug });
                              }}
                              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-navy hover:bg-navy-2 text-white text-xs font-semibold transition cursor-pointer shadow-2xs hover:shadow active:scale-95"
                            >
                              <span>Donations &rarr;</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* ========================================================================= */}
        {/* DYNAMIC SECTION 4: GIFTPAY CARDS MANAGER                                  */}
        {/* (Backed by MySQL table `gift_pays` for Home page "What your gift pays")   */}
        {/* ========================================================================= */}
        {activeTab === "giftpay" && (
          <div className="space-y-6">
            {giftPayBanner && (
              <div
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 text-xs font-semibold shadow-xs transition-all animate-fade-in ${
                  giftPayBanner.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-rose-50 text-rose-800 border-rose-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>{giftPayBanner.type === "success" ? "✓" : "⚠"}</span>
                  <span>{giftPayBanner.message}</span>
                </div>
                <button
                  onClick={() => setGiftPayBanner(null)}
                  className="text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
                >
                  &times;
                </button>
              </div>
            )}

            {/* Header */}
            <div className="bg-white rounded-2xl border border-rule p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-navy">
                  GiftPay Impact Cards
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                  Create, edit, set active or inactive, or remove donation impact cards for supporters. Configure preset amounts, impact descriptions in English &amp; Hindi, display order, and target programmes.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  onClick={handleOpenAddGiftPay}
                  className="px-4 py-2.5 rounded-xl bg-gold hover:bg-gold-dark text-navy text-xs font-bold shadow-xs hover:shadow transition cursor-pointer flex items-center space-x-2 active:scale-95"
                >
                  <span className="text-sm">+</span>
                  <span>Add Gift Card</span>
                </button>

                <a
                  href={`${PUBLIC_SITE_URL}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-navy hover:bg-navy-2 text-white text-xs font-semibold shadow-xs transition flex items-center space-x-1.5"
                >
                  <span>View Home Page</span>
                  <span>↗</span>
                </a>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all", label: "All Cards", count: giftPaysList.length },
                  { id: "active", label: "Active", count: giftPaysList.filter((g) => g.status === "active").length },
                  { id: "inactive", label: "Inactive", count: giftPaysList.filter((g) => g.status === "inactive").length },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setGiftPayFilter(f.id as "all" | "active" | "inactive")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
                      giftPayFilter === f.id
                        ? "bg-navy text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      giftPayFilter === f.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}>
                      <Loading on={loading} width="w-3">{f.count}</Loading>
                    </span>
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <input
                  type="text"
                  value={giftPaySearch}
                  onChange={(e) => setGiftPaySearch(e.target.value)}
                  placeholder="Search amount, covers, programme..."
                  className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-navy"
                />
                <span className="absolute left-2.5 top-1.5 text-slate-400 text-xs">🔍</span>
                {giftPaySearch && (
                  <button
                    onClick={() => setGiftPaySearch("")}
                    className="absolute right-2 top-1 text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
                  >
                    &times;
                  </button>
                )}
              </div>
            </div>

            {/* GiftPay Cards Grid */}
            {(() => {
              const displayGiftCards = giftPaysList.filter((g) => {
                const matchStatus = giftPayFilter === "all" ? true : g.status === giftPayFilter;
                const q = giftPaySearch.toLowerCase().trim();
                const matchSearch =
                  !q ||
                  String(g.amount).includes(q) ||
                  g.covers.toLowerCase().includes(q) ||
                  (g.covers_hi && g.covers_hi.toLowerCase().includes(q)) ||
                  g.programme_slug.toLowerCase().includes(q);
                return matchStatus && matchSearch;
              });

              if (loading && giftPaysList.length === 0) {
                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
                        <Skeleton className="h-8 w-24" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-8 w-full mt-4" />
                      </div>
                    ))}
                  </div>
                );
              }

              if (displayGiftCards.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center shadow-xs">
                    <h3 className="text-base font-bold text-navy">No GiftPay Cards Found</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {giftPaySearch
                        ? `No cards matching "${giftPaySearch}".`
                        : "Click below to add your first GiftPay impact card."}
                    </p>
                    <button
                      onClick={handleOpenAddGiftPay}
                      className="mt-4 px-4 py-2 rounded-xl bg-navy text-white text-xs font-semibold shadow-xs hover:bg-navy-2 transition cursor-pointer"
                    >
                      + Add Gift Card
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
                  {displayGiftCards.map((item) => {
                    const isActive = item.status === "active";
                    return (
                      <div
                        key={item.id}
                        className={`bg-white rounded-2xl border p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-all min-w-0 ${
                          isActive ? "border-slate-200/90" : "border-slate-300 bg-slate-50/60 opacity-85"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-2xl font-extrabold text-navy tracking-tight">
                              ₹{Number(item.amount).toLocaleString("en-IN")}
                            </span>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() => handleOpenEditGiftPay(item)}
                                className="w-7 h-7 rounded-lg border border-slate-200 hover:border-navy text-slate-600 hover:text-navy flex items-center justify-center transition cursor-pointer bg-white text-xs"
                                title="Edit GiftPay Card"
                              >
                                ✎
                              </button>
                              <button
                                onClick={() => setDeletingGiftPay(item)}
                                className="w-7 h-7 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 flex items-center justify-center transition cursor-pointer bg-white text-xs"
                                title="Delete GiftPay Card"
                              >
                                🗑
                              </button>
                            </div>
                          </div>

                          <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                            {getProgramBadge(item.programme_slug)}
                            <span className="text-[10px] font-mono text-slate-400">
                              #{item.sort_order}
                            </span>
                          </div>

                          <p className="text-xs text-slate-700 mt-3 leading-relaxed">
                            {item.covers}
                          </p>
                          {item.covers_hi && (
                            <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed border-t border-slate-100 pt-1.5">
                              {item.covers_hi}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-start">
                          <StatusPillButton
                            status={item.status}
                            updating={togglingGiftPayId === item.id}
                            onClick={() => handleToggleGiftPayStatus(item)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 5: TESTIMONIALS ("In Their Words" Carousel Management)                 */}
        {/* ========================================================================= */}
        {activeTab === "testimonials" && (
          <div className="space-y-6">
            {testimonialBanner && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-center justify-between shadow-xs ${
                  testimonialBanner.type === "success"
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-rose-50 border-rose-200 text-rose-900"
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span>{testimonialBanner.type === "success" ? "✓" : "⚠️"}</span>
                  <span className="font-medium">{testimonialBanner.message}</span>
                </div>
                <button
                  onClick={() => setTestimonialBanner(null)}
                  className="text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
                >
                  &times;
                </button>
              </div>
            )}

            {/* Header */}
            <div className="bg-white rounded-2xl border border-rule p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-navy">
                  Testimonials
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                  Manage donor, CSR partner, and volunteer testimonials shown in the &ldquo;Why people stay with us.&rdquo; carousel on the home page.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  onClick={handleOpenAddTestimonial}
                  className="px-4 py-2.5 rounded-xl bg-gold hover:bg-gold-dark text-navy text-xs font-bold shadow-xs hover:shadow transition cursor-pointer flex items-center space-x-2 active:scale-95"
                >
                  <span className="text-sm">+</span>
                  <span>Add Testimonial</span>
                </button>

                <a
                  href={`${PUBLIC_SITE_URL}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-xl bg-navy hover:bg-navy-2 text-white text-xs font-semibold shadow-xs transition flex items-center space-x-1.5"
                >
                  <span>View Home Page</span>
                  <span>↗</span>
                </a>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "all", label: "All", count: testimonialsList.length },
                  { id: "active", label: "Active", count: testimonialsList.filter((t) => t.status === "active").length },
                  { id: "inactive", label: "Inactive", count: testimonialsList.filter((t) => t.status === "inactive").length },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setTestimonialFilter(f.id as "all" | "active" | "inactive")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
                      testimonialFilter === f.id
                        ? "bg-navy text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <span>{f.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      testimonialFilter === f.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                    }`}>
                      <Loading on={loading} width="w-3">{f.count}</Loading>
                    </span>
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72">
                <input
                  type="text"
                  value={testimonialSearch}
                  onChange={(e) => setTestimonialSearch(e.target.value)}
                  placeholder="Search name, role, quote..."
                  className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-navy"
                />
                <span className="absolute left-2.5 top-1.5 text-slate-400 text-xs">🔍</span>
                {testimonialSearch && (
                  <button
                    onClick={() => setTestimonialSearch("")}
                    className="absolute right-2 top-1 text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
                  >
                    &times;
                  </button>
                )}
              </div>
            </div>

            {/* Testimonials Cards Grid */}
            {(() => {
              const displayTestimonials = testimonialsList.filter((t) => {
                const matchStatus = testimonialFilter === "all" ? true : t.status === testimonialFilter;
                const q = testimonialSearch.toLowerCase().trim();
                const matchSearch =
                  !q ||
                  t.name.toLowerCase().includes(q) ||
                  (t.name_hi && t.name_hi.toLowerCase().includes(q)) ||
                  t.role.toLowerCase().includes(q) ||
                  (t.role_hi && t.role_hi.toLowerCase().includes(q)) ||
                  t.quote.toLowerCase().includes(q) ||
                  (t.quote_hi && t.quote_hi.toLowerCase().includes(q));
                return matchStatus && matchSearch;
              });

              if (loading && testimonialsList.length === 0) {
                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
                        <Skeleton className="h-5 w-8" />
                        <Skeleton className="h-16 w-full" />
                        <Skeleton className="h-8 w-1/2" />
                      </div>
                    ))}
                  </div>
                );
              }

              if (displayTestimonials.length === 0) {
                return (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center shadow-xs">
                    <h3 className="text-base font-bold text-navy">No Testimonials Found</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      {testimonialSearch
                        ? `No testimonials matching "${testimonialSearch}".`
                        : "Click below to add your first supporter testimonial."}
                    </p>
                    <button
                      onClick={handleOpenAddTestimonial}
                      className="mt-4 px-4 py-2 rounded-xl bg-navy text-white text-xs font-semibold shadow-xs hover:bg-navy-2 transition cursor-pointer"
                    >
                      + Add Testimonial
                    </button>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {displayTestimonials.map((item) => {
                    const isActive = item.status === "active";
                    const initials = item.name
                      .replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, "")
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase();
                    return (
                      <div
                        key={item.id}
                        className={`bg-white rounded-2xl border p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-all min-w-0 ${
                          isActive ? "border-slate-200/90" : "border-slate-300 bg-slate-50/60 opacity-85"
                        }`}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-2xl leading-none font-serif text-gold-dark font-bold select-none">
                                &ldquo;
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">
                                #{item.sort_order}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                onClick={() => handleOpenEditTestimonial(item)}
                                className="w-7 h-7 rounded-lg border border-slate-200 hover:border-navy text-slate-600 hover:text-navy flex items-center justify-center transition cursor-pointer bg-white text-xs"
                                title="Edit Testimonial"
                              >
                                ✎
                              </button>
                              <button
                                onClick={() => setDeletingTestimonial(item)}
                                className="w-7 h-7 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 flex items-center justify-center transition cursor-pointer bg-white text-xs"
                                title="Delete Testimonial"
                              >
                                🗑
                              </button>
                            </div>
                          </div>

                          <p className="text-xs sm:text-sm text-slate-800 mt-2.5 leading-relaxed font-medium">
                            {item.quote}
                          </p>
                          {item.quote_hi && (
                            <p className="text-[11px] text-slate-500 mt-2 leading-relaxed border-t border-slate-100 pt-2">
                              {item.quote_hi}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-full bg-cream text-gold-dark font-bold flex items-center justify-center text-xs shrink-0 border border-gold/30">
                              {initials || "TM"}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-navy truncate">
                                {item.name}
                                {item.name_hi ? ` (${item.name_hi})` : ""}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {item.role}
                              </p>
                            </div>
                          </div>

                          <StatusPillButton
                            status={item.status}
                            updating={togglingTestimonialId === item.id}
                            onClick={() => handleToggleTestimonialStatus(item)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

      </main>
    </div>

      {/* Review Enquiry Modal */}
      {SHOW_INQUIRIES && selectedEnquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg max-w-lg w-full p-6 space-y-4 shadow-xl border border-rule">
            <div className="flex justify-between items-center border-b border-rule pb-3">
              <h3 className="font-bold text-navy text-lg">Inquiry Details</h3>
              <button
                onClick={() => setSelectedEnquiry(null)}
                className="text-gray-400 hover:text-navy text-xl"
              >
                &times;
              </button>
            </div>

            <div className="text-xs space-y-2">
              <p><strong>From:</strong> {selectedEnquiry.name} ({selectedEnquiry.email})</p>
              <p><strong>Phone:</strong> {displayMobile(selectedEnquiry.phone) || "Not provided"}</p>
              <p><strong>Type:</strong> <span className="uppercase font-bold">{selectedEnquiry.type}</span></p>
              <div className="p-3 bg-pearl rounded border border-rule text-body mt-2 text-sm leading-relaxed">
                {selectedEnquiry.message}
              </div>
            </div>

            <div className="border-t border-rule pt-4 flex justify-between items-center">
              <span className="text-xs text-gray-500">Change Status:</span>
              <div className="flex space-x-2">
                <button
                  disabled={updatingEnquiry}
                  onClick={() => handleUpdateEnquiryStatus("reviewed")}
                  className="px-3 py-1.5 rounded text-xs bg-blue-700 text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  Mark Reviewed
                </button>
                <button
                  disabled={updatingEnquiry}
                  onClick={() => handleUpdateEnquiryStatus("resolved")}
                  className="px-3 py-1.5 rounded text-xs bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  Mark Resolved
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Donation Details Modal (Eye Icon Popup) */}
      {selectedDonation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedDonation(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 space-y-3.5 shadow-2xl border border-rule">
            {/* Modal Header */}
            <div className="flex justify-between items-start border-b border-rule pb-3">
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2">
                  <span className="px-1.5 py-0.5 rounded bg-navy text-gold text-xs font-bold">RIF</span>
                  <h3 className="font-bold text-navy text-lg">
                    Donation Details
                  </h3>
                </div>
                <p className="text-xs text-gray-500 font-mono">
                  Reference: <span className="text-navy font-bold">{selectedDonation.reference}</span> &bull; ID #{selectedDonation.id}
                </p>
              </div>

              <div className="flex items-center space-x-2">
                {selectedDonation.payment_status === "verified" && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                    ✓ PAID
                  </span>
                )}
                {selectedDonation.payment_status === "pending" && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
                    ⏳ PENDING
                  </span>
                )}
                {selectedDonation.payment_status === "failed" && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
                    ✕ FAILED
                  </span>
                )}

                <button
                  onClick={() => setSelectedDonation(null)}
                  className="w-7 h-7 rounded-full bg-pearl hover:bg-gray-200 text-gray-500 hover:text-navy flex items-center justify-center text-lg font-bold transition cursor-pointer"
                  title="Close"
                >
                  &times;
                </button>
              </div>
            </div>

            {/* Status Feedback Banner */}
            {selectedDonation.payment_status === "verified" && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200/90 py-2.5 px-3.5 flex items-center space-x-3">
                <div className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 font-bold text-xs">
                  ✓
                </div>
                <div className="text-xs">
                  <span className="font-bold text-emerald-900">Payment Successful</span>
                  <span className="text-emerald-700 ml-2">
                    Receipt: <span className="font-mono font-bold text-navy">{selectedDonation.receipt_number || `RCPT-2026-${String(selectedDonation.id).padStart(4, "0")}`}</span> &bull; Verified in State Bank of India account
                  </span>
                </div>
              </div>
            )}

            {selectedDonation.payment_status === "failed" && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 py-2.5 px-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-rose-900 font-bold">
                    <span className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0 text-xs font-bold">✕</span>
                    <span>Payment Failed</span>
                  </div>
                  <span className="font-mono text-[11px] text-rose-700 font-bold">
                    {selectedDonation.admin_notes?.includes("[Code: ")
                      ? selectedDonation.admin_notes.split("[Code: ")[1]?.replace("]", "")
                      : "Declined"}
                  </span>
                </div>
                <p className="text-rose-800 text-[11px]">
                  {selectedDonation.admin_notes || "Payment cancelled by donor or declined by issuing bank."}
                </p>
                <div className="flex flex-wrap gap-2 pt-0.5">
                  <a
                    href={`tel:+${mobileForLink(selectedDonation.donor_phone)}`}
                    className="px-2.5 py-1 rounded bg-rose-700 hover:bg-rose-800 text-white text-[11px] font-medium transition"
                  >
                    📞 Call
                  </a>
                  <a
                    href={`https://wa.me/${mobileForLink(selectedDonation.donor_phone)}?text=${encodeURIComponent(
                      `Namaste ${selectedDonation.donor_name}, thank you for supporting Radiant India Foundation. We noticed your contribution of ₹${Number(
                        selectedDonation.amount
                      ).toLocaleString("en-IN")} did not complete. Would you like assistance?`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-medium transition"
                  >
                    💬 WhatsApp
                  </a>
                  <a
                    href={`mailto:${selectedDonation.donor_email}?subject=${encodeURIComponent(
                      "Radiant India Foundation - Donation Assistance"
                    )}`}
                    className="px-2.5 py-1 rounded bg-navy hover:bg-navy-2 text-white text-[11px] font-medium transition"
                  >
                    ✉️ Email
                  </a>
                </div>
              </div>
            )}

            {selectedDonation.payment_status === "pending" && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 py-2.5 px-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center space-x-2 text-amber-900 font-bold">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                  <span>Payment In Progress / Awaiting Confirmation</span>
                </div>
                <button
                  onClick={() => handleSyncSingle(selectedDonation.id)}
                  disabled={syncingDonationId === selectedDonation.id}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {syncingDonationId === selectedDonation.id ? "Checking..." : "Check Status"}
                </button>
              </div>
            )}

            {/* 2-Column Clean Details Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              {/* Card A: Donor Details */}
              <div className="bg-pearl/50 rounded-xl p-3.5 border border-rule space-y-2.5">
                <div className="flex items-center space-x-1.5 border-b border-rule/60 pb-1.5">
                  <AdminIcon name="user" className="w-4 h-4 text-navy" />
                  <h4 className="font-bold text-navy text-xs uppercase tracking-wider">Donor Details</h4>
                </div>

                <div className="space-y-1.5">
                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Name:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-navy text-sm">{selectedDonation.donor_name}</span>
                      {selectedDonation.donor_id && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-50 text-blue-700 border border-blue-200">
                          Donor ID: #{selectedDonation.donor_id}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Email:</span>
                    <a
                      href={`mailto:${selectedDonation.donor_email}`}
                      className="font-medium text-navy hover:underline break-all"
                    >
                      {selectedDonation.donor_email}
                    </a>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Phone:</span>
                    <a
                      href={`tel:+${mobileForLink(selectedDonation.donor_phone)}`}
                      className="font-medium text-navy hover:underline"
                    >
                      {displayMobile(selectedDonation.donor_phone)}
                    </a>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Address:</span>
                    <span className="text-gray-700 leading-snug block">
                      {selectedDonation.donor_address || "Not provided / Online checkout"}
                    </span>
                  </div>

                  <div className="pt-1 flex items-center justify-between border-t border-rule/40 text-[11px]">
                    <span className="text-gray-500">Citizenship:</span>
                    <span className="font-semibold text-navy">
                      {selectedDonation.is_indian_citizen ? "Indian Citizen (80G Eligible)" : "Foreign / NRI"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card B: Payment Details */}
              <div className="bg-pearl/50 rounded-xl p-3.5 border border-rule space-y-2.5">
                <div className="flex items-center space-x-1.5 border-b border-rule/60 pb-1.5">
                  <AdminIcon name="donations" className="w-4 h-4 text-navy" />
                  <h4 className="font-bold text-navy text-xs uppercase tracking-wider">Payment Details</h4>
                </div>

                <div className="space-y-1.5">
                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Amount:</span>
                    <span className="font-bold text-emerald-800 text-lg">
                      ₹{Number(selectedDonation.amount).toLocaleString("en-IN")}.00 {selectedDonation.currency}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Program:</span>
                    <div className="mt-1">
                      {getProgramBadge(selectedDonation.designation)}
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Payment Method:</span>
                    <span className="font-semibold text-navy uppercase text-xs">
                      {selectedDonation.payment_method === "cashfree"
                        ? "Cashfree Gateway (Online)"
                        : selectedDonation.payment_method === "razorpay"
                          ? "Razorpay Gateway (Online)"
                          : (selectedDonation.payment_method || "online").replace(/_/g, " ")}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-gray-500 block uppercase">Transaction ID:</span>
                    <span className="font-mono text-gray-700 text-xs break-all">
                      {selectedDonation.transaction_id || "Not assigned"}
                    </span>
                  </div>

                  <div className="pt-1 flex items-center justify-between border-t border-rule/40 text-[11px]">
                    <span className="text-gray-500">Date:</span>
                    <span className="text-gray-700">
                      {new Date(selectedDonation.created_at).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {selectedDonation.verified_at && (
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-gray-500">Verified Date:</span>
                      <span className="text-emerald-700 font-medium">
                        {new Date(selectedDonation.verified_at).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Section 3: 80G Tax Exemption */}
            <div className="p-3 bg-white rounded-xl border border-rule shadow-2xs space-y-1.5 text-xs">
              <div className="flex items-center justify-between border-b border-rule/50 pb-1.5">
                <span className="font-bold text-navy flex items-center space-x-1.5 text-xs">
                  <AdminIcon name="shield" className="w-3.5 h-3.5 text-purple-700" />
                  <span>80G Tax Exemption</span>
                </span>
                <span className="font-mono text-[10px] text-gray-500">
                  Approval: {siteSettings?.section_80g || DEFAULT_SITE_SETTINGS.section_80g}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
                <div>
                  <span className="text-[10px] text-gray-500 block uppercase">80G Certificate:</span>
                  <span className={`font-semibold ${selectedDonation.wants_80g ? "text-emerald-700" : "text-gray-600"}`}>
                    {selectedDonation.wants_80g ? "Yes (Claimed)" : "Standard"}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-gray-500 block uppercase">PAN:</span>
                  <span className="font-mono font-bold text-navy">
                    {selectedDonation.pan_masked || "Not Registered"}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] text-gray-500 block uppercase">Tax Relief:</span>
                  <span className="text-gray-700">50% Relief (Sec 80G)</span>
                </div>
              </div>
            </div>

            {/* Modal Actions Footer */}
            <div className="flex flex-col sm:flex-row justify-between items-center gap-2 pt-2.5 border-t border-rule">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(
                    `Radiant India Foundation - Donation Details\nRef: ${selectedDonation.reference}\nDonor: ${selectedDonation.donor_name} (${selectedDonation.donor_email}, ${displayMobile(selectedDonation.donor_phone)})\nAmount: ₹${selectedDonation.amount}\nStatus: ${selectedDonation.payment_status}\nTransaction ID: ${selectedDonation.transaction_id || "N/A"}\nNotes: ${selectedDonation.admin_notes || "N/A"}`
                  );
                  setCopiedDetails(true);
                  setTimeout(() => setCopiedDetails(false), 2000);
                }}
                className="px-3 py-1.5 rounded text-xs bg-pearl hover:bg-gray-200 text-navy font-medium border border-rule transition cursor-pointer"
              >
                {copiedDetails ? "✓ Copied to Clipboard" : "📋 Copy Details"}
              </button>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setSelectedDonation(null)}
                  className="px-4 py-1.5 text-xs bg-navy hover:bg-navy-2 text-white rounded-md font-medium transition cursor-pointer shadow-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ADD / EDIT PROGRAMME MODAL                                                */}
      {/* ========================================================================= */}
      {isProgramModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmittingProgram) setIsProgramModalOpen(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200/90 space-y-4 relative">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  MySQL Database: programms
                </span>
                <h3 className="text-lg font-bold text-navy mt-1">
                  {programModalMode === "add" ? "Create New Foundation Programme" : `Edit: ${programFormData.title}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsProgramModalOpen(false)}
                disabled={isSubmittingProgram}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center text-sm font-bold transition cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Error Banner */}
            {programModalErrors.form && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs">
                {programModalErrors.form}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSaveProgram} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Title */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Programme Title <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={programFormData.title || ""}
                    onChange={(e) => {
                      const title = e.target.value;
                      setProgramFormData((prev) => ({
                        ...prev,
                        title,
                        slug: programModalMode === "add" && (!prev.slug || prev.slug === "")
                          ? title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
                          : prev.slug,
                      }));
                    }}
                    placeholder="e.g. Clean Water & Sanitation"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800"
                  />
                  {programModalErrors.title && (
                    <p className="text-[11px] text-rose-500 mt-0.5">{programModalErrors.title}</p>
                  )}
                </div>

                {/* Slug */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    URL Slug (Unique Identifier)
                  </label>
                  <input
                    type="text"
                    value={programFormData.slug || ""}
                    onChange={(e) => setProgramFormData({ ...programFormData, slug: e.target.value })}
                    placeholder="e.g. clean-water"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800 font-mono"
                  />
                </div>
              </div>

              {/* Tagline */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Tagline / Catchphrase <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={programFormData.tagline || ""}
                  onChange={(e) => setProgramFormData({ ...programFormData, tagline: e.target.value })}
                  placeholder="e.g. Safe drinking water for every rural school."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800"
                />
                {programModalErrors.tagline && (
                  <p className="text-[11px] text-rose-500 mt-0.5">{programModalErrors.tagline}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Location */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Target Blocks / Region
                  </label>
                  <input
                    type="text"
                    value={programFormData.where_location || ""}
                    onChange={(e) => setProgramFormData({ ...programFormData, where_location: e.target.value })}
                    placeholder="e.g. Keoti & Jale blocks"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800"
                  />
                </div>

                {/* Since Year */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Active Since (Year)
                  </label>
                  <input
                    type="text"
                    value={programFormData.since_year || ""}
                    onChange={(e) => setProgramFormData({ ...programFormData, since_year: e.target.value })}
                    placeholder="e.g. 2026"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800"
                  />
                </div>

                {/* Status */}
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Current Status
                  </label>
                  <select
                    value={programFormData.status || "active"}
                    onChange={(e) => setProgramFormData({ ...programFormData, status: e.target.value as "active" | "inactive" })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800 bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Summary */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Summary / Overview <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={programFormData.summary || ""}
                  onChange={(e) => setProgramFormData({ ...programFormData, summary: e.target.value })}
                  placeholder="Provide a detailed summary of what this mission does on the ground..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800 leading-relaxed"
                />
                {programModalErrors.summary && (
                  <p className="text-[11px] text-rose-500 mt-0.5">{programModalErrors.summary}</p>
                )}
              </div>

              {/* Problem */}
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Problem Addressed (Optional)
                </label>
                <textarea
                  rows={2}
                  value={programFormData.problem || ""}
                  onChange={(e) => setProgramFormData({ ...programFormData, problem: e.target.value })}
                  placeholder="What local challenges does this programme tackle?"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-hidden focus:border-navy text-slate-800 leading-relaxed"
                />
              </div>

              {/* Modal Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsProgramModalOpen(false)}
                  disabled={isSubmittingProgram}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingProgram}
                  className="px-5 py-2 rounded-xl bg-navy hover:bg-navy-2 text-white font-semibold shadow-xs hover:shadow transition cursor-pointer flex items-center space-x-2"
                >
                  {isSubmittingProgram && <span className="animate-spin">↻</span>}
                  <span>{programModalMode === "add" ? "Save to Database" : "Update Programme"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE CONFIRMATION MODAL                                                 */}
      {/* ========================================================================= */}
      {deletingProgram && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isDeletingProgram) setDeletingProgram(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200/90 space-y-4 text-center relative">
            <button
              onClick={() => setDeletingProgram(null)}
              className="absolute top-4 right-4 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center text-sm font-bold transition cursor-pointer"
            >
              &times;
            </button>

            {/* Glowing Trash Icon */}
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center text-2xl shadow-xs">
              🗑
            </div>

            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                Delete Programme?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed px-2">
                Are you sure you want to delete <strong className="text-navy">&ldquo;{deletingProgram.title}&rdquo;</strong> from the MySQL <code>programms</code> table?
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingProgram(null)}
                disabled={isDeletingProgram}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteProgram}
                disabled={isDeletingProgram}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs hover:shadow transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isDeletingProgram && <span className="animate-spin">↻</span>}
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit GiftPay Card Modal */}
      {isGiftPayModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl border border-rule">
            <div className="flex items-center justify-between border-b border-rule pb-3 mb-4">
              <div>
                <h3 className="text-lg font-bold text-navy">
                  {giftPayModalMode === "add" ? "Add New GiftPay Card" : "Edit GiftPay Card"}
                </h3>
                <p className="text-xs text-slate-500">
                  Set preset amount, impact summary, and linked programme.
                </p>
              </div>
              <button
                onClick={() => setIsGiftPayModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-navy flex items-center justify-center font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>

            {giftPayModalErrors.form && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
                {giftPayModalErrors.form}
              </div>
            )}

            <form onSubmit={handleSaveGiftPay} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy mb-1">
                    Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={100}
                    step={50}
                    value={giftPayFormData.amount ?? ""}
                    onChange={(e) => setGiftPayFormData((f) => ({ ...f, amount: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-navy focus:outline-hidden focus:border-navy"
                    placeholder="500"
                  />
                  {giftPayModalErrors.amount && (
                    <p className="text-[11px] text-rose-600 mt-1">{giftPayModalErrors.amount}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy mb-1">
                    Target Programme <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={giftPayFormData.programme_slug || "education"}
                    onChange={(e) => setGiftPayFormData((f) => ({ ...f, programme_slug: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-navy font-semibold focus:outline-hidden focus:border-navy bg-white"
                  >
                    {(programsList.length > 0
                      ? programsList
                      : [
                          { slug: "education", title: "Education" },
                          { slug: "health", title: "Health" },
                          { slug: "livelihoods", title: "Women's Livelihoods" },
                          { slug: "environment", title: "Environment" },
                        ]
                    ).map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                  {giftPayModalErrors.programme_slug && (
                    <p className="text-[11px] text-rose-600 mt-1">{giftPayModalErrors.programme_slug}</p>
                  )}
                </div>
              </div>

              {(() => {
                const selectedSlug = (giftPayFormData.programme_slug || "education").toLowerCase();
                const selectedProg = programsList.find((p) => p.slug.toLowerCase() === selectedSlug);
                const placeholders: Record<string, { en: string; hi: string }> = {
                  education: {
                    en: "e.g. A complete school kit: uniform, shoes, bag and books",
                    hi: "जैसे: एक बच्चे की पूरी स्कूल किट: यूनिफॉर्म, जूते, बैग और किताबें",
                  },
                  health: {
                    en: "e.g. Medicines for one diabetic patient for a month",
                    hi: "जैसे: एक मधुमेह रोगी के लिए एक महीने की दवाइयाँ",
                  },
                  livelihoods: {
                    en: "e.g. A sewing machine for a woman starting her own work",
                    hi: "जैसे: अपना काम शुरू करने वाली एक महिला के लिए सिलाई मशीन",
                  },
                  environment: {
                    en: "e.g. Planting and caring for 25 saplings for one year",
                    hi: "जैसे: एक वर्ष तक 25 पौधे लगाने और उनकी देखभाल के लिए",
                  },
                };
                const match = placeholders[selectedSlug] || {
                  en: `e.g. Direct support for ${selectedProg?.title || "this programme"}`,
                  hi: `जैसे: ${selectedProg?.title || "इस कार्यक्रम"} के अंतर्गत प्रत्यक्ष सहायता`,
                };
                return (
                  <BilingualTextarea
                    englishLabel="Impact Description (English)"
                    hindiLabel="Impact Description (Hindi — optional)"
                    englishValue={giftPayFormData.covers || ""}
                    hindiValue={giftPayFormData.covers_hi || ""}
                    onEnglishChange={(covers) => setGiftPayFormData((f) => ({ ...f, covers }))}
                    onHindiChange={(covers_hi) => setGiftPayFormData((f) => ({ ...f, covers_hi }))}
                    englishPlaceholder={match.en}
                    hindiPlaceholder={match.hi}
                    englishError={giftPayModalErrors.covers}
                    required
                    rows={2}
                  />
                );
              })()}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-navy mb-1">Status</label>
                  <select
                    value={giftPayFormData.status || "active"}
                    onChange={(e) =>
                      setGiftPayFormData((f) => ({ ...f, status: e.target.value as "active" | "inactive" }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-navy font-semibold bg-white focus:outline-hidden focus:border-navy"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-navy mb-1">Display Order</label>
                  <input
                    type="number"
                    min={0}
                    value={giftPayFormData.sort_order ?? 0}
                    onChange={(e) => setGiftPayFormData((f) => ({ ...f, sort_order: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-navy focus:outline-hidden focus:border-navy"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsGiftPayModalOpen(false)}
                  disabled={isSubmittingGiftPay}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingGiftPay}
                  className="px-5 py-2 rounded-xl bg-navy hover:bg-navy-2 text-white text-xs font-semibold shadow-xs transition cursor-pointer flex items-center gap-1.5"
                >
                  {isSubmittingGiftPay && <span className="animate-spin">↻</span>}
                  <span>{giftPayModalMode === "add" ? "Create Gift Card" : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete GiftPay Confirmation Modal */}
      {deletingGiftPay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200/90 space-y-4 text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center text-2xl shadow-xs">
              🗑
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                Delete GiftPay Card?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed px-2">
                Are you sure you want to delete the <strong className="text-navy">₹{deletingGiftPay.amount.toLocaleString("en-IN")}</strong> GiftPay card?
              </p>
            </div>
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingGiftPay(null)}
                disabled={isDeletingGiftPay}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteGiftPay}
                disabled={isDeletingGiftPay}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs hover:shadow transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isDeletingGiftPay && <span className="animate-spin">↻</span>}
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Testimonial Modal */}
      {isTestimonialModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSubmittingTestimonial) setIsTestimonialModalOpen(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200/90 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-navy">
                  {testimonialModalMode === "add" ? "Add New Testimonial" : "Edit Testimonial"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsTestimonialModalOpen(false)}
                disabled={isSubmittingTestimonial}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center text-sm font-bold transition cursor-pointer"
              >
                &times;
              </button>
            </div>

            {testimonialModalErrors.form && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs">
                {testimonialModalErrors.form}
              </div>
            )}

            <form onSubmit={handleSaveTestimonial} className="space-y-4">
              {/* Author Name EN + HI */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Author Name (English) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={testimonialFormData.name || ""}
                    onChange={(e) => setTestimonialFormData((f) => ({ ...f, name: e.target.value }))}
                    onKeyDown={async (e) => {
                      if (e.key === "Enter" && !testimonialFormData.name_hi?.trim() && testimonialFormData.name?.trim()) {
                        e.preventDefault();
                        const hi = await transliterateToHindi(testimonialFormData.name);
                        if (hi) setTestimonialFormData((f) => (f.name_hi?.trim() ? f : { ...f, name_hi: hi }));
                      }
                    }}
                    onBlur={async () => {
                      if (!testimonialFormData.name_hi?.trim() && testimonialFormData.name?.trim()) {
                        const hi = await transliterateToHindi(testimonialFormData.name);
                        if (hi) setTestimonialFormData((f) => (f.name_hi?.trim() ? f : { ...f, name_hi: hi }));
                      }
                    }}
                    placeholder="e.g. Priya Nair"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-hidden focus:border-navy"
                  />
                  {testimonialModalErrors.name && (
                    <p className="text-[11px] text-rose-600 mt-1">{testimonialModalErrors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Author Name (Hindi — optional)
                  </label>
                  <input
                    type="text"
                    value={testimonialFormData.name_hi || ""}
                    onChange={(e) => setTestimonialFormData((f) => ({ ...f, name_hi: e.target.value }))}
                    placeholder="e.g. प्रिया नायर"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-hidden focus:border-navy"
                  />
                </div>
              </div>

              {/* Role / Subtitle EN + HI */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Role / Organisation (English) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={testimonialFormData.role || ""}
                    onChange={(e) => setTestimonialFormData((f) => ({ ...f, role: e.target.value }))}
                    onKeyDown={async (e) => {
                      if (e.key === "Enter" && !testimonialFormData.role_hi?.trim() && testimonialFormData.role?.trim()) {
                        e.preventDefault();
                        const hi = await translateEnglishToHindi(testimonialFormData.role);
                        if (hi) setTestimonialFormData((f) => (f.role_hi?.trim() ? f : { ...f, role_hi: hi }));
                      }
                    }}
                    onBlur={async () => {
                      if (!testimonialFormData.role_hi?.trim() && testimonialFormData.role?.trim()) {
                        const hi = await translateEnglishToHindi(testimonialFormData.role);
                        if (hi) setTestimonialFormData((f) => (f.role_hi?.trim() ? f : { ...f, role_hi: hi }));
                      }
                    }}
                    placeholder="e.g. Donor since 2021"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-hidden focus:border-navy"
                  />
                  {testimonialModalErrors.role && (
                    <p className="text-[11px] text-rose-600 mt-1">{testimonialModalErrors.role}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Role / Organisation (Hindi — optional)
                  </label>
                  <input
                    type="text"
                    value={testimonialFormData.role_hi || ""}
                    onChange={(e) => setTestimonialFormData((f) => ({ ...f, role_hi: e.target.value }))}
                    placeholder="e.g. दाता (2021 से)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-hidden focus:border-navy"
                  />
                </div>
              </div>

              {/* Quote EN + Auto Hindi */}
              <BilingualTextarea
                key={`testimonial-quote-${testimonialFormData.id ?? "new"}`}
                englishLabel="Testimonial Quote (English)"
                hindiLabel="Testimonial Quote (Hindi — optional)"
                required
                rows={3}
                englishValue={testimonialFormData.quote || ""}
                hindiValue={testimonialFormData.quote_hi || ""}
                onEnglishChange={(quote) => setTestimonialFormData((f) => ({ ...f, quote }))}
                onHindiChange={(quote_hi) => setTestimonialFormData((f) => ({ ...f, quote_hi }))}
                englishPlaceholder="e.g. Their utilisation reports were the clearest of any partner we funded that year..."
                hindiPlaceholder="जैसे: उनकी उपयोगिता रिपोर्ट हमारे द्वारा वित्तपोषित किसी भी भागीदार से सबसे स्पष्ट थी..."
                englishError={testimonialModalErrors.quote}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Status
                  </label>
                  <select
                    value={testimonialFormData.status || "active"}
                    onChange={(e) =>
                      setTestimonialFormData((f) => ({ ...f, status: e.target.value as "active" | "inactive" }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-hidden focus:border-navy font-semibold"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={testimonialFormData.sort_order ?? 0}
                    onChange={(e) => setTestimonialFormData((f) => ({ ...f, sort_order: Number(e.target.value) }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-hidden focus:border-navy"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsTestimonialModalOpen(false)}
                  disabled={isSubmittingTestimonial}
                  className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingTestimonial}
                  className="px-5 py-2 rounded-xl bg-navy hover:bg-navy-2 text-white text-xs font-semibold shadow-xs transition cursor-pointer flex items-center gap-2 disabled:opacity-60"
                >
                  {isSubmittingTestimonial && <span className="animate-spin">↻</span>}
                  <span>{testimonialModalMode === "add" ? "Create Testimonial" : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Testimonial Confirmation Modal */}
      {deletingTestimonial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200/90 space-y-4 text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center text-2xl shadow-xs">
              🗑
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                Delete Testimonial?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed px-2">
                Are you sure you want to delete the testimonial by <strong className="text-navy">{deletingTestimonial.name}</strong>?
              </p>
            </div>
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingTestimonial(null)}
                disabled={isDeletingTestimonial}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteTestimonial}
                disabled={isDeletingTestimonial}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs hover:shadow transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                {isDeletingTestimonial && <span className="animate-spin">↻</span>}
                <span>Yes, Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sign Out Confirmation Modal */}
      {showLogoutConfirm && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowLogoutConfirm(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200/90 space-y-4 text-center transform transition-all relative">
            {/* Close Cross */}
            <button
              onClick={() => setShowLogoutConfirm(false)}
              className="absolute top-4 right-4 w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center text-sm font-bold transition cursor-pointer"
              title="Cancel"
            >
              &times;
            </button>

            {/* Glowing Icon Medallion */}
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shadow-xs">
              <AdminIcon name="signOut" className="w-7 h-7" />
            </div>

            {/* Title & Description */}
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                Sign Out from Portal?
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed px-2">
                Are you sure you want to end your current session? You will need to log in again to access the administrator command center.
              </p>
            </div>

            {/* Active User Account Pill */}
            {adminUser && (
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 flex items-center justify-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                <span className="font-semibold text-slate-800 truncate">{adminUser.name || "Administrator"}</span>
                <span className="text-slate-400">&bull;</span>
                <span className="text-slate-500 truncate max-w-[130px]">{adminUser.email}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer active:scale-95"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  handleLogout();
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs hover:shadow transition cursor-pointer active:scale-95 flex items-center justify-center gap-1.5"
              >
                <span>Yes, Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
