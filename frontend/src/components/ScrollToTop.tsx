"use client";

import { useEffect, useState } from "react";
import { ArrowIcon } from "@/components/icons";

// Floating "back to top" button, shown once the visitor has scrolled a screen.
// On phones it sits above the sticky Call · WhatsApp · Donate bar.
export function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      aria-label="Scroll to top"
      tabIndex={visible ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={`group fixed right-4 bottom-24 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-navy text-gold-light shadow-[0_12px_30px_-10px_rgba(11,27,58,0.6)] ring-1 ring-white/10 transition-all duration-300 hover:-translate-y-1 hover:bg-gold hover:text-navy sm:right-6 sm:bottom-6 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <ArrowIcon className="h-5 w-5 -rotate-90 transition-transform duration-300 group-hover:-translate-y-0.5" />
    </button>
  );
}
