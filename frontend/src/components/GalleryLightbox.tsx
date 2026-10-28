"use client";

import { useState, useEffect } from "react";
import Image, { StaticImageData } from "next/image";
import { images } from "@/content/images";
import { useLanguage } from "@/context/LanguageContext";

interface GalleryItem {
  id: number;
  src: StaticImageData;
  category: "education" | "health" | "livelihoods" | "environment";
  titleEn: string;
  titleHi: string;
  locationEn: string;
  locationHi: string;
  descEn: string;
  descHi: string;
  date: string;
}

const galleryItems: GalleryItem[] = [
  {
    id: 1,
    src: images.kidsWaving,
    category: "education",
    titleEn: "Joyful Learners at Morning Assembly",
    titleHi: "प्रातःकालीन प्रार्थना में उत्साहित बच्चे",
    locationEn: "Benipur Village, Darbhanga",
    locationHi: "बेनीपुर गाँव, दरभंगा",
    descEn: "Over 80 children attending our remedial evening learning centre equipped with books, bags, and stationery.",
    descHi: "80 से अधिक बच्चे हमारे सायंकालीन शिक्षण केंद्र में स्कूल किट और किताबों के साथ अध्ययनरत हैं।",
    date: "Aug 2024",
  },
  {
    id: 2,
    src: images.health2,
    category: "health",
    titleEn: "Free Mobile Medical Camp",
    titleHi: "निःशुल्क सचल स्वास्थ्य जाँच शिविर",
    locationEn: "Baheri Block, Darbhanga",
    locationHi: "बहेड़ी प्रखंड, दरभंगा",
    descEn: "Routine check-ups, anaemia screenings and essential medicines distributed to mothers and young children.",
    descHi: "माताओं और नन्हे बच्चों के लिए नियमित स्वास्थ्य परीक्षण, एनीमिया जाँच एवं जरूरी दवाओं का वितरण।",
    date: "Sep 2024",
  },
  {
    id: 3,
    src: images.livelihoods2,
    category: "livelihoods",
    titleEn: "Women's Tailoring & Skill Collective",
    titleHi: "महिला सिलाई एवं स्वावलंबन केंद्र",
    locationEn: "Keoti Village, Darbhanga",
    locationHi: "केवटी गाँव, दरभंगा",
    descEn: "Providing sewing machines, fabrics, and micro-business mentoring to help rural women gain financial freedom.",
    descHi: "सिलाई मशीनें एवं व्यापार प्रशिक्षण प्रदान कर ग्रामीण महिलाओं को आर्थिक रूप से आत्मनिर्भर बनाना।",
    date: "Jul 2024",
  },
  {
    id: 4,
    src: images.environment2,
    category: "environment",
    titleEn: "Community Tree Plantation Drive",
    titleHi: "सामुदायिक वृक्षारोपण अभियान",
    locationEn: "Kusheshwar Asthan, Darbhanga",
    locationHi: "कुशेश्वरस्थान, दरभंगा",
    descEn: "Local youth planting native shade and fruit trees around village school courtyards and pond banks.",
    descHi: "गाँव के स्कूलों और तालाबों के किनारों पर स्थानीय युवाओं द्वारा फलदार व छायादार पौधों का रोपण।",
    date: "Jul 2024",
  },
  {
    id: 5,
    src: images.girlSmiling,
    category: "education",
    titleEn: "Every Girl Deserves to Dream",
    titleHi: "हर बेटी को मिले आगे बढ़ने का हौसला",
    locationEn: "Alinagar Village, Darbhanga",
    locationHi: "अलीनगर गाँव, दरभंगा",
    descEn: "Pooja received her secondary school admission and annual learning fees through our community donor pool.",
    descHi: "सामुदायिक सहयोग से पूजा को उच्च विद्यालय में प्रवेश व वार्षिक शिक्षण सामग्री प्राप्त हुई।",
    date: "Oct 2024",
  },
  {
    id: 6,
    src: images.communityMeeting,
    category: "health",
    titleEn: "Gram Panchayat Health & Water Dialogue",
    titleHi: "ग्राम पंचायत स्वास्थ्य एवं जल संवाद",
    locationEn: "Hayaghat, Darbhanga",
    locationHi: "हायाघाट, दरभंगा",
    descEn: "Working in transparent partnership with elected village representatives to identify high-priority health needs.",
    descHi: "गाँव के चुने हुए प्रतिनिधियों के साथ मिलकर प्राथमिक स्वास्थ्य एवं स्वच्छ जल आवश्यकताओं पर पारदर्शी चर्चा।",
    date: "Jun 2024",
  },
];

export function GalleryLightbox() {
  const { lang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<string>("all");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const filteredItems =
    activeTab === "all"
      ? galleryItems
      : galleryItems.filter((item) => item.category === activeTab);

  // Keyboard navigation for lightbox
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (selectedIndex === null) return;
      if (e.key === "Escape") setSelectedIndex(null);
      if (e.key === "ArrowRight") {
        setSelectedIndex((prev) =>
          prev !== null ? (prev + 1) % filteredItems.length : 0
        );
      }
      if (e.key === "ArrowLeft") {
        setSelectedIndex((prev) =>
          prev !== null
            ? (prev - 1 + filteredItems.length) % filteredItems.length
            : 0
        );
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIndex, filteredItems.length]);

  const activePhoto = selectedIndex !== null ? filteredItems[selectedIndex] : null;

  return (
    <div>
      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-8 sm:mb-10">
        {[
          { key: "all", label: t.galleryAll },
          { key: "education", label: t.galleryEducation },
          { key: "health", label: t.galleryHealth },
          { key: "livelihoods", label: t.galleryLivelihoods },
          { key: "environment", label: t.galleryEnvironment },
        ].map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setSelectedIndex(null);
              }}
              className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-full transition-all duration-200 cursor-pointer ${
                isActive
                  ? "bg-navy text-gold-light shadow-md"
                  : "bg-cream text-body hover:bg-gold-light/20 hover:text-navy border border-rule/60"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Grid of Photo Cards with Click to Zoom */}
      <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {filteredItems.map((item, idx) => (
          <div
            key={item.id}
            onClick={() => setSelectedIndex(idx)}
            className="group relative cursor-pointer overflow-hidden rounded-2xl sm:rounded-3xl border border-rule bg-navy shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
            role="button"
            tabIndex={0}
            aria-label={`View photo: ${item.titleEn}`}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedIndex(idx);
              }
            }}
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden">
              <Image
                src={item.src}
                alt={item.titleEn}
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                placeholder="blur"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/30 to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

              {/* Tag & Zoom Icon */}
              <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between">
                <span className="rounded-full bg-white/20 backdrop-blur-md px-2.5 py-1 text-[11px] font-semibold text-white uppercase tracking-wider">
                  {item.category}
                </span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold text-navy shadow-sm transition-transform group-hover:scale-110">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
                  </svg>
                </span>
              </div>

              {/* Caption Preview */}
              <div className="absolute bottom-3.5 inset-x-3.5">
                <p className="text-[11px] font-semibold text-gold-light">
                  {lang === "hi" ? item.locationHi : item.locationEn} · {item.date}
                </p>
                <h4 className="mt-0.5 text-base font-bold text-white leading-snug">
                  {lang === "hi" ? item.titleHi : item.titleEn}
                </h4>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Fullscreen Lightbox Modal */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy/90 p-3 sm:p-6 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          {/* Backdrop Click */}
          <div
            className="absolute inset-0"
            onClick={() => setSelectedIndex(null)}
          />

          <div className="relative z-10 flex flex-col max-w-4xl w-full max-h-[92vh] overflow-hidden rounded-3xl bg-navy border border-white/20 shadow-2xl">
            {/* Header / Controls */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-gold-light">
                  {activePhoto.category}
                </span>
                <span className="text-white/40">·</span>
                <span className="text-xs text-white/70">
                  {selectedIndex !== null ? selectedIndex + 1 : 1} / {filteredItems.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIndex((prev) =>
                      prev !== null
                        ? (prev - 1 + filteredItems.length) % filteredItems.length
                        : 0
                    )
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-gold hover:text-navy transition cursor-pointer"
                  aria-label="Previous image"
                >
                  ←
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIndex((prev) =>
                      prev !== null ? (prev + 1) % filteredItems.length : 0
                    )
                  }
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-gold hover:text-navy transition cursor-pointer"
                  aria-label="Next image"
                >
                  →
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-rose-500 hover:text-white transition cursor-pointer ml-1"
                  aria-label="Close lightbox"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Main Image */}
            <div className="relative aspect-[16/10] sm:aspect-[16/9] w-full max-h-[58vh] bg-black">
              <Image
                src={activePhoto.src}
                alt={activePhoto.titleEn}
                fill
                priority
                sizes="(min-width: 1280px) 900px, 95vw"
                className="object-contain"
              />
            </div>

            {/* Footer Story & Location */}
            <div className="bg-navy-2 px-5 py-4 border-t border-white/10 text-white">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                <h3 className="text-lg sm:text-xl font-bold text-white">
                  {lang === "hi" ? activePhoto.titleHi : activePhoto.titleEn}
                </h3>
                <span className="text-xs font-medium text-gold-light shrink-0">
                  📍 {lang === "hi" ? activePhoto.locationHi : activePhoto.locationEn} ({activePhoto.date})
                </span>
              </div>
              <p className="mt-1.5 text-xs sm:text-sm text-white/80 leading-relaxed">
                {lang === "hi" ? activePhoto.descHi : activePhoto.descEn}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
