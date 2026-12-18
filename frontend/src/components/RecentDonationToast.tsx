"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { HeartIcon, ShieldIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";
import { ngoApi } from "@/lib/api-sdk";

export interface DonationFeedItem {
  id: number | string;
  name: string;
  city: string;
  amount: number;
  causeEn: string;
  causeHi: string;
  timeEn: string;
  timeHi: string;
  wants_80g?: boolean;
  created_at?: string;
}

const fallbackDonations: DonationFeedItem[] = [
  {
    id: "fb-1",
    name: "Vikram Sharma",
    city: "Mumbai",
    amount: 2500,
    causeEn: "School kit for 1 child",
    causeHi: "1 बच्चे के लिए स्कूल किट",
    timeEn: "3 mins ago",
    timeHi: "3 मिनट पहले",
    wants_80g: true,
  },
  {
    id: "fb-2",
    name: "Priya Kumari",
    city: "New Delhi",
    amount: 5000,
    causeEn: "Mobile health camp medicines",
    causeHi: "स्वास्थ्य शिविर के लिए दवाएँ",
    timeEn: "14 mins ago",
    timeHi: "14 मिनट पहले",
    wants_80g: true,
  },
  {
    id: "fb-3",
    name: "Mohammad Arif",
    city: "Patna",
    amount: 1500,
    causeEn: "Books & learning materials",
    causeHi: "किताबें एवं शिक्षण सामग्री",
    timeEn: "26 mins ago",
    timeHi: "26 मिनट पहले",
    wants_80g: true,
  },
  {
    id: "fb-4",
    name: "Ananya Mishra",
    city: "Bengaluru",
    amount: 9500,
    causeEn: "Sewing machine for women group",
    causeHi: "महिला समूह हेतु सिलाई मशीन",
    timeEn: "42 mins ago",
    timeHi: "42 मिनट पहले",
    wants_80g: true,
  },
];

function formatHindiTime(timeEn: string): string {
  if (!timeEn || timeEn === "Just now" || timeEn.includes("second")) return "अभी-अभी";
  if (timeEn.includes("min")) {
    const num = timeEn.match(/\d+/)?.[0] || "कुछ";
    return `${num} मिनट पहले`;
  }
  if (timeEn.includes("hour")) {
    const num = timeEn.match(/\d+/)?.[0] || "1";
    return `${num} घंटे पहले`;
  }
  if (timeEn.includes("day")) {
    const num = timeEn.match(/\d+/)?.[0] || "1";
    return `${num} दिन पहले`;
  }
  return "हाल ही में";
}

function mergeFeeds(dbList: DonationFeedItem[], localList: DonationFeedItem[]): DonationFeedItem[] {
  // Real database records are the absolute ground truth
  const formattedDb = dbList.map((item) => ({
    ...item,
    timeHi: item.timeHi && item.timeHi !== "हाल ही में" ? item.timeHi : formatHindiTime(item.timeEn),
  }));

  if (formattedDb.length >= 10) {
    return formattedDb.slice(0, 10);
  }

  const merged: DonationFeedItem[] = [...formattedDb];
  const seenIds = new Set(formattedDb.map((x) => String(x.id)));

  for (const item of localList) {
    // Ignore legacy masked names
    if (/\s[A-Z]\.$/.test(item.name)) continue;
    if (!seenIds.has(String(item.id))) {
      seenIds.add(String(item.id));
      merged.unshift({
        ...item,
        timeHi: item.timeHi || formatHindiTime(item.timeEn),
      });
    }
  }

  if (merged.length === 0) {
    return fallbackDonations;
  }

  return merged.slice(0, 10);
}

export function RecentDonationToast() {
  const { lang } = useLanguage();
  const [feed, setFeed] = useState<DonationFeedItem[]>([]);
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const feedRef = useRef<DonationFeedItem[]>([]);

  // Keep ref synchronized
  useEffect(() => {
    feedRef.current = feed;
  }, [feed]);

  // Fetch real database records and merge with local storage
  const refreshFeed = useCallback(async () => {
    let localItems: DonationFeedItem[] = [];
    try {
      const raw = localStorage.getItem("ngo_recent_donations");
      if (raw) {
        const parsed = JSON.parse(raw);
        localItems = Array.isArray(parsed)
          ? (parsed as DonationFeedItem[]).filter((x) => !/\s[A-Z]\.$/.test(x.name))
          : [];
      }
    } catch {}

    try {
      const res = await ngoApi.donations.handle({ action: "public_feed" });
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        const unified = mergeFeeds(res.data, localItems);
        setFeed(unified);
        return;
      }
    } catch {
      // Fallback to local storage if API is temporarily unavailable
    }

    if (localItems.length > 0) {
      setFeed(mergeFeeds([], localItems));
    }
  }, []);

  // Initial mount & live event listener
  useEffect(() => {
    const initialTimer = setTimeout(() => {
      void refreshFeed();
    }, 0);

    // Listen for instant donation completed event in the browser
    const handleDonationEvent = (e: Event) => {
      const newDonation = (e as CustomEvent<DonationFeedItem>).detail;
      if (!newDonation) return;

      setFeed((prev) => {
        const filtered = prev.filter((x) => x.name !== newDonation.name || x.amount !== newDonation.amount);
        const updated = [newDonation, ...filtered];
        feedRef.current = updated;
        return updated;
      });

      // Instantly reveal the newly made donation
      setIndex(0);
      setDismissed(false);
      setVisible(true);
    };

    window.addEventListener("ngo_donation_completed", handleDonationEvent);

    // Background poll every 35 seconds to keep database donations live
    const pollInterval = setInterval(() => {
      refreshFeed();
    }, 35000);

    return () => {
      clearTimeout(initialTimer);
      window.removeEventListener("ngo_donation_completed", handleDonationEvent);
      clearInterval(pollInterval);
    };
  }, [refreshFeed]);

  // Display and rotation timer
  useEffect(() => {
    if (dismissed) return;

    // Show initial toast after 3 seconds
    const initialTimer = setTimeout(() => {
      setVisible(true);
    }, 3000);

    // Rotate every 13 seconds
    let switchTimer: ReturnType<typeof setTimeout> | undefined;
    const interval = setInterval(() => {
      setVisible(false);
      switchTimer = setTimeout(() => {
        setIndex((prev) => {
          const list = feedRef.current;
          return list.length > 0 ? (prev + 1) % list.length : 0;
        });
        setVisible(true);
      }, 700);
    }, 13000);

    return () => {
      clearTimeout(initialTimer);
      clearTimeout(switchTimer);
      clearInterval(interval);
    };
  }, [dismissed]);

  if (dismissed) return null;

  const current = feed[index] || feed[0] || fallbackDonations[0];

  return (
    <div
      className={`fixed bottom-20 sm:bottom-6 left-3 sm:left-6 z-30 max-w-[320px] xs:max-w-[340px] transition-all duration-500 ease-out pointer-events-auto [body[data-hide-toast]_&]:invisible ${
        visible
          ? "translate-y-0 opacity-100 scale-100"
          : "translate-y-6 opacity-0 scale-95 pointer-events-none"
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="relative flex items-start gap-3 rounded-2xl border border-gold/40 bg-white/95 p-3 sm:p-3.5 shadow-[0_16px_36px_-10px_rgba(11,27,58,0.25)] backdrop-blur-md">
        {/* Donor Avatar / Heart */}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold text-navy shadow-xs">
          <HeartIcon className="h-5 w-5 animate-pulse" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 pr-4">
          <div className="flex items-center gap-1.5 flex-wrap">
            <p className="text-xs font-bold text-navy truncate">
              {current.name} {current.city ? `(${current.city})` : ""}
            </p>
            {current.wants_80g !== false && (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-leaf bg-leaf/10 px-1.5 py-0.2 rounded-full">
                <ShieldIcon className="h-2.5 w-2.5" /> 80G
              </span>
            )}
          </div>

          <p className="text-[11px] text-body mt-0.5 leading-snug">
            {lang === "hi" ? "दान दिया" : "Donated"}{" "}
            <strong className="text-navy font-bold">₹{Number(current.amount).toLocaleString("en-IN")}</strong>{" "}
            {lang === "hi" ? "के लिए" : "for"}{" "}
            <span className="italic text-ink">{lang === "hi" ? current.causeHi : current.causeEn}</span>
          </p>

          <div className="mt-1 flex items-center justify-between text-[10px] text-body/60">
            <span>{lang === "hi" ? (current.timeHi || formatHindiTime(current.timeEn)) : current.timeEn}</span>
            <Link
              href="/donate"
              className="font-semibold text-gold-dark hover:text-navy underline-offset-2 hover:underline"
            >
              {lang === "hi" ? "आप भी सहयोग करें →" : "Join them →"}
            </Link>
          </div>
        </div>

        {/* Dismiss Button */}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="absolute top-2 right-2 text-body/40 hover:text-navy p-1 transition-colors"
          aria-label="Dismiss donation alert"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    </div>
  );
}
