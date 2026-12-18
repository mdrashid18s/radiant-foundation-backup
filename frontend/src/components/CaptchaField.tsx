"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { ngoApi, type ApiResponse, type CaptchaAnswer } from "@/lib/api-sdk";

const LENGTH = 6;

export interface CaptchaHandle {
  /** The typed answer to send with the form, or null (and a message) when it is not filled in. */
  read: () => CaptchaAnswer | null;
  /** Call with the API's reply. A picture works once, so this always loads the next one. */
  settle: (res: ApiResponse) => void;
}

/** Picture captcha. The API checks the answer, so a bot that skips this page is refused as well. */
export function CaptchaField({ ref, className = "" }: { ref: Ref<CaptchaHandle>; className?: string }) {
  const { lang } = useLanguage();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [picture, setPicture] = useState<{ token: string; image: string } | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [answer, setAnswer] = useState("");
  const [problem, setProblem] = useState<"" | "empty" | "wrong">("");

  const load = useCallback(async () => {
    const res = await ngoApi.captcha();
    setPicture(res.success && res.data ? res.data : null);
    setLoadFailed(!res.success);
    setAnswer("");
  }, []);

  useEffect(() => {
    // State is only set after the picture arrives.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  useImperativeHandle(ref, () => ({
    read() {
      if (picture && answer.length === LENGTH) return { captcha_token: picture.token, captcha_answer: answer };
      setProblem("empty");
      input.current?.focus();
      return null;
    },
    settle(res) {
      const wrong = Boolean(res.errors?.captcha);
      setProblem(wrong ? "wrong" : "");
      if (wrong) input.current?.focus();
      load();
    },
  }));

  const message = loadFailed
    ? (lang === "hi" ? "कोड लोड नहीं हुआ। नया कोड बटन दबाएँ।" : "The code did not load. Press the refresh button.")
    : problem === "wrong"
    ? (lang === "hi" ? "कोड गलत था या पुराना हो गया। नया कोड लिखें।" : "That code was wrong or has expired. Type the new one.")
    : problem === "empty"
    ? (lang === "hi" ? "चित्र में दिखे 6 अक्षर लिखें।" : "Type the 6 characters in the picture.")
    : "";

  return (
    <div className={className}>
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <span className="flex h-11 sm:h-12 w-32 sm:w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-rule bg-cream">
          {picture && (
            // eslint-disable-next-line @next/next/no-img-element -- a data: URL, nothing to optimise
            <img
              src={picture.image}
              alt={lang === "hi" ? "कैप्चा कोड" : "Captcha code"}
              width={144}
              height={48}
              draggable={false}
              className="h-full w-full select-none"
            />
          )}
        </span>
        <button
          type="button"
          onClick={() => {
            setProblem("");
            load();
          }}
          aria-label={lang === "hi" ? "नया कोड दिखाएँ" : "Show a new code"}
          title={lang === "hi" ? "नया कोड" : "New code"}
          className="flex h-12 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-navy transition-colors hover:bg-cream"
        >
          <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7" />
          </svg>
        </button>
        <input
          ref={input}
          aria-label={lang === "hi" ? "चित्र में दिखा कोड लिखें" : "Type the code shown in the picture"}
          aria-invalid={Boolean(message)}
          aria-describedby={message ? `${id}-note` : undefined}
          className="field-input min-w-[130px] flex-1 tracking-widest placeholder:tracking-normal"
          placeholder={lang === "hi" ? "कोड लिखें" : "Enter code"}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={LENGTH}
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value.replace(/[^A-Za-z0-9]/g, ""));
            setProblem("");
          }}
        />
      </div>
      {message && (
        <p id={`${id}-note`} role="alert" className="field-error">
          {message}
        </p>
      )}
    </div>
  );
}
