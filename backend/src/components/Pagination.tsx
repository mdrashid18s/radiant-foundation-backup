"use client";

import { useId, useState } from "react";
import { Loading } from "@/components/Skeleton";

/** Page numbers to show: first, last, and the ones around the current page. 0 stands for "…". */
function pageList(page: number, pages: number): number[] {
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === pages || Math.abs(n - page) <= 1
  );
  return near.flatMap((n, i) => {
    const gap = i === 0 ? 1 : n - near[i - 1];
    if (gap === 2) return [n - 1, n];
    return gap > 2 ? [0, n] : [n];
  });
}

const BUTTON =
  "h-9 min-w-8 px-1.5 sm:min-w-9 sm:px-2.5 inline-flex items-center justify-center rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";
const PLAIN = "bg-white text-navy border-rule enabled:hover:bg-pearl";

export default function Pagination({
  page,
  pageSize,
  total,
  loading = false,
  onChange,
  label,
}: {
  page: number;
  pageSize: number;
  total: number;
  loading?: boolean;
  onChange: (page: number) => void;
  /** What is being listed, e.g. "donations". */
  label: string;
}) {
  const [typed, setTyped] = useState("");
  const inputId = useId();

  if (total === 0 && !loading) return null;
  const pages = Math.ceil(total / pageSize);
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 mt-2.5 md:mt-0 bg-white border border-rule rounded-xl md:border-x-0 md:border-b-0 md:rounded-none">
      <p className="text-xs text-slate-500" aria-live="polite">
        Showing <span className="font-semibold text-navy"><Loading on={loading}>{from}–{to}</Loading></span> of{" "}
        <span className="font-semibold text-navy"><Loading on={loading} width="w-5">{total}</Loading></span> {label}
      </p>

      {!loading && pages > 1 && (
        <nav aria-label={`Pages of ${label}`} className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => onChange(page - 1)}
            disabled={page === 1}
            aria-label="Previous page"
            className={`${BUTTON} ${PLAIN}`}
          >
            <span aria-hidden="true">&larr;</span>
            <span className="hidden sm:inline ml-1.5">Previous</span>
          </button>

          {pageList(page, pages).map((n, i) =>
            n === 0 ? (
              <span key={`gap-${i}`} className="px-0.5 text-xs text-slate-400" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={n}
                type="button"
                onClick={() => onChange(n)}
                aria-label={`Page ${n}`}
                aria-current={n === page ? "page" : undefined}
                className={`${BUTTON} ${n === page ? "bg-navy text-white border-navy" : PLAIN}`}
              >
                {n}
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => onChange(page + 1)}
            disabled={page === pages}
            aria-label="Next page"
            className={`${BUTTON} ${PLAIN}`}
          >
            <span className="hidden sm:inline mr-1.5">Next</span>
            <span aria-hidden="true">&rarr;</span>
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!typed) return;
              // A number past the end opens the last page
              onChange(Math.min(Math.max(Number(typed), 1), pages));
              setTyped("");
            }}
            className="flex w-full sm:w-auto items-center justify-center gap-1.5 pt-2 sm:pt-0 sm:pl-2"
          >
            <label htmlFor={inputId} className="text-xs text-slate-500 whitespace-nowrap">
              Go to page
            </label>
            <input
              id={inputId}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={typed}
              onChange={(e) => setTyped(e.target.value.replace(/\D/g, "").slice(0, 5))}
              placeholder={`1–${pages}`}
              className="h-9 w-16 rounded-lg border border-rule bg-white px-2 text-center text-base sm:text-xs font-semibold text-navy placeholder:font-normal placeholder:text-slate-400 outline-none focus:border-gold focus:ring-2 focus:ring-gold/30"
            />
            <button type="submit" disabled={!typed} className={`${BUTTON} ${PLAIN} px-3`}>
              Go
            </button>
          </form>
        </nav>
      )}
    </div>
  );
}
