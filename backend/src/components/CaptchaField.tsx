"use client";

import { useCallback, useEffect, useId, useImperativeHandle, useRef, useState, type Ref } from "react";
import { ngoApi, type ApiResponse, type CaptchaAnswer } from "@/lib/api-sdk";

const LENGTH = 6;

export interface CaptchaHandle {
  /** The typed answer to send with the form, or null (and a message) when it is not filled in. */
  read: () => CaptchaAnswer | null;
  /** Call with the API's reply. A picture works once, so this always loads the next one. */
  settle: (res: ApiResponse) => void;
}

/** Picture captcha, checked by the API. The website has its own copy in frontend/src/components. */
export function CaptchaField({ ref }: { ref: Ref<CaptchaHandle> }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [picture, setPicture] = useState<{ token: string; image: string } | null>(null);
  const [answer, setAnswer] = useState("");
  const [problem, setProblem] = useState("");

  const load = useCallback(async () => {
    const res = await ngoApi.captcha();
    setPicture(res.success && res.data ? res.data : null);
    if (!res.success) setProblem("The code did not load. Press the refresh button.");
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
      setProblem("Type the 6 characters in the picture.");
      input.current?.focus();
      return null;
    },
    settle(res) {
      const wrong = Boolean(res.errors?.captcha);
      setProblem(wrong ? "That code was wrong or has expired. Type the new one." : "");
      if (wrong) input.current?.focus();
      load();
    },
  }));

  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="flex h-12 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-[#FBF7EE]">
          {picture && (
            // eslint-disable-next-line @next/next/no-img-element -- a data: URL, nothing to optimise
            <img src={picture.image} alt="Captcha code" width={144} height={48} draggable={false} className="h-full w-full select-none" />
          )}
        </span>
        <button
          type="button"
          onClick={() => {
            setProblem("");
            load();
          }}
          aria-label="Show a new code"
          title="New code"
          className="flex h-12 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100"
        >
          <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 11a8 8 0 1 0-2.3 6.3M20 4v7h-7" />
          </svg>
        </button>
        <input
          ref={input}
          aria-label="Type the code shown in the picture"
          aria-invalid={Boolean(problem)}
          aria-describedby={problem ? `${id}-note` : undefined}
          placeholder="Enter code"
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
          className={`h-12 min-w-0 flex-1 rounded-xl border bg-slate-50 px-3 text-sm font-medium tracking-widest text-slate-900 transition-all placeholder:text-xs placeholder:tracking-normal focus:border-[#B98A2E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B98A2E]/40 ${problem ? "border-rose-400" : "border-slate-200"}`}
        />
      </div>
      {problem && (
        <p id={`${id}-note`} role="alert" className="mt-1.5 text-xs text-rose-700">
          {problem}
        </p>
      )}
    </div>
  );
}
