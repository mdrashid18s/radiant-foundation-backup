"use client";

import type { ReactNode } from "react";
import { Loading } from "@/components/Skeleton";
import { AdminIcon, type AdminIconName } from "@/config/icons";
import type { ProgramItem } from "@/lib/api-sdk";
import { formatCompactINR } from "@/lib/format";

function Tile({
  icon,
  label,
  value,
  note,
  onClick,
}: {
  icon: AdminIconName;
  label: string;
  value: ReactNode;
  note: ReactNode;
  onClick?: () => void;
}) {
  const box = "block w-full min-w-0 p-3 rounded-2xl border border-slate-200 bg-slate-50 text-left";
  const content = (
    <>
      <span className="flex items-center gap-1.5 text-slate-500">
        <AdminIcon name={icon} aria-hidden="true" className="w-4 h-4 shrink-0 text-slate-400" />
        <span className="text-[10px] xs:text-[11px] leading-tight font-semibold uppercase xs:tracking-wide">{label}</span>
      </span>
      <span className="block mt-1 text-2xl leading-tight font-extrabold tracking-tight text-navy">{value}</span>
      <span className="block mt-0.5 text-xs text-slate-500">{note}</span>
    </>
  );

  if (!onClick) return <div className={box}>{content}</div>;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${box} cursor-pointer transition-colors active:bg-slate-100 outline-none focus-visible:ring-2 focus-visible:ring-gold`}
    >
      {content}
    </button>
  );
}

/** Greeting and the four headline numbers in one card. Phones only. */
export default function DashboardMobileSummary({
  greeting,
  name,
  loading,
  received,
  transactions,
  paid,
  pending,
  programs,
  onOpenDonations,
  onOpenPrograms,
}: {
  greeting: { icon: string; label: string; dateStr: string };
  name: string;
  loading: boolean;
  received: number;
  transactions: number;
  paid: number;
  pending: number;
  programs: ProgramItem[];
  onOpenDonations: () => void;
  onOpenPrograms: () => void;
}) {
  const titles = programs.filter((p) => p.status === "active").map((p) => p.title);
  const more = titles.length - 2;

  return (
    <section aria-label="Overview" aria-busy={loading} className="md:hidden p-4 bg-white rounded-3xl border border-slate-200 shadow-xs">
      <p className="text-sm font-semibold text-gold-dark">
        <span aria-hidden="true">{greeting.icon}</span> {greeting.label}
      </p>
      <h1 className="mt-0.5 text-xl xs:text-[22px] leading-tight font-bold text-navy break-words">
        Welcome Back, {name}! <span aria-hidden="true">👋</span>
      </h1>
      <p className="mt-1 text-[13px] text-slate-500">
        {greeting.dateStr && `${greeting.dateStr} · `}Radiant India Foundation
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Tile
          icon="donations"
          label="Total donations"
          value={<Loading on={loading} width="w-20">{formatCompactINR(received)}</Loading>}
          note={<><Loading on={loading}>{formatCompactINR(received)}</Loading> received</>}
          onClick={onOpenDonations}
        />
        <Tile
          icon="receipt"
          label="Transactions"
          value={<Loading on={loading} width="w-10">{transactions}</Loading>}
          note={
            <>
              <Loading on={loading} width="w-3">{paid}</Loading> paid · <Loading on={loading} width="w-3">{pending}</Loading> pending
            </>
          }
          onClick={onOpenDonations}
        />
        <Tile
          icon="programs"
          label="Programmes"
          value={<Loading on={loading} width="w-8">{titles.length || "—"}</Loading>}
          note={<Loading on={loading} width="w-24">{titles.slice(0, 2).join(", ") + (more > 0 ? ` +${more}` : "")}</Loading>}
          onClick={onOpenPrograms}
        />
        <Tile
          icon="reach"
          label="Reach"
          value={
            <>
              120 <span className="text-sm font-semibold tracking-normal text-slate-500">villages</span>
            </>
          }
          note="Darbhanga, Bihar"
        />
      </div>
    </section>
  );
}
