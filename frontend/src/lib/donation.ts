// Shared by the donate form (client) and /api/donations (server),
// so validation rules are defined once.

import { programmes } from "@/content/programmes";

export const PRESET_AMOUNTS = [1000, 2500, 5000, 10000] as const;
export const MIN_AMOUNT = 100;
export const MAX_AMOUNT = 1_000_000;

export const DESIGNATIONS = programmes.map((p) => ({ value: p.slug, label: p.title }));

export type DonationInput = {
  amount: number;
  designation: string;
  name: string;
  email: string;
  phone: string;
  wants80G: boolean;
  pan: string;
  address: string;
  isIndianCitizen: boolean;
  consentUpdates: boolean;
  // Honeypot — real users never fill this.
  website?: string;
};

export type DonationErrors = Partial<Record<keyof DonationInput, string>>;

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?[0-9 ]{10,15}$/;

export function validateDonation(d: DonationInput): DonationErrors {
  const e: DonationErrors = {};

  if (!Number.isFinite(d.amount) || !Number.isInteger(d.amount)) {
    e.amount = "Enter an amount in whole rupees.";
  } else if (d.amount < MIN_AMOUNT) {
    e.amount = `The minimum donation is ₹${MIN_AMOUNT}.`;
  } else if (d.amount > MAX_AMOUNT) {
    e.amount = `For gifts above ${formatINR(MAX_AMOUNT)}, please contact us directly.`;
  }
  if (!DESIGNATIONS.some((x) => x.value === d.designation)) e.designation = "Choose a programme.";

  if (d.name.trim().length < 2) e.name = "Enter your full name.";
  if (!EMAIL_RE.test(d.email.trim())) e.email = "Enter a valid email address.";
  if (!PHONE_RE.test(d.phone.trim())) e.phone = "Enter a valid phone number.";

  if (d.wants80G) {
    if (!PAN_RE.test(d.pan.trim().toUpperCase())) e.pan = "Enter a valid 10-character PAN, e.g. ABCDE1234F.";
    if (d.address.trim().length < 10) e.address = "Enter your full postal address for the receipt.";
  }

  if (!d.isIndianCitizen) e.isIndianCitizen = "Please confirm you are an Indian citizen.";

  return e;
}

export function formatINR(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

// Human-readable reference quoted on bank/UPI transfers, e.g. DN-20260926-3F9A1C.
export function newReference() {
  const d = new Date();
  const date = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase();
  return `DN-${date}-${rand}`;
}
