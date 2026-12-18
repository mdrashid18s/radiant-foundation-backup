// The same rules as the website (frontend/src/lib/validation.ts) and the API (apis/app/Support/PersonRules.php).

export const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
export const MOBILE_RE = /^[6-9]\d{9}$/;

/** Runs on every keystroke: no spaces, lower case. */
export const cleanEmail = (v: string) => v.replace(/\s/g, "").toLowerCase().slice(0, 150);

/** Returns a message, or undefined when the email is fine. */
export function emailError(v: string): string | undefined {
  if (!v) return "Enter your email address.";
  if (!EMAIL_RE.test(v)) return "Enter a valid email, e.g. name@example.com.";
}

/** The bare 10 digits. Older records were saved with +91. */
function bareMobile(v?: string | null) {
  const d = (v ?? "").replace(/\D/g, "");
  return d.length === 12 && d.startsWith("91") ? d.slice(2) : d;
}

/** "9876543210" → "+91 98765 43210", for showing to people. */
export function displayMobile(v?: string | null) {
  const d = bareMobile(v);
  return MOBILE_RE.test(d) ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : (v ?? "");
}

/** "9876543210" → "919876543210", for tel: and wa.me links. */
export function mobileForLink(v?: string | null) {
  const d = bareMobile(v);
  return MOBILE_RE.test(d) ? `91${d}` : d;
}
