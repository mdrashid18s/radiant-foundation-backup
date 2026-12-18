/** Short money for cards, e.g. 41500 -> ₹41.5K */
export function formatCompactINR(value: number): string {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  const fmt = (scaled: number, suffix: string) => {
    const rounded = Number(scaled.toFixed(2));
    return `${sign}₹${rounded}${suffix}`;
  };

  if (abs >= 1_000_000_000) return fmt(abs / 1_000_000_000, "B");
  if (abs >= 1_000_000) return fmt(abs / 1_000_000, "M");
  if (abs >= 1_000) return fmt(abs / 1_000, "K");
  return `${sign}₹${abs.toLocaleString("en-IN")}`;
}
