"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Language = "en" | "hi";

export interface Translations {
  navHome: string;
  navAbout: string;
  navProgrammes: string;
  navGetInvolved: string;
  navTransparency: string;
  navContact: string;
  navDonate: string;
  donorPortal: string;
  taxExemptionTitle: string;
  taxExemptionSubtitle: string;
  heroEyebrow: string;
  heroTitle1: string;
  heroTitleHighlight: string;
  heroTitle2: string;
  heroTagline: string;
  donateNow: string;
  seeOurWork: string;
  watchVideo: string;
  recentDonation: string;
  verifiedDonor: string;
  minutesAgo: string;
  hoursAgo: string;
  peopleReached: string;
  villagesCovered: string;
  spentOnPrograms: string;
  yearsOfAudit: string;
  whoWeAreEyebrow: string;
  whoWeAreTitle: string;
  whoWeAreYearsBadge: string;
  whoWeAreVillagesBadge: string;
  whoWeAreStoryP1: string;
  whoWeAreStoryP2: string;
  whoWeAreFounderRole: string;
  ourStoryLink: string;
  programmesEyebrow: string;
  programmesTitle: string;
  programmesTitleHighlight: string;
  allProgrammesLink: string;
  campaignLiveBadge: string;
  campaignEyebrow: string;
  campaignTitle: string;
  campaignLead: string;
  campaignItemUniform: string;
  campaignItemBag: string;
  campaignItemBooks: string;
  campaignItemKitTotal: string;
  campaignFunded: string;
  campaignDonors: string;
  campaignEndsOn: string;
  campaignGiveKitBtn: string;
  storyEyebrow: string;
  storyLink: string;
  giftLadderEyebrow: string;
  giftLadderTitle: string;
  giftLadderTitleHighlight: string;
  giftLadderLead: string;
  giftLadderGiveThis: string;
  gift1000Covers: string;
  gift2500Covers: string;
  gift5000Covers: string;
  gift10000Covers: string;
  transparencyEyebrow: string;
  transparencyTitle: string;
  transparencyLead: string;
  transparencyProgramsLabel: string;
  transparencyFundraisingLabel: string;
  transparencyAdminLabel: string;
  transparencyReportsLink: string;
  transparencyFeature1Title: string;
  transparencyFeature1Desc: string;
  transparencyFeature2Title: string;
  transparencyFeature2Desc: string;
  transparencyFeature3Title: string;
  transparencyFeature3Desc: string;
  transparencyFeature4Title: string;
  transparencyFeature4Desc: string;
  galleryEyebrow: string;
  galleryTitle: string;
  galleryLead: string;
  galleryAll: string;
  galleryEducation: string;
  galleryHealth: string;
  galleryLivelihoods: string;
  galleryEnvironment: string;
  testimonialsEyebrow: string;
  testimonialsTitle: string;
  testimonialsTitleHighlight: string;
  getInvolvedEyebrow: string;
  getInvolvedTitle: string;
  getInvolvedTitleHighlight: string;
  getInvolvedVolunteerTitle: string;
  getInvolvedVolunteerDesc: string;
  getInvolvedCsrTitle: string;
  getInvolvedCsrDesc: string;
  getInvolvedFundraiseTitle: string;
  getInvolvedFundraiseDesc: string;
  getInvolvedFindOutHow: string;
  faqEyebrow: string;
  faqTitle: string;
  faqTitleHighlight: string;
  faqContactPrompt: string;
  faqWriteToUs: string;
  ctaTitle: string;
  ctaText: string;
  ctaDonateBtn: string;
  ctaVolunteerBtn: string;
  footerProgrammes: string;
  footerOrganisation: string;
  footerContact: string;
  footerAboutUs: string;
  footerTransparency: string;
  footerGetInvolved: string;
  footerDonate: string;
  footerReceiptBadge: string;
  footerRights: string;
  footerDevelopedBy: string;
  footerHours: string;
}

const translations: Record<Language, Translations> = {
  en: {
    navHome: "Home",
    navAbout: "About",
    navProgrammes: "Programmes",
    navGetInvolved: "Get Involved",
    navTransparency: "Transparency",
    navContact: "Contact",
    navDonate: "Donate",
    donorPortal: "Donor Portal",
    taxExemptionTitle: "50% Tax Exemption Under Section 80G",
    taxExemptionSubtitle: "All donations receive an official IT tax exemption receipt (Reg: AAATR0000KF20214)",
    heroEyebrow: "Since 2014 · Darbhanga, Bihar",
    heroTitle1: "Every child in school. Every village",
    heroTitleHighlight: "within reach",
    heroTitle2: "of care.",
    heroTagline: "Schooling, healthcare and livelihoods for families in 120 villages of Darbhanga, Bihar.",
    donateNow: "Donate now",
    seeOurWork: "See our work",
    watchVideo: "Watch 1-min field story",
    recentDonation: "Recent Contribution",
    verifiedDonor: "Verified Donor",
    minutesAgo: "m ago",
    hoursAgo: "h ago",
    peopleReached: "People reached since 2014",
    villagesCovered: "Villages across 8 blocks",
    spentOnPrograms: "Of spending goes to programmes",
    yearsOfAudit: "Years of audited accounts",
    whoWeAreEyebrow: "Who we are",
    whoWeAreTitle: "We started with one classroom and forty children.",
    whoWeAreYearsBadge: "12 yrs",
    whoWeAreVillagesBadge: "in the same villages",
    whoWeAreStoryP1: "In 2014, Mr. Faishal, a retired government school teacher, opened an evening class in Benipur for children who were falling behind. The families asked for more. Today Radiant runs schools support, health camps, women's groups and tree planting in 120 villages.",
    whoWeAreStoryP2: "Our field staff come from the villages they serve. Every programme is planned with the gram panchayat. Every rupee is reported in an audited annual statement that anyone can read.",
    whoWeAreFounderRole: "Founder & Managing Trustee",
    ourStoryLink: "Our story →",
    programmesEyebrow: "What we do",
    programmesTitle: "Four programmes,",
    programmesTitleHighlight: "one community.",
    allProgrammesLink: "All programmes →",
    campaignLiveBadge: "Live campaign",
    campaignEyebrow: "Help us reach the goal",
    campaignTitle: "500 children. One new school year.",
    campaignLead: "The new session starts in November. Each kit costs ₹2,500 and is bought from local shops. Every child's kit is recorded with the centre and the name of the child who received it.",
    campaignItemUniform: "Uniform & shoes",
    campaignItemBag: "School bag & stationery",
    campaignItemBooks: "Textbooks & notebooks",
    campaignItemKitTotal: "One complete kit",
    campaignFunded: "funded",
    campaignDonors: "donors",
    campaignEndsOn: "Ends",
    campaignGiveKitBtn: "Give a school kit, ₹2,500",
    storyEyebrow: "Student Spotlight",
    storyLink: "Read about our education work →",
    giftLadderEyebrow: "Your donation at work",
    giftLadderTitle: "What your gift",
    giftLadderTitleHighlight: "pays for.",
    giftLadderLead: "We tell you exactly what each amount covers, so you know where your money goes.",
    giftLadderGiveThis: "Give this",
    gift1000Covers: "Two pairs of shoes and warm socks for winter",
    gift2500Covers: "One full school kit: uniform, shoes, bag and books",
    gift5000Covers: "Health screening and follow-up care for 25 children",
    gift10000Covers: "Learning materials and teacher support for a classroom of 30 for one month",
    transparencyEyebrow: "Transparency",
    transparencyTitle: "Where every ₹100 goes.",
    transparencyLead: "From our audited accounts for 2025–26. Total spend: ₹3.42 crore.",
    transparencyProgramsLabel: "Programmes",
    transparencyFundraisingLabel: "Fundraising",
    transparencyAdminLabel: "Administration",
    transparencyReportsLink: "Read our reports and registrations →",
    transparencyFeature1Title: "Registered & audited",
    transparencyFeature1Desc: "A registered public charitable trust, audited every year by independent chartered accountants.",
    transparencyFeature2Title: "Receipt on every gift",
    transparencyFeature2Desc: "Official receipts are emailed within 7 working days for every contribution.",
    transparencyFeature3Title: "Reports in public",
    transparencyFeature3Desc: "Annual reports and audited statements for every year since 2014.",
    transparencyFeature4Title: "Donor updates",
    transparencyFeature4Desc: "Quarterly updates with photos and numbers from the programme you support.",
    galleryEyebrow: "Ground Impact",
    galleryTitle: "Stories from the villages",
    galleryLead: "Explore real field photos and ground stories from our learning centres, medical camps, and livelihood collectives.",
    galleryAll: "All",
    galleryEducation: "Education",
    galleryHealth: "Health",
    galleryLivelihoods: "Livelihoods",
    galleryEnvironment: "Environment",
    testimonialsEyebrow: "In their words",
    testimonialsTitle: "Why people",
    testimonialsTitleHighlight: "stay with us.",
    getInvolvedEyebrow: "Get involved",
    getInvolvedTitle: "More than",
    getInvolvedTitleHighlight: "money.",
    getInvolvedVolunteerTitle: "Volunteer",
    getInvolvedVolunteerDesc: "Teach on weekends, help at health camps, or lend a skill such as design, accounts or photography.",
    getInvolvedCsrTitle: "Partner through CSR",
    getInvolvedCsrDesc: "Fund a programme under Schedule VII. You get quarterly progress and utilisation reports.",
    getInvolvedFundraiseTitle: "Fundraise for us",
    getInvolvedFundraiseDesc: "Mark a birthday, run a marathon or organise a collection at your office. We will help you set it up.",
    getInvolvedFindOutHow: "Find out how",
    faqEyebrow: "Questions",
    faqTitle: "Before you",
    faqTitleHighlight: "give.",
    faqContactPrompt: "Something else? Call",
    faqWriteToUs: "or write to us",
    ctaTitle: "Your gift keeps a child in school, a clinic open, a tree growing.",
    ctaText: "Every contribution is acknowledged with an official donation receipt within 7 working days.",
    ctaDonateBtn: "Donate now",
    ctaVolunteerBtn: "Volunteer with us",
    footerProgrammes: "Programmes",
    footerOrganisation: "Organisation",
    footerContact: "Contact",
    footerAboutUs: "About us",
    footerTransparency: "Transparency & reports",
    footerGetInvolved: "Volunteer & partner",
    footerDonate: "Donate",
    footerReceiptBadge: "Official donation receipt on every contribution",
    footerRights: "All rights reserved.",
    footerDevelopedBy: "Developed by",
    footerHours: "Mon – Sat, 9:00 am – 6:00 pm",
  },
  hi: {
    navHome: "होम",
    navAbout: "हमारे बारे में",
    navProgrammes: "कार्यक्रम",
    navGetInvolved: "सहयोग करें",
    navTransparency: "पारदर्शिता",
    navContact: "संपर्क",
    navDonate: "दान करें",
    donorPortal: "दाता पोर्टल",
    taxExemptionTitle: "धारा 80G के तहत 50% आयकर छूट",
    taxExemptionSubtitle: "सभी दानों पर आधिकारिक आयकर छूट रसीद उपलब्ध है (पंजीकरण: AAATR0000KF20214)",
    heroEyebrow: "2014 से निरंतर · दरभंगा, बिहार",
    heroTitle1: "हर बच्चा स्कूल में। हर गाँव तक",
    heroTitleHighlight: "स्वास्थ्य सेवा",
    heroTitle2: "की पहुँच।",
    heroTagline: "दरभंगा, बिहार के 120 गाँवों में परिवारों के लिए शिक्षा, स्वास्थ्य और आजीविका सशक्तिकरण।",
    donateNow: "दान करें",
    seeOurWork: "हमारे कार्य देखें",
    watchVideo: "1-मिनट की ज़मीनी कहानी देखें",
    recentDonation: "हालिया योगदान",
    verifiedDonor: "सत्यापित दाता",
    minutesAgo: "मिनट पहले",
    hoursAgo: "घंटे पहले",
    peopleReached: "2014 से अब तक लाभान्वित लोग",
    villagesCovered: "8 प्रखंडों के अंतर्गत गाँव",
    spentOnPrograms: "कुल खर्च सीधे कार्यक्रमों पर",
    yearsOfAudit: "वर्षों का पारदर्शी ऑडिट",
    whoWeAreEyebrow: "हमारा परिचय",
    whoWeAreTitle: "हमने एक कक्षा और चालीस बच्चों से शुरुआत की थी।",
    whoWeAreYearsBadge: "12 वर्ष",
    whoWeAreVillagesBadge: "उन्हीं गाँवों में निरंतर सेवा",
    whoWeAreStoryP1: "2014 में, सेवानिवृत्त शिक्षक श्री फैसल ने बेनीपुर में उन बच्चों के लिए एक शाम की कक्षा शुरू की जो पढ़ाई में पीछे छूट रहे थे। परिवारों ने और सहयोग माँगा। आज हम 120 गाँवों में शिक्षा, स्वास्थ्य, महिला स्वावलंबन और वृक्षारोपण का कार्य कर रहे हैं।",
    whoWeAreStoryP2: "हमारा ज़मीनी दल उन्हीं गाँवों से है जिनकी वे सेवा करते हैं। हर कार्यक्रम ग्राम पंचायत के साथ मिलकर तय होता है और पाई-पाई का हिसाब ऑडिटेड रिपोर्ट में जनता के समक्ष रखा जाता है।",
    whoWeAreFounderRole: "संस्थापक एवं प्रबंध न्यासी",
    ourStoryLink: "हमारी कहानी पढ़ें →",
    programmesEyebrow: "हमारा कार्यक्षेत्र",
    programmesTitle: "चार प्रमुख कार्यक्रम,",
    programmesTitleHighlight: "एक समर्पित समुदाय।",
    allProgrammesLink: "सभी कार्यक्रम देखें →",
    campaignLiveBadge: "सक्रिय अभियान",
    campaignEyebrow: "लक्ष्य तक पहुँचने में मदद करें",
    campaignTitle: "500 बच्चे। नया शैक्षणिक सत्र।",
    campaignLead: "नया सत्र नवंबर से शुरू हो रहा है। प्रत्येक स्कूल किट की लागत ₹2,500 है और इसे स्थानीय विक्रेताओं से खरीदा जाता है। प्रत्येक बच्चे की किट का रिकॉर्ड केंद्र और बच्चे के नाम के साथ दर्ज रहता है।",
    campaignItemUniform: "यूनिफॉर्म एवं जूते",
    campaignItemBag: "स्कूल बैग एवं स्टेशनरी",
    campaignItemBooks: "पाठ्यपुस्तकें एवं कॉपियां",
    campaignItemKitTotal: "एक संपूर्ण स्कूल किट",
    campaignFunded: "एकत्रित",
    campaignDonors: "सहयोगी दाता",
    campaignEndsOn: "समापन तिथि",
    campaignGiveKitBtn: "एक स्कूल किट दान करें, ₹2,500",
    storyEyebrow: "ज़मीनी बदलाव की कहानी",
    storyLink: "हमारे शिक्षा अभियान के बारे में जानें →",
    giftLadderEyebrow: "आपके दान का प्रत्यक्ष प्रभाव",
    giftLadderTitle: "आपके सहयोग से",
    giftLadderTitleHighlight: "क्या संभव होता है।",
    giftLadderLead: "हम आपको पारदर्शी रूप से बताते हैं कि प्रत्येक राशि कहाँ खर्च होती है, ताकि आप जान सकें कि आपका धन कहाँ काम आ रहा है।",
    giftLadderGiveThis: "यह सहयोग दें",
    gift1000Covers: "सर्दियों के लिए दो जोड़ी जूते और गर्म मोज़े",
    gift2500Covers: "एक पूर्ण स्कूल किट: यूनिफॉर्म, जूते, बैग और पुस्तकें",
    gift5000Covers: "25 बच्चों के लिए नियमित स्वास्थ्य परीक्षण और उपचार",
    gift10000Covers: "30 बच्चों की कक्षा हेतु एक माह की शिक्षण सामग्री व शिक्षक मानदेय",
    transparencyEyebrow: "पूर्ण पारदर्शिता",
    transparencyTitle: "हर ₹100 कहाँ खर्च होते हैं।",
    transparencyLead: "2025–26 की ऑडिटेड रिपोर्ट के अनुसार। कुल वार्षिक व्यय: ₹3.42 करोड़।",
    transparencyProgramsLabel: "ज़मीनी कार्यक्रम",
    transparencyFundraisingLabel: "फंडरेज़िंग व संचार",
    transparencyAdminLabel: "प्रशासनिक व ऑडिट",
    transparencyReportsLink: "हमारी ऑडिट रिपोर्ट्स और पंजीकरण देखें →",
    transparencyFeature1Title: "पंजीकृत व स्वतंत्र ऑडिट",
    transparencyFeature1Desc: "पंजीकृत पब्लिक चैरिटेबल ट्रस्ट, जिसका हर वर्ष स्वतंत्र चार्टर्ड अकाउंटेंट द्वारा ऑडिट किया जाता है।",
    transparencyFeature2Title: "हर दान पर आधिकारिक रसीद",
    transparencyFeature2Desc: "प्रत्येक योगदान के 7 कार्यदिवसों के भीतर आधिकारिक 80G टैक्स छूट रसीद ईमेल पर भेजी जाती है।",
    transparencyFeature3Title: "सार्वजनिक वार्षिक रिपोर्ट",
    transparencyFeature3Desc: "2014 से अब तक के प्रत्येक वर्ष की वार्षिक रिपोर्ट और ऑडिटेड बैलेंस शीट जनता के लिए उपलब्ध।",
    transparencyFeature4Title: "दाताओं को त्रैमासिक अपडेट",
    transparencyFeature4Desc: "आपके द्वारा समर्थित कार्यक्रम से जुड़ी वास्तविक तस्वीरों और आंकड़ों के साथ हर तीन महीने में रिपोर्ट।",
    galleryEyebrow: "ज़मीनी प्रभाव",
    galleryTitle: "गाँवों से बदलाव की कहानियाँ",
    galleryLead: "हमारे शिक्षा, स्वास्थ्य, आजीविका व पर्यावरण कार्यक्रमों से जुड़ी वास्तविक तस्वीरें व ज़मीनी कहानियाँ।",
    galleryAll: "सभी",
    galleryEducation: "शिक्षा",
    galleryHealth: "स्वास्थ्य",
    galleryLivelihoods: "आजीविका",
    galleryEnvironment: "पर्यावरण",
    testimonialsEyebrow: "शुभचिंतकों के अनुभव",
    testimonialsTitle: "लोग हम पर",
    testimonialsTitleHighlight: "भरोसा क्यों करते हैं।",
    getInvolvedEyebrow: "हमसे जुड़ें",
    getInvolvedTitle: "केवल धन ही नहीं,",
    getInvolvedTitleHighlight: "सहयोग के अनेक मार्ग।",
    getInvolvedVolunteerTitle: "स्वयंसेवक बनें",
    getInvolvedVolunteerDesc: "सप्ताहांत में बच्चों को पढ़ाएं, स्वास्थ्य शिविरों में सहयोग करें, या डिज़ाइन, अकाउंट्स या फोटोग्राफी में मदद करें।",
    getInvolvedCsrTitle: "CSR साझेदारी",
    getInvolvedCsrDesc: "कंपनी CSR के तहत शिक्षा या स्वास्थ्य कार्यक्रम को प्रायोजित करें। आपको विस्तृत त्रैमासिक प्रगति रिपोर्ट मिलती है।",
    getInvolvedFundraiseTitle: "फंडरेज़िंग अभियान चलाएं",
    getInvolvedFundraiseDesc: "अपने जन्मदिन पर, मैराथन दौड़कर या अपने कार्यालय में सामूहिक संग्रह करें। हम आपको पूरी मदद करेंगे।",
    getInvolvedFindOutHow: "विस्तार से जानें",
    faqEyebrow: "प्रायः पूछे जाने वाले प्रश्न",
    faqTitle: "दान करने से पहले",
    faqTitleHighlight: "ज़रूरी बातें।",
    faqContactPrompt: "कुछ और पूछना चाहते हैं? कॉल करें",
    faqWriteToUs: "या हमें संदेश भेजें",
    ctaTitle: "आपका एक छोटा सा सहयोग किसी बच्चे को स्कूल में बनाए रखता है और परिवार को संबल देता है।",
    ctaText: "प्रत्येक योगदान के लिए 7 कार्यदिवसों के भीतर आधिकारिक दान रसीद (80G कर छूट) ईमेल द्वारा प्रेषित की जाती है।",
    ctaDonateBtn: "अभी दान करें",
    ctaVolunteerBtn: "स्वयंसेवक बनें",
    footerProgrammes: "हमारे कार्यक्रम",
    footerOrganisation: "संस्था परिचय",
    footerContact: "संपर्क सूत्र",
    footerAboutUs: "हमारे बारे में",
    footerTransparency: "पारदर्शिता व रिपोर्ट्स",
    footerGetInvolved: "सहयोग व सहभागिता",
    footerDonate: "दान करें",
    footerReceiptBadge: "प्रत्येक योगदान पर आधिकारिक 80G दान रसीद",
    footerRights: "सर्वाधिकार सुरक्षित।",
    footerDevelopedBy: "डेवलपर",
    footerHours: "सोमवार – शनिवार, सुबह 9:00 से शाम 6:00 बजे तक",
  },
};

interface LanguageContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: Translations;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "en",
  setLang: () => {},
  t: translations.en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("en");

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem("ngo_lang") as Language;
        if (saved === "en" || saved === "hi") {
          setLangState(saved);
        }
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  function setLang(newLang: Language) {
    setLangState(newLang);
    try {
      localStorage.setItem("ngo_lang", newLang);
    } catch {}
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translations[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
