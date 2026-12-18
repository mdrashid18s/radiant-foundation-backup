import type { StaticImageData } from "next/image";
import { images } from "@/content/images";

export type Programme = {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  problem: string;
  approach: { title: string; text: string }[];
  where: string;
  since: string;
  image: StaticImageData | string;
  imageAlt: string;
  gallery: { src: StaticImageData | string; alt: string }[];
  facts: { label: string; value: number; suffix?: string; prefix?: string }[];
  // What a typical gift pays for; used on the programme page and donate form.
  giftExamples: { amount: number; covers: string }[];
  story: { name: string; place: string; quote: string };
};

export const programmes: Programme[] = [
  {
    slug: "education",
    title: "Education",
    tagline: "Keeping children in school, and learning.",
    summary:
      "32 after-school learning centres help children from Class 1 to 12 keep up in school. We also pay fees, uniforms and books for children who would otherwise leave.",
    problem:
      "In the blocks where we work, one in four girls leaves school before Class 10. Families take children out when a fee is due or a sibling needs minding. Children who fall behind in reading by Class 3 rarely catch up.",
    approach: [
      { title: "Learning centres", text: "Two hours every evening with a trained teacher from the same village. Classes are small, with no more than 25 children, and grouped by learning level, not age." },
      { title: "Fees, books and uniforms", text: "We pay the school costs directly for children from families earning under ₹10,000 a month, so no child leaves over a fee." },
      { title: "Attendance follow-up", text: "Our field workers visit the home of any child who misses three days in a row, and sort out the cause with the family." },
      { title: "Board exam support", text: "Extra weekend classes in maths, science and English for Classes 9 to 12, with past-paper practice." },
    ],
    where: "Benipur & Bahadurpur blocks",
    since: "2014",
    image: images.education,
    imageAlt: "Two schoolgirls in uniform writing in notebooks at a classroom desk",
    gallery: [
      { src: images.education2, alt: "Young children in uniform sitting at desks in a classroom" },
      { src: images.education3, alt: "A group of smiling boys in blue school uniforms" },
      { src: images.schoolgirl, alt: "A schoolgirl standing in a classroom with her classmates" },
    ],
    facts: [
      { label: "Children enrolled this year", value: 2400, suffix: "+" },
      { label: "Learning centres", value: 32 },
      { label: "Class 10 pass rate", value: 86, suffix: "%" },
    ],
    giftExamples: [
      { amount: 1000, covers: "Books, notebooks and a school bag for one child for a year" },
      { amount: 2500, covers: "A full school kit, including uniform, shoes and books" },
      { amount: 6000, covers: "One child's school fees and learning-centre place for a year" },
    ],
    story: {
      name: "Anjali, 15",
      place: "Benipur, Darbhanga",
      quote: "My father wanted me to stop after Class 8. The centre teacher came home twice to talk to him. Now I am in Class 10 and I want to become a nurse.",
    },
  },
  {
    slug: "health",
    title: "Health",
    tagline: "A doctor within reach of every village.",
    summary:
      "We run health camps every month in villages at least 15 km from a clinic. We also give free medicines, arrange hospital referrals and provide nutrition support for mothers and infants.",
    problem:
      "In many of our villages the nearest primary health centre is over an hour away. People put off treatment until an illness becomes serious. Anaemia affects more than half of the pregnant women we screen.",
    approach: [
      { title: "Monthly health camps", text: "Volunteer doctors from Darbhanga and Patna hospitals hold general, eye and women's health camps. Around 130 patients are seen on an average day." },
      { title: "Free medicines", text: "A three-month supply for chronic conditions such as diabetes and hypertension, with a check-up every three months." },
      { title: "Mother and child nutrition", text: "Iron supplements, monthly nutrition kits and growth monitoring for pregnant women and children under two." },
      { title: "Hospital referrals", text: "Patients who need surgery or specialist care are escorted to district and partner hospitals, with transport paid." },
    ],
    where: "Keoti & Jale blocks",
    since: "2016",
    image: images.health,
    imageAlt: "A community health worker checking a man's pulse at a village clinic",
    gallery: [
      { src: images.health2, alt: "Women waiting in line at a health camp" },
      { src: images.health3, alt: "A mother holding her infant" },
      { src: images.womenGroup, alt: "Women and children from a partner village" },
    ],
    facts: [
      { label: "Patients treated", value: 18500, suffix: "+" },
      { label: "Health camps held", value: 140 },
      { label: "Volunteer doctors", value: 45 },
    ],
    giftExamples: [
      { amount: 500, covers: "Medicines for one diabetic patient for a month" },
      { amount: 2500, covers: "Nutrition kits for five pregnant women for a month" },
      { amount: 15000, covers: "One complete village health camp, including doctors' travel" },
    ],
    story: {
      name: "Sunita Devi, 52",
      place: "Keoti, Darbhanga",
      quote: "I had headaches for two years and thought it was my eyes. At the camp they found my blood pressure was very high. I take my medicine now and the headaches have stopped.",
    },
  },
  {
    slug: "livelihoods",
    title: "Women's Livelihoods",
    tagline: "Skills, savings and a steady income.",
    summary:
      "Six-month tailoring and digital-skills courses, self-help groups that save together and give each other loans, and buyers for the products the women make.",
    problem:
      "Most women in our villages have no income of their own, and many have never used a bank account. Loans come from moneylenders at 5% a month. Without earnings of their own, women have little say in decisions about their children's schooling or health.",
    approach: [
      { title: "Skills training", text: "Six-month courses in tailoring, beauty services and basic computers, with a certificate from a government skills council." },
      { title: "Self-help groups", text: "Groups of 12 to 15 women save every month, take turns borrowing, and are linked to bank credit after a year." },
      { title: "Market linkages", text: "Bulk orders for school uniforms, cloth bags and festive products from schools and companies in Darbhanga and Patna." },
      { title: "Financial literacy", text: "Bank accounts, UPI, insurance and pension schemes, explained in Hindi and Maithili at group meetings." },
    ],
    where: "Hayaghat & Singhwara blocks",
    since: "2017",
    image: images.livelihoods,
    imageAlt: "A woman stitching fabric on a sewing machine in a tailoring workshop",
    gallery: [
      { src: images.livelihoods2, alt: "A smiling young woman working at a sewing machine" },
      { src: images.livelihoods3, alt: "Members of a women's self-help group sitting together" },
      { src: images.womenSaris, alt: "Women in colourful saris at a community gathering" },
    ],
    facts: [
      { label: "Women trained", value: 1150, suffix: "+" },
      { label: "Self-help groups", value: 96 },
      { label: "Average monthly earnings", value: 6800, prefix: "₹" },
    ],
    giftExamples: [
      { amount: 3000, covers: "Training materials and fabric for one woman's full course" },
      { amount: 9500, covers: "A sewing machine for a graduate starting her own work" },
      { amount: 25000, covers: "Seed capital for a new self-help group of 15 women" },
    ],
    story: {
      name: "Rekha, 34",
      place: "Singhwara, Darbhanga",
      quote: "Our group stitched 800 school uniforms last season. I earn about ₹7,000 a month now, and I paid my son's college admission fee myself.",
    },
  },
  {
    slug: "environment",
    title: "Environment",
    tagline: "Trees that survive, water that stays.",
    summary:
      "Native-tree planting that we track for three years, reviving village ponds, and waste segregation with households. The work is planned and done by village women's groups.",
    problem:
      "Darbhanga floods almost every monsoon, and many of its traditional ponds have been filled in or choked with silt. Many plantation drives count saplings on the day of planting, but most of those saplings die within a year.",
    approach: [
      { title: "Plantations that survive", text: "Native species such as neem, jamun, peepal and amla, planted by women's groups who are paid to water and protect each tree for three years." },
      { title: "Pond revival", text: "Desilting and bank planting of village ponds with the gram panchayat, so they absorb flood water and hold it through the dry months." },
      { title: "Waste segregation", text: "Door-to-door training and compost pits in partner villages, run with the gram panchayat." },
      { title: "Eco-clubs in schools", text: "Students run school nurseries and water audits as part of our learning centres." },
    ],
    where: "Baheri & Manigachhi blocks",
    since: "2019",
    image: images.environment,
    imageAlt: "A woman in a pink sari digging soil beside a young tree",
    gallery: [
      { src: images.environment2, alt: "Village women standing around a young tree they planted" },
      { src: images.environment3, alt: "A women's group working in a plantation field" },
      { src: images.communityMeeting, alt: "A village meeting held outdoors in a field" },
    ],
    facts: [
      { label: "Trees planted", value: 62000, suffix: "+" },
      { label: "Three-year survival rate", value: 78, suffix: "%" },
      { label: "Ponds revived", value: 24 },
    ],
    giftExamples: [
      { amount: 500, covers: "Five native saplings, planted and cared for over three years" },
      { amount: 5000, covers: "Fifty trees, enough to start a village grove" },
      { amount: 35000, covers: "Desilting and bank planting for part of a village pond" },
    ],
    story: {
      name: "Kamla, 41",
      place: "Baheri, Darbhanga",
      quote: "We planted 2,000 trees on the panchayat land. We are paid to look after them, so we check every one. Most of them are taller than me now.",
    },
  },
];

export function getProgramme(slug: string) {
  return programmes.find((p) => p.slug === slug);
}
