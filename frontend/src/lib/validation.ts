// The one set of rules for people's names, mobile numbers and emails. Forms use them through
// components/PersonFields.tsx. The API has the same rules in apis/app/Support/PersonRules.php.

type Lang = "en" | "hi";

// \p{M} = combining marks: the vowel signs in Hindi names such as "कुमार" are marks, not letters.
export const NAME_RE = /^\p{L}[\p{L}\p{M}]*( \p{L}[\p{L}\p{M}]*)*$/u;
export const MOBILE_RE = /^[6-9]\d{9}$/;
export const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

// Cleaners run on every keystroke, so a character that is not allowed never appears.

/** Letters and single spaces. */
export const cleanName = (v: string) =>
  v.replace(/[^\p{L}\p{M} ]/gu, "").replace(/ {2,}/g, " ").replace(/^ /, "").slice(0, 120);

/** Digits only, at most 10. A pasted "+91 98765 43210" or "098765 43210" becomes the 10 digits. */
export function cleanMobile(v: string) {
  let d = v.replace(/\D/g, "");
  if (d.length > 10 && d.startsWith("91")) d = d.slice(2);
  else if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
}

export const cleanEmail = (v: string) => v.replace(/\s/g, "").toLowerCase().slice(0, 150);

// Checks return a message, or undefined when the value is fine. An optional field may be empty.

export function nameError(v: string, lang: Lang = "en", required = true): string | undefined {
  const n = v.trim();
  if (!n) return required ? (lang === "hi" ? "कृपया अपना पूरा नाम लिखें।" : "Enter your full name.") : undefined;
  if (!NAME_RE.test(n)) {
    return lang === "hi"
      ? "केवल अक्षर और स्पेस लिखें, अंक या चिह्न नहीं।"
      : "Use letters and spaces only — no numbers or symbols.";
  }
  if (n.length < 2) return lang === "hi" ? "नाम बहुत छोटा है।" : "Name is too short.";
}

export function mobileError(v: string, lang: Lang = "en", required = true): string | undefined {
  if (!v) return required ? (lang === "hi" ? "कृपया अपना मोबाइल नंबर लिखें।" : "Enter your mobile number.") : undefined;
  if (!MOBILE_RE.test(v)) {
    return lang === "hi"
      ? "10 अंकों का सही मोबाइल नंबर लिखें (6–9 से शुरू)।"
      : "Enter a valid 10-digit Indian mobile number (starts with 6–9).";
  }
}

export function emailError(v: string, lang: Lang = "en", required = true): string | undefined {
  const e = v.trim();
  if (!e) return required ? (lang === "hi" ? "कृपया अपना ईमेल लिखें।" : "Enter your email address.") : undefined;
  if (!EMAIL_RE.test(e)) {
    return lang === "hi" ? "सही ईमेल लिखें, जैसे name@example.com" : "Enter a valid email, e.g. name@example.com.";
  }
}

/** "9876543210" → "+91 98765 43210", for showing to people. */
export function displayMobile(v?: string | null) {
  const d = cleanMobile(v ?? "");
  return MOBILE_RE.test(d) ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : (v ?? "");
}
