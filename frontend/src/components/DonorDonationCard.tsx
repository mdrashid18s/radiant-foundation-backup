"use client";

import type { DonationItem, DonorItem } from "@/lib/api-sdk";
import { programmes } from "@/content/programmes";
import { formatINR } from "@/lib/donation";
import { printReceipt } from "@/lib/receipt";
import { tracker } from "@/lib/tracker";
import { ReceiptIcon } from "@/components/icons";

export function isDonationPaid(item: DonationItem): boolean {
  const st = (item.status || item.payment_status || "verified").toLowerCase();
  return st === "paid" || st === "verified" || st === "success";
}

export function isDonationCancelled(item: DonationItem): boolean {
  const st = (item.status || item.payment_status || "").toLowerCase();
  return st === "failed" || st === "cancelled" || st === "canceled" || st === "refunded";
}

export function isDonationValidHistory(item: DonationItem): boolean {
  const st = (item.status || item.payment_status || "").toLowerCase();
  return st !== "pending" && st !== "created" && st !== "initiated" && st !== "pledged";
}

export function DonorDonationCard({
  item,
  donor,
  lang,
}: {
  item: DonationItem;
  donor: DonorItem | null;
  lang: string;
}) {
  const prog = programmes.find((p) => p.slug === item.designation);
  const isPaid = isDonationPaid(item);
  const isCancelled = isDonationCancelled(item);

  return (
    <div
      className={`rounded-2xl border p-3.5 sm:p-4.5 transition-all bg-white hover:shadow-md ${
        isCancelled ? "border-rose-200/80 bg-rose-50/15" : "border-rule/80 hover:border-gold/50"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-navy bg-pearl px-2.5 py-1 rounded-lg">
            {item.reference}
          </span>
          <span
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
              isPaid
                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                : "bg-rose-100 text-rose-800 border border-rose-300"
            }`}
          >
            {isPaid
              ? lang === "hi"
                ? "सत्यापित"
                : "VERIFIED"
              : lang === "hi"
                ? "रद्द"
                : "CANCELLED"}
          </span>
        </div>
        <span className="text-xs text-body/60">
          {new Date(item.created_at).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-navy">
            {prog
              ? lang === "hi" && (prog as { title_hi?: string }).title_hi
                ? (prog as { title_hi?: string }).title_hi
                : prog.title
              : lang === "hi"
                ? "शिक्षा कार्यक्रम (Study)"
                : "Education (Study)"}
          </p>
          <p className="text-xs text-body/70 mt-0.5 truncate">
            {lang === "hi" ? "भुगतान माध्यम: " : "Payment: "}
            {item.payment_mode ||
              (item.payment_method === "cashfree"
                ? lang === "hi"
                  ? "कैशफ्री ऑनलाइन"
                  : "Cashfree Online"
                : item.payment_method === "razorpay"
                  ? lang === "hi"
                    ? "रेज़रपे ऑनलाइन"
                    : "Razorpay Online"
                  : item.payment_method || (lang === "hi" ? "कैशफ्री ऑनलाइन" : "Cashfree Online"))}
            {(item.razorpay_payment_id || item.transaction_id) &&
              ` (${item.razorpay_payment_id || item.transaction_id})`}
          </p>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-rule/50">
          <span className={`text-base sm:text-lg font-bold ${isCancelled ? "text-body/60 line-through" : "text-navy"}`}>
            {formatINR(Number(item.amount))}
          </span>

          {isPaid ? (
            <button
              type="button"
              onClick={() => {
                tracker.funnelStep("receipt_viewed", `Downloaded donation receipt: ${item.reference}`, 3, {
                  reference: item.reference,
                  amount: item.amount,
                });
                printReceipt({
                  reference: item.reference,
                  amount: Number(item.amount),
                  donorName: donor?.name || item.name,
                  donorEmail: donor?.email || item.email,
                  donorPhone: donor?.phone || item.phone,
                  pan: donor?.pan || item.pan_masked,
                  address: donor?.address || item.donor_address,
                  date: new Date(item.created_at).toLocaleDateString("en-IN"),
                  paymentId: item.razorpay_payment_id || item.transaction_id || item.reference,
                });
              }}
              className="py-2 px-3 sm:px-3.5 rounded-xl bg-gold hover:bg-gold-light text-navy font-bold text-xs shadow-sm transition flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ReceiptIcon className="h-3.5 w-3.5" />
              <span>{lang === "hi" ? "रसीद डाउनलोड" : "Download Receipt"}</span>
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1 rounded-xl">
              {lang === "hi" ? "भुगतान रद्द" : "Cancelled"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
