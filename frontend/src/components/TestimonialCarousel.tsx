"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowIcon, QuoteIcon } from "@/components/icons";

type Testimonial = { quote: string; name: string; role: string };

export function TestimonialCarousel({ items }: { items: Testimonial[] }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const isHorizontalSwipe = useRef<boolean | null>(null);

  const total = items.length;
  const safeActive = total > 0 && active >= total ? 0 : active;

  const step = useCallback(
    (dir: 1 | -1) => {
      if (total <= 0) return;
      setActive((prev) => ((prev >= total ? 0 : prev) + dir + total) % total);
    },
    [total],
  );

  // Auto-play interval (pauses on hover, touch, or reduced motion)
  useEffect(() => {
    if (total <= 1 || paused || isDragging || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => step(1), 6000);
    return () => clearInterval(timer);
  }, [paused, isDragging, step, total]);

  // Touch swipe handling
  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
    isHorizontalSwipe.current = null;
    setIsDragging(true);
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const diffX = e.touches[0].clientX - touchStartX.current;
    const diffY = e.touches[0].clientY - touchStartY.current;

    // Detect gesture direction on first significant movement
    if (isHorizontalSwipe.current === null) {
      if (Math.abs(diffX) > 8 || Math.abs(diffY) > 8) {
        isHorizontalSwipe.current = Math.abs(diffX) > Math.abs(diffY);
      }
    }

    if (isHorizontalSwipe.current) {
      // Prevent page vertical bounce during horizontal swipe
      e.stopPropagation();
      setDragOffset(diffX);
    }
  }

  function handleTouchEnd() {
    if (isHorizontalSwipe.current && Math.abs(dragOffset) > 45) {
      if (dragOffset < 0) {
        step(1);
      } else {
        step(-1);
      }
    }
    setDragOffset(0);
    setIsDragging(false);
    touchStartX.current = null;
    touchStartY.current = null;
    isHorizontalSwipe.current = null;
  }

  return (
    <div
      className="mt-8 sm:mt-14 select-none"
      role="region"
      aria-roledescription="carousel"
      aria-label="Testimonials"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
    >
      {/* 3D Perspective Stage */}
      <div className="relative w-full h-[430px] xs:h-[390px] sm:h-[360px] md:h-[340px] lg:h-[350px] [perspective:1400px] overflow-hidden py-2">
        {items.map((t, i) => {
          // Circular modular diff between item index and active index
          let diff = i - safeActive;
          if (diff > total / 2) diff -= total;
          if (diff < -total / 2) diff += total;

          const isCenter = diff === 0;
          const isLeft = diff === -1;
          const isRight = diff === 1;
          const isVisible = isCenter || isLeft || isRight;

          // More pronounced dynamic tilt when dragging or at sides
          const currentDrag = isCenter ? dragOffset : 0;
          const dragTilt = isCenter ? dragOffset / 10 : 0;

          return (
            <div
              key={`${t.name}-${i}`}
              aria-hidden={!isCenter}
              onClick={() => {
                if (isLeft) step(-1);
                if (isRight) step(1);
              }}
              className={`absolute top-0 inset-x-0 mx-auto w-[88%] xs:w-[84%] sm:w-[75%] md:w-[62%] lg:w-[32%] xl:w-[31%] h-full transition-all duration-500 ease-out will-change-transform ${
                isVisible ? "block" : "hidden"
              } ${isLeft || isRight ? "cursor-pointer" : ""}`}
              style={{
                zIndex: isCenter ? 30 : 10,
                transform: `
                  translateX(calc(${diff * 110}% + ${currentDrag}px))
                  scale(${isCenter ? 1 : 0.88})
                  rotateY(${diff * -28 + dragTilt * 2.2}deg)
                  rotateZ(${diff * 4.5 + dragTilt * 1.2}deg)
                `,
              }}
            >
              {/* White Testimonial Card with Black Text */}
              <figure
                className={`group flex h-full flex-col rounded-3xl border p-6 sm:p-8 transition-all duration-500 ${
                  isCenter
                    ? "bg-white border-gold/50 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.6)] opacity-100 filter-none"
                    : "hidden lg:flex bg-white/70 border-white/30 opacity-35 blur-[2px] hover:opacity-75 hover:blur-none"
                }`}
              >
                <QuoteIcon className="h-7 w-7 text-gold-dark transition-transform duration-300 group-hover:scale-110 shrink-0" />
                <blockquote className="mt-5 flex-1 text-base sm:text-lg leading-7 sm:leading-8 text-black font-sans font-medium">
                  {t.quote}
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-gray-200 pt-5 text-sm">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cream text-gold-dark font-bold border border-gold/30">
                    {t.name
                      .replace(/^(Dr|Mr|Mrs|Ms)\.?\s+/i, "")
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)}
                  </span>
                  <div>
                    <strong className="block font-bold text-black">{t.name}</strong>
                    <span className="text-gray-600 text-xs sm:text-sm font-medium">{t.role}</span>
                  </div>
                </figcaption>
              </figure>
            </div>
          );
        })}
      </div>

      {/* Controls & Pagination */}
      <div className="mt-6 sm:mt-8 flex items-center justify-between gap-4 px-2 sm:px-4">
        {/* Dot indicators */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {items.map((t, i) => (
            <button
              key={`${t.name}-${i}`}
              type="button"
              aria-label={`Go to testimonial ${i + 1}`}
              aria-current={safeActive === i}
              onClick={() => setActive(i)}
              className="flex h-10 items-center py-2 cursor-pointer transition-all"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ${
                  safeActive === i
                    ? "w-7 sm:w-8 bg-gold shadow-sm"
                    : "w-2 sm:w-2.5 bg-white/25 hover:bg-white/50"
                }`}
              />
            </button>
          ))}
        </div>

        {/* Previous / Next buttons */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Previous testimonial"
            onClick={() => step(-1)}
            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-white/20 text-white bg-white/5 hover:border-gold hover:bg-gold hover:text-navy transition-all duration-200 active:scale-95 cursor-pointer shadow-sm"
          >
            <ArrowIcon className="h-4 w-4 rotate-180" />
          </button>
          <button
            type="button"
            aria-label="Next testimonial"
            onClick={() => step(1)}
            className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-white/20 text-white bg-white/5 hover:border-gold hover:bg-gold hover:text-navy transition-all duration-200 active:scale-95 cursor-pointer shadow-sm"
          >
            <ArrowIcon className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
