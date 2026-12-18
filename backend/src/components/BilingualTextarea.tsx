"use client";

import { useEffect, useRef } from "react";
import {
  translateEnglishToHindi,
  transliterateInstant,
  transliterateToHindi,
} from "@/lib/transliterate";

/**
 * Clean English + Hindi paired textarea:
 * - Typing in English and pressing Enter (or pausing / blurring) fetches natural Hindi translation cleanly.
 * - Manually editing Hindi keeps user's custom text until cleared.
 * - Typing Roman/Hinglish inside the Hindi box converts to Devanagari on Enter / blur.
 */
export default function BilingualTextarea({
  englishLabel,
  hindiLabel,
  englishValue,
  hindiValue,
  onEnglishChange,
  onHindiChange,
  englishPlaceholder,
  hindiPlaceholder,
  englishError,
  required = false,
  rows = 2,
}: {
  englishLabel: string;
  hindiLabel: string;
  englishValue: string;
  hindiValue: string;
  onEnglishChange: (value: string) => void;
  onHindiChange: (value: string) => void;
  englishPlaceholder?: string;
  hindiPlaceholder?: string;
  englishError?: string;
  required?: boolean;
  rows?: number;
}) {
  const autoFollowRef = useRef(!hindiValue.trim());
  const seqRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    autoFollowRef.current = !hindiValue.trim();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function translateFromEnglish(source: string) {
    if (timerRef.current) clearTimeout(timerRef.current);
    const trimmed = source.trim();
    if (!trimmed) {
      if (autoFollowRef.current) onHindiChange("");
      return;
    }

    const mine = ++seqRef.current;
    translateEnglishToHindi(trimmed)
      .then((translated) => {
        if (translated && seqRef.current === mine && autoFollowRef.current) {
          onHindiChange(translated);
        }
      })
      .catch(() => {});
  }

  function handleEnglishChange(nextEn: string) {
    onEnglishChange(nextEn);

    if (!hindiValue.trim()) {
      autoFollowRef.current = true;
    }
    if (!autoFollowRef.current) return;

    if (timerRef.current) clearTimeout(timerRef.current);
    seqRef.current++;

    const trimmed = nextEn.trim();
    if (!trimmed) {
      onHindiChange("");
      return;
    }

    timerRef.current = setTimeout(() => {
      translateFromEnglish(trimmed);
    }, 500);
  }

  function handleEnglishKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (englishValue.trim()) {
        autoFollowRef.current = true;
        translateFromEnglish(englishValue);
      }
    }
  }

  function handleEnglishBlur() {
    if (englishValue.trim() && (autoFollowRef.current || !hindiValue.trim())) {
      autoFollowRef.current = true;
      translateFromEnglish(englishValue);
    }
  }

  function handleHindiChange(nextHi: string) {
    autoFollowRef.current = !nextHi.trim();
    seqRef.current++;
    onHindiChange(nextHi);
  }

  function convertHindiTypedRoman() {
    const trimmed = hindiValue.trim();
    if (!trimmed || !/[a-zA-Z]/.test(trimmed)) return;

    const mine = ++seqRef.current;
    const instant = transliterateInstant(trimmed);
    if (instant) onHindiChange(instant);

    transliterateToHindi(trimmed)
      .then((refined) => {
        if (refined && seqRef.current === mine) {
          onHindiChange(refined);
        }
      })
      .catch(() => {});
  }

  function handleHindiKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      convertHindiTypedRoman();
    }
  }

  return (
    <div className="space-y-3.5">
      <div>
        <label className="block text-xs font-semibold text-navy mb-1">
          {englishLabel} {required && <span className="text-rose-500">*</span>}
        </label>
        <textarea
          rows={rows}
          value={englishValue}
          onChange={(e) => handleEnglishChange(e.target.value)}
          onKeyDown={handleEnglishKeyDown}
          onBlur={handleEnglishBlur}
          placeholder={englishPlaceholder}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-hidden focus:border-navy"
        />
        {englishError && (
          <p className="text-[11px] text-rose-600 mt-1">{englishError}</p>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold text-navy mb-1">
          {hindiLabel}
        </label>
        <textarea
          rows={rows}
          lang="hi"
          value={hindiValue}
          onChange={(e) => handleHindiChange(e.target.value)}
          onKeyDown={handleHindiKeyDown}
          onBlur={convertHindiTypedRoman}
          placeholder={hindiPlaceholder}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs sm:text-sm text-slate-800 focus:outline-hidden focus:border-navy"
        />
      </div>
    </div>
  );
}
