"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import { fetchSiteSettings } from "@/lib/site-settings";
import { ngoApi, type DonorDonationSummary, type DonorItem, type DonationItem } from "@/lib/api-sdk";
import { formatINR } from "@/lib/donation";
import { useLanguage } from "@/context/LanguageContext";
import { DonorDonationCard, isDonationValidHistory } from "@/components/DonorDonationCard";
import Pagination from "@/components/Pagination";
import { HeartIcon, ReceiptIcon, ShieldIcon } from "@/components/icons";

export default function DonorAllDonationsPage() {
  const { lang } = useLanguage();
  const [donor, setDonor] = useState<DonorItem | null>(null);
  const [donations, setDonations] = useState<DonationItem[]>([]);
  const [summary, setSummary] = useState<DonorDonationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageLoading, setPageLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const [statusFilter, setStatusFilter] = useState<"all" | "verified" | "cancelled">("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const listTopRef = useRef<HTMLDivElement>(null);
  const pageSize = site.donorHistory.perPage;

  // Debounce search query so rapid typing triggers a single database query
  useEffect(() => {
    const next = search.trim();
    if (next === debouncedSearch) return;
    const timer = setTimeout(() => {
      setPage(1);
      setDebouncedSearch(next);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, debouncedSearch]);

  function clearSession() {
    localStorage.removeItem("ngo_donor_token");
    localStorage.removeItem("ngo_donor");
    localStorage.removeItem("ngo_donor_donations");
    localStorage.removeItem("ngo_donor_summary");
    window.dispatchEvent(new Event("ngo_donor_updated"));
    setDonor(null);
  }

  async function initializeSession() {
    setLoading(true);
    try {
      const token = localStorage.getItem("ngo_donor_token");
      const raw = localStorage.getItem("ngo_donor");
      if (!token || !raw) {
        setDonor(null);
        return;
      }

      const storedDonor = JSON.parse(raw);
      if (!storedDonor?.email) {
        setDonor(null);
        return;
      }
      setDonor(storedDonor);

      const [profileRes, donationsRes] = await Promise.all([
        ngoApi.donors.getProfile(),
        ngoApi.donors.getDonations({ page: 1, per_page: pageSize, status: "all" }),
      ]);

      if (profileRes.status === 401 || donationsRes.status === 401) {
        clearSession();
        return;
      }

      if (profileRes.success && profileRes.data) {
        if (profileRes.data.donor) {
          setDonor(profileRes.data.donor);
          localStorage.setItem("ngo_donor", JSON.stringify(profileRes.data.donor));
        }
        const profileSummary =
          profileRes.data.donation_summary ??
          (profileRes as { donation_summary?: DonorDonationSummary }).donation_summary;
        if (profileSummary) {
          setSummary(profileSummary);
          localStorage.setItem("ngo_donor_summary", JSON.stringify(profileSummary));
        }
      }

      if (donationsRes.success && donationsRes.data && Array.isArray(donationsRes.data.donations)) {
        setDonations(donationsRes.data.donations);
        setTotalFiltered(donationsRes.data.total_count ?? donationsRes.data.donations.length);
      }
    } catch (err) {
      console.error("Failed to initialize donor donations page", err);
    } finally {
      setLoading(false);
    }
  }

  async function fetchPage(
    targetPage: number,
    targetStatus: "all" | "verified" | "cancelled",
    targetSearch: string,
  ) {
    setPageLoading(true);
    try {
      const res = await ngoApi.donors.getDonations({
        page: targetPage,
        per_page: pageSize,
        status: targetStatus,
        search: targetSearch || undefined,
      });
      if (res.status === 401) {
        clearSession();
        return;
      }
      if (res.success && res.data && Array.isArray(res.data.donations)) {
        setDonations(res.data.donations);
        setTotalFiltered(res.data.total_count ?? res.data.donations.length);
      }
    } catch (err) {
      console.error("Failed to load paginated donor donations", err);
    } finally {
      setPageLoading(false);
    }
  }

  // Initial load: profile summary + page 1 + live receipt/trust settings
  useEffect(() => {
    fetchSiteSettings();
    const t = setTimeout(() => {
      void initializeSession();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-fetch active page whenever page, filter, or debounced search changes after initial load
  useEffect(() => {
    if (!donor) return;
    const t = setTimeout(() => {
      void fetchPage(page, statusFilter, debouncedSearch);
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter, debouncedSearch]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const [profileRes] = await Promise.all([
        ngoApi.donors.getProfile(),
        fetchPage(page, statusFilter, debouncedSearch),
      ]);
      if (profileRes.status === 401) {
        clearSession();
        return;
      }
      if (profileRes.success && profileRes.data) {
        const profileSummary =
          profileRes.data.donation_summary ??
          (profileRes as { donation_summary?: DonorDonationSummary }).donation_summary;
        if (profileSummary) {
          setSummary(profileSummary);
          localStorage.setItem("ngo_donor_summary", JSON.stringify(profileSummary));
        }
      }
    } finally {
      setRefreshing(false);
    }
  }

  function handlePageChange(nextPage: number) {
    setPage(nextPage);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-pearl/40">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-3 border-navy border-t-gold" />
          <p className="text-sm font-medium text-navy">
            {lang === "hi" ? "सभी दान रिकॉर्ड लोड हो रहे हैं..." : "Loading your donation records..."}
          </p>
        </div>
      </div>
    );
  }

  if (!donor) {
    return (
      <div className="min-h-[75vh] bg-pearl/40 py-16 px-4 sm:px-6 flex items-center justify-center">
        <div className="max-w-md w-full rounded-3xl bg-white p-8 border border-gold/20 shadow-sm text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-gold-dark border border-gold/30">
            <ShieldIcon className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-navy">
            {lang === "hi" ? "दानकर्ता लॉगिन आवश्यक है" : "Donor Sign In Required"}
          </h1>
          <p className="text-sm text-body">
            {lang === "hi"
              ? "अपना पूरा दान इतिहास देखने के लिए कृपया पहले अपने प्रोफ़ाइल पोर्टल में साइन इन करें।"
              : "Please sign in to your donor portal first to view your full donation history and tax receipts."}
          </p>
          <Link href="/profile" className="btn-primary py-2.5 px-6 text-sm inline-flex">
            {lang === "hi" ? "प्रोफ़ाइल लॉगिन पर जाएं" : "Go to Donor Sign In"}
          </Link>
        </div>
      </div>
    );
  }

  const displayedDonations = donations.filter(isDonationValidHistory);
  const totalCount = summary?.total_count ?? totalFiltered;
  const totalContributed = summary?.total_contributed ?? 0;
  const totalTaxSaved80g = summary?.total_tax_saved_80g ?? 0;

  return (
    <div className="min-h-screen w-full bg-pearl/40 py-6 sm:py-10 px-4 sm:px-6 lg:px-10">
      <div className="w-full space-y-6">
        {/* Top Back Navigation & Refresh */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/profile"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-cream border border-rule text-navy font-semibold text-xs sm:text-sm shadow-2xs transition"
          >
            <span>&larr;</span>
            <span>{lang === "hi" ? "प्रोफ़ाइल पर वापस जाएं" : "Back to Profile"}</span>
          </Link>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-cream border border-rule text-navy text-xs sm:text-sm font-semibold shadow-2xs transition cursor-pointer"
          >
            <span className={refreshing ? "animate-spin" : ""}>↻</span>
            <span>{lang === "hi" ? "ताज़ा करें" : "Refresh"}</span>
          </button>
        </div>

        {/* Summary Header Card */}
        <div className="rounded-3xl bg-gradient-to-br from-navy via-[#0f2b4c] to-[#1a3a60] text-white p-5 sm:p-8 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 border border-white/15 text-gold-light shrink-0">
                <ReceiptIcon className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                  {lang === "hi" ? "सभी दान व आधिकारिक रसीदें" : "All Donations & Tax Receipts"}
                </h1>
                <p className="text-xs sm:text-sm text-white/75 mt-0.5">
                  {donor.name || donor.email} &bull; {donor.email}
                </p>
              </div>
            </div>

            <Link
              href="/donate"
              className="py-2 px-4 rounded-xl bg-gold hover:bg-gold-light text-navy font-bold text-xs sm:text-sm transition inline-flex items-center gap-1.5 shrink-0"
            >
              <HeartIcon className="h-3.5 w-3.5" />
              <span>{lang === "hi" ? "नया दान करें" : "New Donation"}</span>
            </Link>
          </div>

          <div className="mt-5 pt-5 border-t border-white/15 grid grid-cols-1 xs:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[11px] sm:text-xs text-white/70">{lang === "hi" ? "कुल दिया गया दान" : "Total Contributed"}</p>
              <p className="text-lg sm:text-2xl font-bold text-gold-light mt-0.5">{formatINR(totalContributed)}</p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[11px] sm:text-xs text-white/70">{lang === "hi" ? "कुल दान रिकॉर्ड" : "Total Records"}</p>
              <p className="text-lg sm:text-2xl font-bold text-white mt-0.5">
                {totalCount} {lang === "hi" ? "रिकॉर्ड" : "Records"}
              </p>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
              <p className="text-[11px] sm:text-xs text-white/70">{lang === "hi" ? "80G कुल बचत" : "Total 80G Saved"}</p>
              <p className="text-lg sm:text-2xl font-bold text-emerald-400 mt-0.5">{formatINR(totalTaxSaved80g)}</p>
            </div>
          </div>
        </div>

        {/* Filter & Search Bar + Direct Donations Cards + Project Pagination */}
        <div ref={listTopRef} className="space-y-4 scroll-mt-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white p-3.5 sm:px-5 border border-rule shadow-2xs">
            <div className="flex items-center gap-2 flex-wrap">
              {[
                { key: "all" as const, label: lang === "hi" ? "सभी" : "All" },
                { key: "verified" as const, label: lang === "hi" ? "सत्यापित" : "Verified" },
                { key: "cancelled" as const, label: lang === "hi" ? "रद्द" : "Cancelled" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    statusFilter === tab.key
                      ? "bg-navy text-white shadow-xs"
                      : "bg-pearl text-body hover:bg-cream"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === "hi" ? "रेफ़रेंस, कार्यक्रम या राशि खोजें..." : "Search reference, programme, amount..."}
              className="w-full sm:w-72 rounded-xl border border-rule px-3.5 py-2 text-xs sm:text-sm text-navy placeholder:text-body/50 focus:border-gold focus:outline-none bg-pearl/20"
            />
          </div>

          {pageLoading ? (
            <div className="space-y-3.5" aria-busy="true">
              {[1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl border border-rule/80 bg-white p-5 animate-pulse space-y-3">
                  <div className="h-4 w-44 rounded bg-slate-200" />
                  <div className="h-3.5 w-64 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : displayedDonations.length === 0 ? (
            <div className="text-center py-12 px-4 rounded-2xl bg-white border border-dashed border-rule">
              <p className="text-sm font-semibold text-navy">
                {lang === "hi" ? "कोई दान रिकॉर्ड नहीं मिला" : "No matching donation records found"}
              </p>
              <p className="text-xs text-body/70 mt-1">
                {lang === "hi"
                  ? "कृपया फ़िल्टर या खोज बदलें।"
                  : "Try changing your filter or search term."}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {displayedDonations.map((item) => (
                <DonorDonationCard key={item.id} item={item} donor={donor} lang={lang} />
              ))}
            </div>
          )}

          <Pagination
            page={page}
            pageSize={pageSize}
            total={totalFiltered}
            loading={pageLoading}
            onChange={handlePageChange}
            label={lang === "hi" ? "दान" : "donations"}
          />
        </div>
      </div>
    </div>
  );
}
