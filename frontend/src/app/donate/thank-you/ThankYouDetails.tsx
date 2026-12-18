"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { site } from "@/config/site";
import { formatINR } from "@/lib/donation";
import { printReceipt } from "@/lib/receipt";
import { fetchSiteSettings } from "@/lib/site-settings";
import { ngoApi } from "@/lib/api-sdk";
import {
  broadcastNewDonation,
  saveDonorSession,
  stashDonationPreset,
  takePendingDonation,
} from "@/lib/completed-donation";
import { tracker } from "@/lib/tracker";
import { useLanguage } from "@/context/LanguageContext";
import { PaymentFailedPopup } from "./PaymentFailedPopup";

interface StoredDonor {
  name?: string;
  email?: string;
  phone?: string;
  pan?: string;
  address?: string;
}

type PaymentState = "checking" | "verified" | "failed" | "pending";

const CHECK_ATTEMPTS = 4;
const CHECK_INTERVAL_MS = 3000;

// Reads ?ref=&order_id= in the browser (amount is retrieved from API / sessionStorage, never URL).
export function ThankYouDetails() {
  const { lang } = useLanguage();
  useEffect(() => {
    fetchSiteSettings();
  }, []);
  const sp = useSearchParams();
  const ref = sp.get("ref") ?? undefined;
  const orderId = sp.get("order_id") ?? undefined;
  const [amount, setAmount] = useState(0);
  const [verifiedPaymentId, setVerifiedPaymentId] = useState<string | undefined>(undefined);
  // Only meaningful with an order_id, i.e. when the donor returns from Cashfree's full-page checkout.
  const [payment, setPayment] = useState<PaymentState>("checking");
  const [failReason, setFailReason] = useState("");
  const [showFailed, setShowFailed] = useState(false);
  const returned = Boolean(orderId);
  const received = !returned || payment === "verified";
  // "pledged" = recorded, but online payment is not live yet.
  const pledged = sp.get("status") !== "paid" && !ref && !orderId;
  const bank = site.offlineGiving;
  const retryHref = "/donate";

  const [donor, setDonor] = useState<StoredDonor | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem("ngo_donor");
      return raw ? (JSON.parse(raw) as StoredDonor) : null;
    } catch {
      return null;
    }
  });

  // Back from Cashfree (?order_id=...): being here does not mean the donor paid, so ask our API.
  // UPI can take a few seconds to settle, so check a few times before calling it pending.
  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    async function check(attempt: number) {
      const res = await ngoApi.donations.handle({
        action: "cashfree_verify",
        cashfreeData: { reference: ref, order_id: orderId! },
      });
      if (cancelled) return;
      const data = (res.data ?? res) as { status?: string; payment_id?: string; amount?: number | string };
      const apiAmount = Number(data.amount ?? 0);
      if (apiAmount > 0) setAmount(apiAmount);

      if (res.success && data.status === "verified") {
        setVerifiedPaymentId(data.payment_id);
        setPayment("verified");
        const details = await takePendingDonation(ref);
        if (details) {
          if (apiAmount <= 0 && details.amount > 0) setAmount(details.amount);
          tracker.funnelStep("payment_success", `Cashfree payment verified successfully: ₹${details.amount}`, 5, {
            amount: details.amount,
            designation: details.designation,
            reference: ref,
            payment_id: data.payment_id,
          }, "success");
          saveDonorSession(details);
          setDonor(details);
          broadcastNewDonation(details);
        }
      } else if (data.status === "failed") {
        const reason = res.message ?? "";
        setPayment("failed");
        setFailReason(reason);
        setShowFailed(true);
        tracker.funnelStep("payment_failed", `Payment failed: ${reason}`, 4, {
          error_description: reason,
          amount: apiAmount,
          reference: ref,
          order_id: orderId,
        }, "failed", reason);
      } else if (attempt < CHECK_ATTEMPTS) {
        timer = setTimeout(() => check(attempt + 1), CHECK_INTERVAL_MS);
      } else {
        setPayment("pending");
        tracker.dropOff("payment_dismissed", "Returned from Cashfree without a confirmed payment", "Checkout left before payment (Drop-off)", {
          amount: apiAmount,
          reference: ref,
          order_id: orderId,
        });
      }
    }
    check(1);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [orderId, ref]);

  function handleDownloadReceipt() {
    if (!ref) return;
    printReceipt({
      reference: ref,
      amount: amount || 1000,
      donorName: donor?.name,
      donorEmail: donor?.email,
      donorPhone: donor?.phone,
      pan: donor?.pan,
      address: donor?.address,
      paymentId: verifiedPaymentId || orderId || ref,
    });
  }

  return (
    <>
      {showFailed && (
        <PaymentFailedPopup
          reason={failReason}
          amount={amount}
          reference={ref}
          retryHref={retryHref}
          onRetry={() => amount > 0 && stashDonationPreset(amount)}
          onClose={() => setShowFailed(false)}
        />
      )}
      <p className="eyebrow">
        {received
          ? (lang === "hi" ? "हार्दिक धन्यवाद" : "Thank you")
          : (lang === "hi" ? "भुगतान की स्थिति" : "Payment status")}
      </p>
      <h1 className="mt-3 text-[28px] leading-[36px] sm:text-[36px] sm:leading-[44px] lg:text-[44px] lg:leading-[52px] text-navy font-bold">
        {returned && payment === "checking"
          ? (lang === "hi" ? "आपके भुगतान की पुष्टि की जा रही है…" : "Confirming your payment…")
          : returned && payment === "failed"
          ? (lang === "hi" ? "भुगतान पूरा नहीं हो सका।" : "Payment could not be completed.")
          : returned && payment === "pending"
          ? (lang === "hi" ? "हमें अभी आपका भुगतान नहीं मिला है।" : "We have not received your payment yet.")
          : pledged
          ? (lang === "hi" ? "हमने आपका सहयोग संकल्प दर्ज कर लिया है।" : "We have recorded your pledge.")
          : (lang === "hi" ? "आपका दान सफलतापूर्वक प्राप्त हो गया है।" : "Your donation has been received.")}
      </h1>

      {ref && (
        <p className="mt-6 text-base sm:text-lg text-body">
          {amount > 0 && (
            <>
              {lang === "hi" ? "राशि: " : "Amount: "}
              <strong className="text-navy">{formatINR(amount)}</strong> ·{" "}
            </>
          )}
          {lang === "hi" ? "संदर्भ संख्या (Reference): " : "Reference: "}
          <strong className="font-mono text-navy font-bold">{ref}</strong>
        </p>
      )}

      {/* Modern Download Receipt Button */}
      {ref && received && (
        <div className="mt-6">
          <button
            type="button"
            onClick={handleDownloadReceipt}
            className="inline-flex items-center gap-2.5 rounded-2xl bg-gold hover:bg-gold-light text-navy px-6 py-3.5 text-sm font-bold shadow-md shadow-gold/20 transition-all cursor-pointer hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.3} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            <span>{lang === "hi" ? "आधिकारिक दान रसीद डाउनलोड करें" : "Download Receipt"}</span>
          </button>
        </div>
      )}

      {pledged ? (
        <>
          <p className="mt-6 max-w-[60ch] text-body leading-relaxed">
            {lang === "hi"
              ? "ऑनलाइन भुगतान सुविधा सक्रिय की जा रही है। अभी अपना दान पूरा करने हेतु कृपया यूपीआई (UPI) या बैंक ट्रांसफर द्वारा राशि भेजें और अपनी संदर्भ संख्या अवश्य लिखें ताकि हम आपकी 80G रसीद भेज सकें।"
              : "Online payment is being set up and will be available shortly. To complete your gift now, please transfer the amount by UPI or bank transfer, and quote your reference so we can match it and send your receipt."}
          </p>
          <dl className="mt-6 grid gap-x-8 gap-y-4 border-y border-rule py-6 text-[15px] sm:mt-8 sm:grid-cols-[max-content_1fr]">
            <dt className="font-medium text-navy">{lang === "hi" ? "यूपीआई आईडी (UPI ID)" : "UPI ID"}</dt><dd>{bank.upiId}</dd>
            <dt className="font-medium text-navy">{lang === "hi" ? "खाता धारक" : "Account name"}</dt><dd>{bank.accountName}</dd>
            <dt className="font-medium text-navy">{lang === "hi" ? "बैंक एवं शाखा" : "Bank"}</dt><dd>{bank.bankName}, {bank.branch}</dd>
            <dt className="font-medium text-navy">{lang === "hi" ? "खाता संख्या" : "Account number"}</dt><dd>{bank.accountNumber}</dd>
            <dt className="font-medium text-navy">{lang === "hi" ? "आईएफएससी कोड" : "IFSC"}</dt><dd>{bank.ifsc}</dd>
          </dl>
          <p className="mt-6 text-[15px] text-body">
            {lang === "hi" ? (
              <>
                भुगतान के बाद ट्रांजैक्शन आईडी और संदर्भ संख्या{" "}
                <a href={`mailto:${site.contact.email}?subject=Donation ${ref ?? ""}`} className="link font-semibold">
                  {site.contact.email}
                </a>{" "}
                पर ईमेल करें।
              </>
            ) : (
              <>
                After transferring, email the transaction ID and your reference to{" "}
                <a href={`mailto:${site.contact.email}?subject=Donation ${ref ?? ""}`} className="link">
                  {site.contact.email}
                </a>.
              </>
            )}
          </p>
        </>
      ) : !received ? (
        <div className="mt-6 max-w-[60ch] text-body leading-relaxed" role="status">
          {payment === "checking" ? (
            <p className="flex items-center gap-3">
              <span aria-hidden="true" className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-gold border-t-transparent" />
              {lang === "hi" ? "कृपया यह पेज बंद न करें। इसमें कुछ सेकंड लग सकते हैं।" : "Please keep this page open. This can take a few seconds."}
            </p>
          ) : (
            <>
              {payment === "failed" && failReason && (
                <p className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-rose-900">
                  <strong className="block text-sm">{lang === "hi" ? "भुगतान असफल होने का कारण" : "Why the payment failed"}</strong>
                  {failReason}
                </p>
              )}
              <p>
                {lang === "hi"
                  ? "अगर आपने भुगतान बीच में रोक दिया था, तो दोबारा कोशिश कर सकते हैं। अगर आपके खाते से राशि कट गई है, तो दोबारा भुगतान न करें। ऊपर दी गई संदर्भ संख्या हमें ईमेल करें: "
                  : "If you stopped before paying, you can try again. If money has left your account, please do not pay twice. Email us the reference above at "}
                <a href={`mailto:${site.contact.email}?subject=Donation ${ref ?? ""}`} className="link">{site.contact.email}</a>
                {lang === "hi" ? "" : "."}
              </p>
              <Link
                href={retryHref}
                onClick={() => amount > 0 && stashDonationPreset(amount)}
                className="btn-primary mt-6"
              >
                {lang === "hi" ? "दोबारा कोशिश करें" : "Try again"}
              </Link>
            </>
          )}
        </div>
      ) : (
        <p className="mt-6 max-w-[60ch] text-body leading-relaxed">
          {lang === "hi"
            ? "पुष्टिकरण आपके ईमेल पर भेजा जा रहा है। आपकी आधिकारिक धारा 80G दान रसीद ऊपर डाउनलोड के लिए तैयार है।"
            : "A confirmation is on its way to your email. Your official donation receipt is ready for download above."}
        </p>
      )}
    </>
  );
}
