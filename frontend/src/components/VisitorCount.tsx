"use client";

import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { withBase } from "@/lib/paths";

// Counts this visit via public/api/visits.php and shows the running total,
// offset by site.visitorCountStart. Until the server replies (or if it can't be
// reached, e.g. under `next dev` where PHP does not run) it shows the start
// value alone.
export function VisitorCount() {
  const [counted, setCounted] = useState(0);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    fetch(withBase("/api/visits.php"), { method: "POST" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (typeof data?.total === "number") setCounted(data.total);
      })
      .catch(() => {});
  }, []);

  const total = (site.visitorCountStart + counted).toLocaleString("en-IN");

  // Odometer style: each digit in its own tile, separators left bare.
  return (
    <p
      className="inline-flex items-center gap-2.5 self-start rounded-full border border-gold-light/25 bg-white/[0.04] my-2 py-1.5 pr-1.5 pl-3 sm:my-0 sm:self-auto"
    >
      <span className="sr-only">{total} visitors</span>
      <span className="relative flex h-2 w-2" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full rounded-full bg-gold-light opacity-70 motion-safe:animate-ping" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-gold-light" />
      </span>
      <span className="text-[11px] font-medium tracking-[0.18em] text-white/60 uppercase" aria-hidden="true">
        Visitors
      </span>
      <span className="flex items-center gap-[3px]" aria-hidden="true">
        {[...total].map((ch, i) =>
          /\d/.test(ch) ? (
            <span
              key={i}
              className="flex h-6 w-[18px] items-center justify-center rounded-[5px] border border-white/10 bg-gradient-to-b from-navy-2 to-navy text-[13px] font-semibold text-gold-light tabular-nums shadow-[inset_0_-1px_0_rgba(255,255,255,0.06)]"
            >
              {ch}
            </span>
          ) : (
            <span key={i} className="px-px text-gold-light/60">{ch}</span>
          ),
        )}
      </span>
    </p>
  );
}
