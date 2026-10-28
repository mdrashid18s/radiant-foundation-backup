// Single source of truth for organisation details.
//
// SAMPLE CONTENT: the name, registration numbers, figures and stories on this
// site are realistic examples so the design can be reviewed. Replace them with
// the foundation's real details before launch.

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
    phone: "+91 98100 00000",
    phoneHref: "tel:+919810000000",
    whatsappHref: "https://wa.me/919810000000",
    address: ["Near Collectorate, Laheriasarai", "Darbhanga, Bihar 846001", "India"],
    hours: "Mon–Sat, 10:00–18:00 IST",
    mapUrl: "https://maps.google.com/?q=Laheriasarai+Darbhanga",
    mapEmbed: "https://maps.google.com/maps?q=Laheriasarai%20Darbhanga&z=14&output=embed",
  },

  // Shown on the donate thank-you page while online payment is not live.
  offlineGiving: {
    accountName: "Radiant Foundation",
    bankName: "State Bank of India",
    accountNumber: "00000000000",
    ifsc: "SBIN0000000",
    branch: "Laheriasarai, Darbhanga",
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
