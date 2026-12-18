"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { CaptchaField, type CaptchaHandle } from "@/components/CaptchaField";
import { EmailField, MobileField, NameField } from "@/components/PersonFields";
import { ngoApi } from "@/lib/api-sdk";
import { emailError, mobileError, nameError } from "@/lib/validation";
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
  const captcha = useRef<CaptchaHandle>(null);

  const typeLabels = lang === "hi" ? TYPE_LABELS_HI : TYPE_LABELS_EN;

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: "" }));
  }

  // Same rules as the API's EnquiryController, checked here first for instant feedback.
  function validate() {
    const e: Record<string, string> = {};
    const name = nameError(form.name, lang);
    const email = emailError(form.email, lang);
    const phone = mobileError(form.phone, lang, false);
    if (name) e.name = name;
    if (email) e.email = email;
    if (phone) e.phone = phone;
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

    const solved = captcha.current?.read();
    if (!solved) return;

    setState("sending");
    const res = await ngoApi.enquiries.handle({
      action: "submit",
      payload: { ...form, ...solved },
    });
    if (res.success) {
      setState("sent");
      return;
    }
    captcha.current?.settle(res);
    setErrors((res.errors ?? {}) as Record<string, string>);
    setState(res.errors ? "idle" : "failed");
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

  const compactLabel = "mb-1 block text-xs sm:text-sm font-medium text-ink truncate";
  const compactInput =
    "block min-h-10 sm:min-h-11 w-full rounded-xl border border-rule bg-white px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-sm sm:text-base text-navy transition-colors placeholder:text-body/50 focus:border-navy focus:outline-none aria-[invalid=true]:border-error";

  return (
    <form onSubmit={onSubmit} noValidate className="grid grid-cols-2 gap-3 sm:gap-4">
      <div className="hidden" aria-hidden="true">
        <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => update("website", e.target.value)} />
      </div>

      <div className="min-w-0">
        <label htmlFor="enq-type" className={compactLabel}>
          {lang === "hi" ? "विषय" : "Topic"}
        </label>
        <select {...fieldProps("type")} className={compactInput} value={form.type} onChange={(e) => update("type", e.target.value as EnquiryType)}>
          {Object.entries(typeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <NameField
        id="enq-name"
        className="min-w-0"
        labelClassName={compactLabel}
        inputClassName={compactInput}
        label={lang === "hi" ? "पूरा नाम" : "Name"}
        value={form.name}
        onValueChange={(v) => update("name", v)}
        error={errors.name}
      />
      <EmailField
        id="enq-email"
        className="min-w-0"
        labelClassName={compactLabel}
        inputClassName={compactInput}
        label={lang === "hi" ? "ईमेल पता" : "Email"}
        value={form.email}
        onValueChange={(v) => update("email", v)}
        error={errors.email}
      />
      <MobileField
        id="enq-phone"
        className="min-w-0"
        labelClassName={compactLabel}
        inputClassName={compactInput}
        label={lang === "hi" ? "मोबाइल (वैकल्पिक)" : "Phone (optional)"}
        required={false}
        value={form.phone}
        onValueChange={(v) => update("phone", v)}
        error={errors.phone}
      />
      <div className="col-span-2">
        <label htmlFor="enq-message" className={compactLabel}>
          {lang === "hi" ? "संदेश / अपनी बात लिखें" : "Message"}
        </label>
        <textarea {...fieldProps("message")} rows={3} className={`${compactInput} min-h-[84px]`} value={form.message} onChange={(e) => update("message", e.target.value)} />
        {err("message")}
      </div>
      <div className="col-span-2">
        <label htmlFor="enq-consent" className="flex items-start gap-2.5 text-xs sm:text-sm leading-5 cursor-pointer">
          <input
            {...fieldProps("consent")}
            type="checkbox"
            className="mt-0.5 h-4 w-4 shrink-0 accent-navy"
            checked={form.consent}
            onChange={(e) => update("consent", e.target.checked)}
          />
          <span className="text-body text-xs sm:text-sm">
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
      <div className="col-span-2">
        {state === "failed" && (
          <p className="field-error mb-3" role="alert">
            {lang === "hi" ? "कुछ गलत हुआ। आपका संदेश सुरक्षित है — कृपया पुनः प्रयास करें।" : "Something went wrong. Your message is still here — please try again."}
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <CaptchaField ref={captcha} className="w-full sm:w-[21rem]" />
          <button type="submit" className="btn-primary min-h-11 w-full sm:w-auto" disabled={state === "sending"}>
            {state === "sending"
              ? (lang === "hi" ? "भेज रहे हैं…" : "Sending…")
              : (lang === "hi" ? "संदेश भेजें" : "Send message")}
          </button>
        </div>
      </div>
    </form>
  );
}
