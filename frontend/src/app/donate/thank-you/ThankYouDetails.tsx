"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { site } from "@/config/site";
import { formatINR } from "@/lib/donation";
import { printReceipt } from "@/lib/receipt";
import { useLanguage } from "@/context/LanguageContext";

interface StoredDonor {
  name?: string;
  email?: string;
  phone?: string;
  pan?: string;
  address?: string;
}

// Reads ?ref=&amount=&status= in the browser (static export).
export function ThankYouDetails() {
  const { lang } = useLanguage();
  const sp = useSearchParams();
  const ref = sp.get("ref") ?? undefined;
  const amount = Number(sp.get("amount") ?? 0);
  // "pledged" = recorded, but online payment is not live yet (Razorpay pending).
  const pledged = sp.get("status") !== "paid" && !ref;
  const bank = site.offlineGiving;

  const [donor, setDonor] = useState<StoredDonor | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("ngo_donor");
      if (raw) {
        setDonor(JSON.parse(raw));
      }
    } catch {}
  }, []);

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
      paymentId: ref,
    });
  }

  return (
    <>
      <h1 className="mt-3 text-[28px] leading-[36px] sm:text-[36px] sm:leading-[44px] lg:text-[44px] lg:leading-[52px] text-navy font-bold">
        {pledged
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
      {ref && (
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
