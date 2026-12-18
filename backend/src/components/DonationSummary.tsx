"use client";

import type { ReactNode } from "react";
import { Loading } from "@/components/Skeleton";
import type { DonationItem } from "@/lib/api-sdk";
import { formatCompactINR } from "@/lib/format";

/** The list filters a card can open. They match the filter options above the donations table. */
export type DonationFilter = "all" | "verified" | "pending" | "failed" | "80g";

const exact = (value: number) => `₹${value.toLocaleString("en-IN")}`;
const plural = (n: number, word: string) => (n === 1 ? word : `${word}s`);

interface SummaryCardConfig {
  key: DonationFilter;
  title: string;
  pillText: string;
  pillClass: string;
  cardBorder: string;
  ring: string;
  iconBoxClass: string;
  waveColor: string;
  trendClass: string;
  trendArrow: string;
  percent: number;
  value: ReactNode;
  valueTitle?: string;
  subText: ReactNode;
  icon: ReactNode;
  subIcon: ReactNode;
}

const TxnMiniIcon = () => (
  <svg aria-hidden="true" className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
  </svg>
);

const UsersMiniIcon = () => (
  <svg aria-hidden="true" className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

export default function DonationSummary({
  donations,
  loading,
  active,
  onSelect,
}: {
  donations: DonationItem[];
  loading: boolean;
  active: string;
  onSelect: (filter: DonationFilter) => void;
  scopeLabel?: string;
}) {
  const sumFor = (status: string) => {
    const rows = donations.filter((d) => d.payment_status === status);
    return {
      txns: rows.length,
      sum: rows.reduce((total, d) => total + Number(d.amount || 0), 0),
    };
  };

  const paid = sumFor("verified");
  const pending = sumFor("pending");
  const failed = sumFor("failed");
  const totalAmount = paid.sum + pending.sum + failed.sum;
  const with80g = donations.filter((d) => d.wants_80g).length;

  const sharePct = (part: number, whole: number) =>
    whole > 0 ? Math.round((part / whole) * 100) : 0;

  const cards: SummaryCardConfig[] = [
    {
      key: "verified",
      title: "Paid",
      pillText: "✓ Success",
      pillClass: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
      cardBorder: "border-emerald-200/80 hover:border-emerald-300",
      ring: "ring-emerald-500 border-emerald-400",
      iconBoxClass: "bg-emerald-100/80 text-emerald-600",
      waveColor: "#ecfdf5",
      trendClass: "text-emerald-600 bg-emerald-50/90",
      trendArrow: "↗",
      percent: sharePct(paid.sum, totalAmount),
      value: <Loading on={loading} width="w-16">{formatCompactINR(paid.sum)}</Loading>,
      valueTitle: loading ? undefined : exact(paid.sum),
      subText: (
        <>
          <Loading on={loading} width="w-4">{paid.txns}</Loading> {plural(loading ? 0 : paid.txns, "txn")}
        </>
      ),
      subIcon: <TxnMiniIcon />,
      icon: (
        <svg aria-hidden="true" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        </svg>
      ),
    },
    {
      key: "pending",
      title: "Pending",
      pillText: "⏳ Awaiting",
      pillClass: "bg-amber-50 text-amber-700 border-amber-200/70",
      cardBorder: "border-amber-200/80 hover:border-amber-300",
      ring: "ring-amber-500 border-amber-400",
      iconBoxClass: "bg-amber-100/80 text-amber-600",
      waveColor: "#fffbeb",
      trendClass: "text-amber-600 bg-amber-50/90",
      trendArrow: "↗",
      percent: sharePct(pending.sum, totalAmount),
      value: <Loading on={loading} width="w-16">{formatCompactINR(pending.sum)}</Loading>,
      valueTitle: loading ? undefined : exact(pending.sum),
      subText: (
        <>
          <Loading on={loading} width="w-4">{pending.txns}</Loading> {plural(loading ? 0 : pending.txns, "txn")}
        </>
      ),
      subIcon: <TxnMiniIcon />,
      icon: (
        <svg aria-hidden="true" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      key: "failed",
      title: "Failed",
      pillText: "⚠ Error",
      pillClass: "bg-rose-50 text-rose-600 border-rose-200/70",
      cardBorder: "border-rose-200/80 hover:border-rose-300",
      ring: "ring-rose-500 border-rose-400",
      iconBoxClass: "bg-rose-100/80 text-rose-600",
      waveColor: "#fff1f2",
      trendClass: "text-rose-600 bg-rose-50/90",
      trendArrow: "↘",
      percent: sharePct(failed.sum, totalAmount),
      value: <Loading on={loading} width="w-14">{formatCompactINR(failed.sum)}</Loading>,
      valueTitle: loading ? undefined : exact(failed.sum),
      subText: (
        <>
          <Loading on={loading} width="w-4">{failed.txns}</Loading> {plural(loading ? 0 : failed.txns, "txn")}
        </>
      ),
      subIcon: <TxnMiniIcon />,
      icon: (
        <svg aria-hidden="true" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
    },
    {
      key: "80g",
      title: "80G",
      pillText: "♥ Support",
      pillClass: "bg-purple-50 text-purple-700 border-purple-200/70",
      cardBorder: "border-purple-200/80 hover:border-purple-300",
      ring: "ring-purple-500 border-purple-400",
      iconBoxClass: "bg-purple-100/80 text-purple-600",
      waveColor: "#faf5ff",
      trendClass: "text-purple-600 bg-purple-50/90",
      trendArrow: "↗",
      percent: sharePct(with80g, donations.length),
      value: <Loading on={loading} width="w-10">{with80g}</Loading>,
      subText: (
        <>
          <Loading on={loading} width="w-4">{with80g}</Loading> {plural(loading ? 0 : with80g, "donation")}
        </>
      ),
      subIcon: <UsersMiniIcon />,
      icon: (
        <svg aria-hidden="true" className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
      ),
    },
  ];

  return (
    <section aria-label="Donations summary" aria-busy={loading}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {cards.map((card) => {
          const isSelected = active === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => onSelect(card.key)}
              aria-pressed={isSelected}
              title={card.valueTitle}
              className={`relative overflow-hidden bg-white rounded-2xl border p-4 sm:p-5 text-left shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-gold flex items-center gap-3.5 sm:gap-4 min-w-0 ${
                isSelected ? `ring-2 ${card.ring}` : card.cardBorder
              }`}
            >
              {/* Soft bottom wave accent */}
              <svg
                aria-hidden="true"
                viewBox="0 0 320 60"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-11 w-full"
              >
                <path
                  d="M0,32 C85,56 190,10 320,34 L320,60 L0,60 Z"
                  fill={card.waveColor}
                />
              </svg>

              {/* Left icon tile */}
              <div className={`relative z-10 w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs ${card.iconBoxClass}`}>
                {card.icon}
              </div>

              {/* Right content */}
              <div className="relative z-10 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm font-bold text-slate-700">{card.title}</span>
                  <span className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border ${card.pillClass}`}>
                    {card.pillText}
                  </span>
                </div>

                <div className="mt-1 text-2xl sm:text-[26px] leading-tight font-extrabold tracking-tight text-navy truncate">
                  {card.value}
                </div>

                <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500 font-medium truncate">
                    {card.subIcon}
                    <span>{card.subText}</span>
                  </span>
                  <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[11px] font-bold shrink-0 ${card.trendClass}`}>
                    <span>{card.trendArrow}</span>
                    <span>
                      <Loading on={loading} width="w-6">{card.percent}%</Loading>
                    </span>
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
