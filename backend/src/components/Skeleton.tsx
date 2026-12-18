import type { ReactNode } from "react";

/** A grey block for a piece of data that is still loading. */
export function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`skeleton-shimmer block rounded-md ${className}`} aria-hidden="true" />;
}

/**
 * Put this around a value that comes from the database. Only the value is a skeleton while loading;
 * the card, its label and its height stay as they are.
 */
export function Loading({ on, width = "w-10", children }: { on: boolean; width?: string; children: ReactNode }) {
  if (!on) return <>{children}</>;
  return (
    <span className={`skeleton-shimmer inline-block align-middle h-[0.8em] rounded ${width}`} aria-hidden="true" />
  );
}
