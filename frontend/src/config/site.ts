// Single source of truth for organisation details (address, mobile number, trustees, registration).
// Change values here once and every page, footer, receipt, and postcard updates automatically.

const CONTACT_PHONE = "+91 98100 00000";
const CONTACT_PHONE_DIGITS = CONTACT_PHONE.replace(/\D+/g, "");

export const site = {
  name: "Radiant Foundation",
  shortName: "Radiant",
  // Shown under "Radiant" in the logo, and as the legal name in the footer.
  logoSubtitle: "India Foundation Charitable Trust & Welfare Society",
  legalName: "Radiant India Foundation Charitable Trust & Welfare Society",
  tagline: "Schooling, healthcare and livelihoods for families in 120 villages of Darbhanga, Bihar.",
  description:
    "Radiant Foundation is a registered non-profit working on education, health, women's livelihoods and the environment across Darbhanga district, Bihar, since 2014. All contributions receive an official donation receipt.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://areezsoftware.com/ngo",
  // Demo deployment: keep it out of search results. Set to false for a real launch.
  noindex: true,
  foundedYear: "2014",
  // Added to the real count from api/visits.php before it is shown in the footer.
  visitorCountStart: 12480,
  // Controls how many donations load initially on /profile and per page on /profile/donations.
  // Keep aligned with apis/config/ngo.php -> donor_history.
  donorHistory: {
    initialLimit: 3,
    perPage: 10,
    batchLimit: 25,
  },

  registration: {
    legalForm: "Registered Public Charitable Trust",
    registrationNo: "IV-1402/2014 (Sub-Registrar, Darbhanga)",
    pan: "AAATR0000K",
    section12A: "AAATR0000KE20214",
    section80G: "AAATR0000KF20214",
    csr1: "CSR00000000",
    darpan: "BR/2014/0000000",
    auditor: "Mehta & Rao, Chartered Accountants",
    // Leave empty if the foundation does not hold FCRA registration.
    // Without FCRA, only Indian citizens can donate.
    fcra: "",
  },

  contact: {
    email: "hello@radiantfoundation.org",
    phone: CONTACT_PHONE,
    phoneHref: `tel:+${CONTACT_PHONE_DIGITS}`,
    whatsappHref: `https://wa.me/${CONTACT_PHONE_DIGITS}`,
    postalCode: "847115",
    locationShort: "Gairpur",
    locationShortHi: "गैरपुर",
    address: ["At Gairpur", "Post Loam, Via Muria", "District Darbhanga", "Bihar 847115"],
    addressHi: ["ग्राम गैरपुर", "पोस्ट लोआम, वाया मुरिया", "जिला दरभंगा", "बिहार 847115"],
    hours: "Mon–Sat, 10:00–18:00 IST",
    hoursHi: "सोमवार–शनिवार, सुबह 10:00 से शाम 6:00 बजे तक",
    mapUrl: "https://maps.google.com/?q=Gairpur+Loam+Darbhanga+Bihar+847115",
    mapEmbed: "https://maps.google.com/maps?q=Gairpur%20Loam%20Darbhanga%20Bihar%20847115&z=13&output=embed",
  },

  trustees: [
    { name: "Md Ragbar Bedar", nameHi: "मो. रगबर बेदार", role: "Chairman", roleHi: "चेयरमैन" },
    { name: "Faisal Hasan", nameHi: "फैसल हसन", role: "President", roleHi: "अध्यक्ष" },
    { name: "Rambabu Sharma", nameHi: "रामबाबू शर्मा", role: "Member", roleHi: "सदस्य" },
  ],

  // Shown on the donate thank-you page while online payment is not live.
  offlineGiving: {
    accountName: "Radiant Foundation",
    bankName: "State Bank of India",
    accountNumber: "00000000000",
    ifsc: "SBIN0000000",
    branch: "Darbhanga, Bihar",
    upiId: "radiantfoundation@sbi",
  },

  social: [
    { label: "Instagram", href: "https://instagram.com/" },
    { label: "Facebook", href: "https://facebook.com/" },
    { label: "LinkedIn", href: "https://linkedin.com/" },
    { label: "YouTube", href: "https://youtube.com/" },
  ],
} as const;

// Header is capped at six links plus the Donate button.
export const mainNav = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Programmes", href: "/programmes" },
  { label: "Get Involved", href: "/get-involved" },
  { label: "Transparency", href: "/transparency" },
  { label: "Contact", href: "/contact" },
] as const;

export const legalNav = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms of Use", href: "/terms" },
  { label: "Donation & Refund Policy", href: "/refund-policy" },
] as const;
