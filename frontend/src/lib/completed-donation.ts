import { aesDecryptJson, aesEncryptJson } from "@/lib/crypto";
import type { DonationInput } from "@/lib/donation";

export type CompletedDonation = Pick<
  DonationInput,
  "name" | "email" | "phone" | "pan" | "address" | "amount" | "designation" | "wants80G"
>;

// The donor leaves the site to pay, so the form's details wait here until they return.
const PENDING_KEY = "ngo_pending_donation";
const PRESET_KEY = "ngo_donation_preset";

/** Store a chosen amount before navigating to /donate without putting amount= in the URL. */
export function stashDonationPreset(amount: number) {
  if (!Number.isFinite(amount) || amount <= 0) return;
  try {
    sessionStorage.setItem(PRESET_KEY, String(Math.round(amount)));
  } catch {}
}

export function peekDonationPreset(): number | null {
  try {
    const raw = sessionStorage.getItem(PRESET_KEY);
    if (!raw || !/^\d+$/.test(raw)) return null;
    const n = Number(raw);
    return n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function clearDonationPreset() {
  try {
    sessionStorage.removeItem(PRESET_KEY);
  } catch {}
}

export async function stashPendingDonation(reference: string, d: CompletedDonation) {
  const { name, email, phone, pan, address, amount, designation, wants80G } = d;
  try {
    const sealed = await aesEncryptJson({
      reference,
      details: { name, email, phone, pan, address, amount, designation, wants80G },
    });
    sessionStorage.setItem(PENDING_KEY, sealed);
  } catch {}
}

/** Returns the stashed details for this reference, once (decrypting AES-256-GCM if sealed). */
export async function takePendingDonation(reference?: string): Promise<CompletedDonation | null> {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const pending = await aesDecryptJson<{ reference?: string; details?: CompletedDonation }>(raw);
    if (!pending || pending.reference !== reference || !pending.details) return null;
    sessionStorage.removeItem(PENDING_KEY);
    return pending.details;
  } catch {
    return null;
  }
}

/** Remember the donor on this device, so receipts and the next donation are filled in. */
export function saveDonorSession(d: CompletedDonation) {
  try {
    const raw = localStorage.getItem("ngo_donor");
    const cur = raw ? JSON.parse(raw) : {};
    localStorage.setItem(
      "ngo_donor",
      JSON.stringify({
        ...cur,
        name: d.name || cur.name,
        email: d.email || cur.email,
        phone: d.phone || cur.phone,
        pan: d.pan || cur.pan,
        address: d.address || cur.address,
      }),
    );
    window.dispatchEvent(new Event("ngo_donor_updated"));
  } catch {}
}

const causeTitles: Record<string, { en: string; hi: string }> = {
  education: { en: "Children's Education & Books", hi: "बच्चों की शिक्षा एवं किताबें" },
  health: { en: "Rural Health Camp & Medicines", hi: "ग्रामीण स्वास्थ्य शिविर एवं दवाएं" },
  livelihoods: { en: "Women's Tailoring & Livelihoods", hi: "महिला सिलाई एवं आजीविका" },
  environment: { en: "Village Tree Plantation & Water", hi: "वृक्षारोपण एवं जल संरक्षण" },
  general: { en: "Community Welfare Fund", hi: "सामुदायिक कल्याण कोष" },
};

/** Show a completed donation in the recent-donations toast straight away. */
export function broadcastNewDonation(d: CompletedDonation) {
  try {
    let city = "Darbhanga";
    const parts = (d.address ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) city = parts[parts.length - 2];
    else if (parts.length === 1) city = parts[0];

    const cause = causeTitles[d.designation] || causeTitles.general;
    const item = {
      id: Date.now(),
      name: (d.name || "Supporter").trim(),
      city,
      amount: Number(d.amount),
      causeEn: cause.en,
      causeHi: cause.hi,
      timeEn: "Just now",
      timeHi: "अभी-अभी",
      wants_80g: Boolean(d.wants80G),
      created_at: new Date().toISOString(),
    };

    try {
      const raw = localStorage.getItem("ngo_recent_donations");
      const list: { name: string; amount: number }[] = raw ? JSON.parse(raw) : [];
      const updated = [item, ...list.filter((x) => x.name !== item.name || x.amount !== item.amount)].slice(0, 10);
      localStorage.setItem("ngo_recent_donations", JSON.stringify(updated));
    } catch {}

    window.dispatchEvent(new CustomEvent("ngo_donation_completed", { detail: item }));
  } catch (err) {
    console.error("Error broadcasting donation:", err);
  }
}
