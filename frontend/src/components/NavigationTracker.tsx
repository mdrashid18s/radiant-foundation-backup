"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { tracker } from "@/lib/tracker";

export function NavigationTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastTracked = useRef<string>("");

  useEffect(() => {
    const query = searchParams ? searchParams.toString() : "";
    const fullPath = pathname + (query ? `?${query}` : "");
    if (lastTracked.current === fullPath) return;
    lastTracked.current = fullPath;

    tracker.pageView(document.title || fullPath);
  }, [pathname, searchParams]);

  return null;
}
