"use client";

import { useEffect, useRef, useState } from "react";
import { Loading } from "@/components/Skeleton";
import { AdminIcon } from "@/config/icons";
import { formatCompactINR } from "@/lib/format";

interface Filter {
  key: string;
  label: string;
  count: number;
}

export interface ProgramFilterOption {
  slug: string;
  title: string;
  count: number;
  paidSum: number;
}

/** Filter menu, programme selector, search and refresh. Phones only; bigger screens show the full toolbar. */
export default function DonationMobileBar({
  filters,
  programOptions,
  activeProgram,
  onProgramFilter,
  totalCount,
  totalPaidSum,
  loading,
  active,
  onFilter,
  search,
  onSearch,
  refreshing,
  onRefresh,
}: {
  filters: Filter[];
  programOptions: ProgramFilterOption[];
  activeProgram: string;
  onProgramFilter: (slug: string) => void;
  totalCount: number;
  totalPaidSum: number;
  loading: boolean;
  active: string;
  onFilter: (key: string) => void;
  search: string;
  onSearch: (value: string) => void;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const current = filters.find((f) => f.key === active) ?? filters[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="md:hidden relative flex flex-col gap-2 p-2.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
      <div className="flex items-center gap-2">
        <button
          ref={buttonRef}
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="donation-filter-menu"
          aria-label={loading ? `Filter: ${current.label}` : `Filter: ${current.label}, ${current.count}`}
          className="h-11 shrink-0 flex items-center gap-1.5 px-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-navy cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-gold"
        >
          {current.key === "all" ? "All" : current.label}
          <span className="px-2 py-1 rounded-full bg-navy text-white text-xs leading-none">
            <Loading on={loading} width="w-3.5">{current.count}</Loading>
          </span>
          <AdminIcon name="chevronDown" aria-hidden="true" className={`w-2.5 h-1.5 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>

        <div className="relative flex-1 min-w-0">
          <AdminIcon name="search" aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Search by donor name, phone, email, programme or reference"
            placeholder="Search…"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            className={`w-full h-11 pl-9 ${search ? "pr-10" : "pr-3"} rounded-xl border border-slate-200 bg-white text-base text-navy placeholder:text-slate-400 outline-none focus:border-gold focus:ring-2 focus:ring-gold/30`}
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearch("")}
              aria-label="Clear search"
              className="absolute inset-y-0 right-0 w-10 flex items-center justify-center text-slate-400 cursor-pointer"
            >
              <AdminIcon name="close" aria-hidden="true" className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label={refreshing ? "Refreshing payments" : "Refresh payments from Cashfree"}
          className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-gold text-white active:bg-gold-dark transition-colors disabled:opacity-60 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
        >
          <AdminIcon name="refresh" aria-hidden="true" className={`w-5 h-5 ${refreshing ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Program Filter Dropdown (Mobile) */}
      <div className="flex items-center gap-2 pt-1.5 border-t border-slate-100">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 shrink-0 pl-1">
          Program:
        </span>
        <select
          aria-label="Filter donations by programme"
          value={activeProgram}
          onChange={(e) => onProgramFilter(e.target.value)}
          className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-navy outline-none focus:border-gold focus:ring-2 focus:ring-gold/30"
        >
          <option value="all">
            All Programmes ({totalCount} &bull; {formatCompactINR(totalPaidSum)})
          </option>
          {programOptions.map((prog) => (
            <option key={prog.slug} value={prog.slug}>
              {prog.title} ({prog.count} &bull; {formatCompactINR(prog.paidSum)})
            </option>
          ))}
        </select>
      </div>

      {open && (
        <div
          ref={menuRef}
          id="donation-filter-menu"
          className="absolute left-0 top-full mt-2 z-20 w-52 p-1.5 bg-white rounded-2xl border border-slate-200 shadow-lg"
        >
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-current={f.key === active ? "true" : undefined}
              onClick={() => {
                onFilter(f.key);
                setOpen(false);
                buttonRef.current?.focus();
              }}
              className={`w-full min-h-11 flex items-center justify-between gap-3 px-3 rounded-xl text-left text-sm cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-gold ${
                f.key === active ? "bg-pearl font-semibold text-navy" : "text-body active:bg-pearl"
              }`}
            >
              {f.label}
              <span className="text-slate-500 font-semibold">
                <Loading on={loading} width="w-5">{f.count}</Loading>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
