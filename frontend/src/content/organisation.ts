// Organisation-wide sample figures and content. Replace with real data.

import { images } from "@/content/images";
import { site } from "@/config/site";

export const impactStats = [
  { value: 48000, suffix: "+", label: "People reached since 2014" },
  { value: 120, label: "Villages across 8 blocks" },
  { value: 86, suffix: "%", label: "Of spending goes to programmes" },
  { value: 11, label: "Years of audited accounts" },
];

// Featured fundraising campaign on the home and donate pages.
export const campaign = {
  title: "Back to School 2026",
  text: "500 children in our centres need a full school kit before the new session begins: uniform, shoes, bag and books.",
  goal: 1250000,
  raised: 837400,
  donors: 1264,
  endsOn: "31 October 2026",
  image: images.kidsWaving,
  designation: "education",
};

// How every ₹100 was spent in the last audited year.
export const spending = {
  year: "2025–26",
  totalSpend: "₹3.42 crore",
  split: [
    { label: "Programmes", share: 86, note: "Teachers, doctors, medicines, training and materials" },
    { label: "Fundraising", share: 6, note: "Donor communications and payment charges" },
    { label: "Administration", share: 8, note: "Audit, compliance, office and core staff" },
  ],
};

export const milestones = [
  { year: "2014", text: "Registered as a trust. Opened the first learning centre in Benipur with 40 children." },
  { year: "2016", text: "Held the first village health camp with four volunteer doctors." },
  { year: "2017", text: "Formed the first women's self-help group and started tailoring training." },
  { year: "2019", text: "Launched the tree-planting programme, run by women's groups." },
  { year: "2021", text: "Received CSR-1 registration. First corporate partnership." },
  { year: "2024", text: "Reached 100 villages and opened the 30th learning centre." },
  { year: "2026", text: "2,400 children enrolled and 140 health camps held to date." },
];

export const team = [
  { name: "Mr. Faishal", role: "Founder & Managing Trustee", bio: "Taught for 18 years in government schools in Darbhanga before founding Radiant in 2014." },
  { name: "Dr. Arvind Khanna", role: "Trustee, Health", bio: "Physician with 25 years at a Patna hospital. Leads the volunteer doctor network." },
  { name: "Farah Siddiqui", role: "Programme Director", bio: "Previously ran rural livelihoods projects in Bihar and Jharkhand for a national NGO." },
  { name: "Rajesh Tomar", role: "Head of Field Operations", bio: "Grew up in Benipur. Manages 60 field staff across 120 villages." },
  { name: "Neha Bansal", role: "Finance & Compliance", bio: "Chartered accountant. Handles audits, donation receipts and statutory filings." },
  { name: "Imran Qureshi", role: "Partnerships & CSR", bio: "Works with companies and foundations to design and report on funded projects." },
];

// Re-exported from src/config/site.ts so address & trustees have a single source of truth.
export const trustees = site.trustees;

export const trustAddress = {
  postalCode: site.contact.postalCode,
  en: site.contact.address,
  hi: site.contact.addressHi,
};

export const testimonials = [
  {
    quote: "I get a short update every quarter with photos and numbers from the centre my donation supports. That is why I keep giving.",
    name: "Priya Nair",
    role: "Donor since 2021",
  },
  {
    quote: "Their utilisation reports were the clearest of any partner we funded that year. Every rupee was accounted for, down to the village.",
    name: "CSR Lead",
    role: "Manufacturing company, Patna",
  },
  {
    quote: "I teach English at the Benipur centre every Saturday. The children are sharp, and the team treats volunteers as part of the staff.",
    name: "Karan Malhotra",
    role: "Volunteer teacher",
  },
  {
    quote: "I volunteer at the eye camps twice a year. The field team does the groundwork so well that we can see 150 patients in a day without anyone waiting in the sun.",
    name: "Dr. Shalini Verma",
    role: "Ophthalmologist, volunteer doctor",
  },
  {
    quote: "We ran a Diwali collection in our office and funded 60 school kits. Two months later we got photographs of the children in their new uniforms.",
    name: "Ankit Sharma",
    role: "Workplace fundraiser, Gurugram",
  },
  {
    quote: "My official receipt arrived within a week, and I was sent the audited accounts the same day I asked for them. That is rare.",
    name: "Sunil Gupta",
    role: "Donor since 2019",
  },
];

export const faqs = [
  {
    q: "Will I receive an official donation receipt?",
    a: "Yes. Radiant Foundation provides an official donation receipt for every contribution. We email your receipt within 7 working days, and you can also download it anytime from your donor account.",
  },
  {
    q: "Can I choose which programme my money goes to?",
    a: "Yes. Choose a programme on the donation form, and your gift is used only for that programme. If you choose 'Where it is needed most', we put it where the gap is largest that quarter.",
  },
  {
    q: "Can I donate from outside India?",
    a: "We do not yet hold FCRA registration, so we can accept donations only from Indian citizens, including NRIs donating from an Indian bank account.",
  },
  {
    q: "Do you accept donations in kind?",
    a: "We accept new books, stationery and school bags. Please call us first so we can tell you what is needed right now.",
  },
];
