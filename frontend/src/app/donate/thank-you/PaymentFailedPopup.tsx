"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { formatINR } from "@/lib/donation";
import { useLanguage } from "@/context/LanguageContext";

interface Props {
  reason: string;
  amount: number;
  reference?: string;
  retryHref: string;
  onRetry?: () => void;
  onClose: () => void;
}

export function PaymentFailedPopup({ reason, amount, reference, retryHref, onRetry, onClose }: Props) {
  const { lang } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="payment-failed-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl backdrop:bg-navy/60 backdrop:backdrop-blur-sm"
    >
      <span aria-hidden="true" className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
        <svg className="h-7 w-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </span>
      <h2 id="payment-failed-title" className="mt-4 text-xl font-bold text-navy">
        {lang === "hi" ? "भुगतान असफल रहा" : "Payment failed"}
      </h2>
      {reason && <p className="mt-2 text-[15px] leading-relaxed text-rose-800">{reason}</p>}
      <p className="mt-3 text-sm text-body">
        {amount > 0 && <strong className="text-navy">{formatINR(amount)}</strong>}
        {amount > 0 && reference && " · "}
        {reference && <span className="font-mono">{reference}</span>}
      </p>
      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="min-h-12 flex-1 cursor-pointer rounded-xl border border-rule text-[15px] font-semibold text-navy transition-colors hover:bg-cream"
        >
          {lang === "hi" ? "बंद करें" : "Close"}
        </button>
        <Link
          href={retryHref}
          onClick={() => onRetry?.()}
          className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-gold text-[15px] font-semibold text-navy transition-colors hover:bg-gold-light"
        >
          {lang === "hi" ? "दोबारा कोशिश करें" : "Try again"}
        </Link>
      </div>
    </dialog>
  );
}
