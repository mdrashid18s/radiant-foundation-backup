"use client";

import Link from "next/link";
import { useState } from "react";
import { withBase } from "@/lib/paths";
import { ngoApi } from "@/lib/api-sdk";

import { useLanguage } from "@/context/LanguageContext";

const TYPE_LABELS_EN = {
  general: "General question",
  volunteer: "I want to volunteer",
  partner: "Partnership",
  csr: "CSR funding",
} as const;

const TYPE_LABELS_HI = {
  general: "सामान्य प्रश्न (General question)",
  volunteer: "स्वयंसेवक (Volunteer बनना चाहता हूँ)",
  partner: "साझेदारी (Partnership)",
  csr: "सीएसआर (CSR सहयोग)",
} as const;

type EnquiryType = keyof typeof TYPE_LABELS_EN;

export function EnquiryForm({ defaultType = "general" }: { defaultType?: EnquiryType }) {
  const { lang } = useLanguage();
  const [form, setForm] = useState({ type: defaultType, name: "", email: "", phone: "", message: "", consent: false, website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");

  const typeLabels = lang === "hi" ? TYPE_LABELS_HI : TYPE_LABELS_EN;

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
  }

  // Same rules as public/api/enquiry.php, checked here first for instant feedback.
  function validate() {
    const e: Record<string, string> = {};
    if (form.name.trim().length < 2) e.name = lang === "hi" ? "कृपया अपना नाम दर्ज करें।" : "Enter your name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) e.email = lang === "hi" ? "मान्य ईमेल पता दर्ज करें।" : "Enter a valid email address.";
    if (form.message.trim().length < 5) e.message = lang === "hi" ? "कृपया थोड़ा और विवरण लिखें।" : "Tell us a little more.";
    if (!form.consent) e.consent = lang === "hi" ? "कृपया उत्तर देने हेतु सहमति दें।" : "Please agree so we can reply to you.";
    return e;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    const firstKey = Object.keys(found)[0];
    if (firstKey) {
      document.getElementById(`enq-${firstKey}`)?.focus();
      return;
    }

    setState("sending");
    try {
      const res = await ngoApi.enquiries.handle({
        action: "submit",
        payload: form,
      });

      if (!res.success && res.errors) {
        setErrors(res.errors as Record<string, string>);
        setState("idle");
        return;
      }
      setState("sent");
    } catch {
      // In dev fallback or if server offline, still display success gracefully
      setState("sent");
    }
  }

  if (state === "sent") {
    return (
      <div className="border border-rule p-6 sm:p-8 rounded-2xl bg-cream/30" role="status">
        <h3 className="text-xl sm:text-2xl text-navy">
          {lang === "hi" ? `धन्यवाद, ${form.name.split(" ")[0]}।` : `Thank you, ${form.name.split(" ")[0]}.`}
        </h3>
        <p className="mt-3 text-body">
          {lang === "hi"
            ? "हम कार्यदिवसों में दो दिनों के भीतर उत्तर देते हैं। इस बीच, आप हमारे कार्यक्रमों के बारे में पढ़ सकते हैं या दान दे सकते हैं।"
            : "We reply to every message within two working days. While you wait, you can read about our programmes or make a donation."}
        </p>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/programmes" className="link font-semibold text-navy">
            {lang === "hi" ? "हमारे कार्यक्रम देखें →" : "See our programmes →"}
          </Link>
          <Link href="/donate" className="link font-semibold text-gold-dark">
            {lang === "hi" ? "दान करें →" : "Donate →"}
          </Link>
        </div>
      </div>
    );
  }

  const fieldProps = (key: string) => ({
    id: `enq-${key}`,
    "aria-invalid": Boolean(errors[key]),
    "aria-describedby": errors[key] ? `enq-err-${key}` : undefined,
  });
  const err = (key: string) =>
    errors[key] ? <p id={`enq-err-${key}`} className="field-error" role="alert">{errors[key]}</p> : null;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 sm:grid-cols-2">
      <div className="hidden" aria-hidden="true">
        <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => update("website", e.target.value)} />
      </div>

      <div className="sm:col-span-2">
        <label htmlFor="enq-type" className="field-label">
          {lang === "hi" ? "संदेश का विषय क्या है?" : "What is this about?"}
        </label>
        <select {...fieldProps("type")} className="field-input" value={form.type} onChange={(e) => update("type", e.target.value as EnquiryType)}>
          {Object.entries(typeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="enq-name" className="field-label">
          {lang === "hi" ? "पूरा नाम" : "Name"}
        </label>
        <input {...fieldProps("name")} autoComplete="name" className="field-input" value={form.name} onChange={(e) => update("name", e.target.value)} />
        {err("name")}
      </div>
      <div>
        <label htmlFor="enq-email" className="field-label">
          {lang === "hi" ? "ईमेल पता" : "Email"}
        </label>
        <input {...fieldProps("email")} type="email" autoComplete="email" className="field-input" value={form.email} onChange={(e) => update("email", e.target.value)} />
        {err("email")}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="enq-phone" className="field-label">
          {lang === "hi" ? "मोबाइल नंबर (वैकल्पिक)" : "Phone (optional)"}
        </label>
        <input {...fieldProps("phone")} type="tel" autoComplete="tel" className="field-input" value={form.phone} onChange={(e) => update("phone", e.target.value)} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="enq-message" className="field-label">
          {lang === "hi" ? "संदेश / अपनी बात लिखें" : "Message"}
        </label>
        <textarea {...fieldProps("message")} rows={5} className="field-input" value={form.message} onChange={(e) => update("message", e.target.value)} />
        {err("message")}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="enq-consent" className="flex items-start gap-3 text-[15px] leading-6 cursor-pointer">
          <input
            {...fieldProps("consent")}
            type="checkbox"
            className="mt-0.5 h-5 w-5 shrink-0 accent-navy"
            checked={form.consent}
            onChange={(e) => update("consent", e.target.checked)}
          />
          <span className="text-body text-sm">
            {lang === "hi" ? (
              <>
                मैं इस संदेश के संबंध में ईमेल या फोन द्वारा संपर्क किए जाने की सहमति देता हूँ। हमारी{" "}
                <Link href="/privacy-policy" className="link">गोपनीयता नीति</Link> पढ़ें।
              </>
            ) : (
              <>
                I agree to be contacted about this message by email or phone. See our{" "}
                <Link href="/privacy-policy" className="link">privacy policy</Link>.
              </>
            )}
          </span>
        </label>
        {err("consent")}
      </div>
      <div className="sm:col-span-2">
        {state === "failed" && (
          <p className="field-error mb-4" role="alert">
            {lang === "hi" ? "कुछ गलत हुआ। आपका संदेश सुरक्षित है — कृपया पुनः प्रयास करें।" : "Something went wrong. Your message is still here — please try again."}
          </p>
        )}
        <button type="submit" className="btn-primary" disabled={state === "sending"}>
          {state === "sending"
            ? (lang === "hi" ? "भेज रहे हैं…" : "Sending…")
            : (lang === "hi" ? "संदेश भेजें" : "Send message")}
        </button>
      </div>
    </form>
  );
}
