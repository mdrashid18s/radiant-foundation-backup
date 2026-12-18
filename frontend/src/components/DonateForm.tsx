"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { CaptchaField, type CaptchaHandle } from "@/components/CaptchaField";
import { EmailField, MobileField, NameField } from "@/components/PersonFields";
import {
  DESIGNATIONS,
  MIN_AMOUNT,
  PRESET_AMOUNTS,
  formatINR,
  newReference,
  validateDonation,
  type DonationErrors,
  type DonationInput,
} from "@/lib/donation";
import { programmes } from "@/content/programmes";
import { clearDonationPreset, peekDonationPreset, stashPendingDonation } from "@/lib/completed-donation";
import { ngoApi, type CaptchaAnswer, type DonorItem } from "@/lib/api-sdk";
import { tracker } from "@/lib/tracker";
import { EMAIL_RE, MOBILE_RE, NAME_RE, cleanMobile, cleanName } from "@/lib/validation";
import { useLanguage } from "@/context/LanguageContext";

// Pre-selects programme from links like /donate?programme=health (chosen amount travels via sessionStorage).
// Reads the URL in the browser, since the site is exported as static files.
export function DonateForm() {
  const params = useSearchParams();
  const { lang } = useLanguage();
  const initialDesignation = params.get("programme") ?? "education";
  const [designationOptions, setDesignationOptions] = useState<{ value: string; label: string; labelHi?: string }[]>([
    { value: "education", label: "Education (Study)", labelHi: "शिक्षा कार्यक्रम (Education / Study)" },
    { value: "health", label: "Health", labelHi: "स्वास्थ्य शिविर (Health)" },
    { value: "livelihoods", label: "Women's Livelihoods", labelHi: "महिला आजीविका (Women's Livelihoods)" },
    { value: "environment", label: "Environment", labelHi: "पर्यावरण व वृक्षारोपण (Environment)" },
  ]);
  const initialAmount = 2500;
  const isPreset = true;

  const [form, setForm] = useState<DonationInput>({
    amount: initialAmount,
    designation: DESIGNATIONS.some((d) => d.value === initialDesignation) ? initialDesignation : "education",
    name: "",
    email: "",
    phone: "",
    wants80G: true,
    pan: "",
    address: "",
    isIndianCitizen: false,
    consentUpdates: false,
    website: "",
  });
  const [customAmount, setCustomAmount] = useState(isPreset ? "" : String(initialAmount));

  useEffect(() => {
    tracker.funnelStep("donate_view", "Opened donation page", 1, {
      amount: initialAmount,
      designation: initialDesignation,
    });
    let mounted = true;
    ngoApi.programs
      .handle({ action: "list", filters: { status: "active" } })
      .then((res) => {
        if (!mounted || !res.success || !Array.isArray(res.data) || res.data.length === 0) return;
        const hiLabels: Record<string, string> = {
          education: "शिक्षा कार्यक्रम (Education / Study)",
          health: "स्वास्थ्य शिविर (Health)",
          livelihoods: "महिला आजीविका (Women's Livelihoods)",
          environment: "पर्यावरण व वृक्षारोपण (Environment)",
        };
        const liveOpts = res.data.map((p) => ({
          value: p.slug,
          label: p.title,
          labelHi: hiLabels[p.slug] || p.title,
        }));
        setDesignationOptions(liveOpts);
        const wanted = params.get("programme");
        if (wanted && liveOpts.some((o) => o.value === wanted)) {
          setForm((prev) => ({ ...prev, designation: wanted }));
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply pre-selected amount passed via sessionStorage (keeps amount out of the URL).
  useEffect(() => {
    const applyTimer = setTimeout(() => {
      const preset = peekDonationPreset();
      if (preset) {
        const presetMatch = (PRESET_AMOUNTS as readonly number[]).includes(preset);
        setForm((prev) => ({ ...prev, amount: preset }));
        setCustomAmount(presetMatch ? "" : String(preset));
      }
    }, 0);
    const clearTimer = setTimeout(() => clearDonationPreset(), 1000);
    return () => {
      clearTimeout(applyTimer);
      clearTimeout(clearTimer);
    };
  }, []);
  const [errors, setErrors] = useState<DonationErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");
  const captcha = useRef<CaptchaHandle>(null);

  // Donor Account & Registration / Verification State
  const [loggedInDonor, setLoggedInDonor] = useState<DonorItem | null>(null);
  const [checkedEmail, setCheckedEmail] = useState("");
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [welcomeMessageSent, setWelcomeMessageSent] = useState(false);
  const inFlightEmailCheckRef = useRef<{ email: string; promise: Promise<{ exists: boolean; donor?: DonorItem }> } | null>(null);
  const [existingDonorModal, setExistingDonorModal] = useState<{
    show: boolean;
    donor?: DonorItem;
    step: "ask" | "otp";
    otp: string;
    sendingOtp: boolean;
    verifyingOtp: boolean;
    error: string;
    successMsg: string;
  }>({
    show: false,
    step: "ask",
    otp: "",
    sendingOtp: false,
    verifyingOtp: false,
    error: "",
    successMsg: "",
  });

  // Coming back from the full-page checkout with the browser's Back button restores this page
  // exactly as it was left, so make the button usable again.
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => e.persisted && setSubmitting(false);
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  // Pre-fill existing donor details if previously logged in with verified token
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const token = localStorage.getItem("ngo_donor_token");
        const raw = localStorage.getItem("ngo_donor");
        if (raw && token) {
          const donor = JSON.parse(raw) as DonorItem;
          if (donor && donor.email) {
            setLoggedInDonor(donor);
            setCheckedEmail(donor.email);
            setForm((prev) => ({
              ...prev,
              email: prev.email || donor.email,
              name: prev.name || cleanName(donor.name ?? ""),
              phone: prev.phone || cleanMobile(donor.phone ?? ""),
              pan: prev.pan || donor.pan || "",
              address: prev.address || donor.address || "",
              wants80G: donor.pan ? true : prev.wants80G,
            }));
          }
        }
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  function update<K extends keyof DonationInput>(key: K, value: DonationInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    // Clear a field's error as soon as it is corrected.
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  // Validate a single field when the user leaves it, never on every keystroke.
  function validateField(key: keyof DonationInput) {
    const validSlugs = designationOptions.map((o) => o.value);
    const msg = validateDonation(form, lang, validSlugs)[key];
    setErrors((e) => ({ ...e, [key]: msg }));
  }

  // Core Email Verification & Welcome Dispatcher
  async function checkEmailStatus(emailToTest: string, autoPrompt = true): Promise<{ exists: boolean; donor?: DonorItem }> {
    const email = emailToTest.trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return { exists: false };
    if (loggedInDonor?.email && email === loggedInDonor.email.toLowerCase()) {
      return { exists: true, donor: loggedInDonor };
    }
    if (inFlightEmailCheckRef.current?.email === email) {
      return inFlightEmailCheckRef.current.promise;
    }

    const run = async (): Promise<{ exists: boolean; donor?: DonorItem }> => {
      setCheckingEmail(true);
      try {
        tracker.identify({ email, name: form.name, phone: form.phone });
        tracker.funnelStep("donate_email_entered", `Entered email: ${email}`, 2, { email, amount: form.amount });

        const res = await ngoApi.donors.checkEmail(email);
        setCheckedEmail(email);

        const extra = res as unknown as { exists?: boolean; donor?: DonorItem };
        const nested = res.data as { exists?: boolean; donor?: DonorItem } | undefined;
        const exists = Boolean(nested?.exists ?? extra.exists);
        const donorData = nested?.donor ?? extra.donor;

        if (res.success && exists) {
          tracker.funnelStep("existing_donor_detected", "Existing registered account found", 2, {
            email,
            donor_name: donorData?.name,
          });

          if (autoPrompt) {
            setExistingDonorModal({
              show: true,
              donor: donorData,
              step: "ask",
              otp: "",
              sendingOtp: false,
              verifyingOtp: false,
              error: "",
              successMsg: "",
            });
          }
          return { exists: true, donor: donorData };
        } else if (res.success && !exists) {
          tracker.funnelStep("welcome_email_sent", "First-time visitor welcome email dispatched", 2, { email });

          // First-time donor! Dispatch welcome email once per session/email
          if (!welcomeMessageSent && !loggedInDonor) {
            try {
              const welcomeRes = await ngoApi.donors.sendWelcome({
                email: email,
                name: NAME_RE.test(form.name.trim()) ? form.name.trim() : undefined,
                phone: MOBILE_RE.test(form.phone) ? form.phone : undefined,
              });
              if (welcomeRes.success) {
                setWelcomeMessageSent(true);
              }
            } catch (mErr) {
              console.error("Welcome email delivery failed", mErr);
            }
          }
          return { exists: false };
        }
        return { exists: false };
      } catch (err) {
        console.error("Donor email verification check error", err);
        return { exists: false };
      } finally {
        setCheckingEmail(false);
        if (inFlightEmailCheckRef.current?.email === email) {
          inFlightEmailCheckRef.current = null;
        }
      }
    };

    const promise = run();
    inFlightEmailCheckRef.current = { email, promise };
    return promise;
  }

  // Auto-check with 700ms debounce when user types valid email
  useEffect(() => {
    const email = form.email.trim();
    if (!EMAIL_RE.test(email)) return;
    if (email.toLowerCase() === checkedEmail.toLowerCase()) return;
    if (loggedInDonor?.email && email.toLowerCase() === loggedInDonor.email.toLowerCase()) return;

    const timer = setTimeout(() => {
      checkEmailStatus(email, true);
    }, 700);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.email, checkedEmail, loggedInDonor]);

  // Check email on blur
  async function handleEmailBlur() {
    const email = form.email.trim();
    if (!EMAIL_RE.test(email)) return;
    if (email.toLowerCase() === checkedEmail.toLowerCase() && existingDonorModal.show) return;
    if (loggedInDonor?.email && email.toLowerCase() === loggedInDonor.email.toLowerCase()) return;

    await checkEmailStatus(email, true);
  }

  async function handleContinueExistingDonor() {
    tracker.funnelStep("otp_requested", "Requested OTP code to verify existing account", 3, { email: form.email });
    setExistingDonorModal((prev) => ({ ...prev, sendingOtp: true, error: "" }));
    try {
      const res = await ngoApi.donors.sendOtp({
        email: form.email,
      });
      if (res.success) {
        setExistingDonorModal((prev) => ({
          ...prev,
          sendingOtp: false,
          step: "otp",
        }));
      } else {
        setExistingDonorModal((prev) => ({
          ...prev,
          sendingOtp: false,
          error: res.message || "Failed to send verification code. Please try again.",
        }));
      }
    } catch {
      setExistingDonorModal((prev) => ({
        ...prev,
        sendingOtp: false,
        error: "Server connection failed. Please check your internet connection.",
      }));
    }
  }

  async function handleVerifyDonorOtp() {
    if (!existingDonorModal.otp || existingDonorModal.otp.length < 6) {
      setExistingDonorModal((prev) => ({ ...prev, error: "Please enter the complete 6-digit code." }));
      return;
    }
    setExistingDonorModal((prev) => ({ ...prev, verifyingOtp: true, error: "" }));
    try {
      const res = await ngoApi.donors.verifyOtp({
        email: form.email,
        otp: existingDonorModal.otp,
      });
      const resData = res.data as { donor?: DonorItem; token?: string } | undefined;
      const resExtra = res as unknown as { donor?: DonorItem; token?: string };
      const donor = resData?.donor ?? resExtra.donor;
      if (res.success && donor) {
        tracker.identify({ email: donor.email, name: donor.name || undefined, phone: donor.phone || undefined });
        tracker.funnelStep("otp_verified_success", "Identity verified via OTP; profile loaded", 3, {
          email: donor.email,
          donor_id: donor.id,
        }, "success");

        try {
          const token = resData?.token ?? resExtra.token;
          if (token) {
            localStorage.setItem("ngo_donor_token", token);
          }
          localStorage.setItem("ngo_donor", JSON.stringify(donor));
          window.dispatchEvent(new Event("ngo_donor_updated"));
        } catch {}

        setLoggedInDonor(donor);
        const updatedForm = {
          ...form,
          name: cleanName(donor.name ?? "") || form.name,
          phone: cleanMobile(donor.phone ?? "") || form.phone,
          pan: donor.pan || form.pan,
          address: donor.address || form.address,
          wants80G: donor.pan ? true : form.wants80G,
        };
        setForm(updatedForm);

        setExistingDonorModal((prev) => ({
          ...prev,
          verifyingOtp: false,
          successMsg: "Identity verified successfully! Your details have been auto-filled.",
        }));

        setTimeout(() => {
          setExistingDonorModal((prev) => ({ ...prev, show: false }));
        }, 700);
      } else {
        tracker.funnelStep("otp_verification_failed", "Failed OTP verification attempt", 3, {
          email: form.email,
          error: res.message,
        }, "failed", res.message);

        setExistingDonorModal((prev) => ({
          ...prev,
          verifyingOtp: false,
          error: res.message || "Invalid or expired verification code.",
        }));
      }
    } catch {
      tracker.funnelStep("otp_verification_failed", "OTP verification server error", 3, { email: form.email }, "failed");
      setExistingDonorModal((prev) => ({
        ...prev,
        verifyingOtp: false,
        error: "Verification failed. Please retry.",
      }));
    }
  }

  function handleCancelExistingDonor() {
    tracker.dropOff("existing_donor_dismissed", "Cancelled existing donor verification", "User dismissed identity verification modal", {
      email: form.email,
    });
    setExistingDonorModal({
      show: false,
      step: "ask",
      otp: "",
      sendingOtp: false,
      verifyingOtp: false,
      error: "",
      successMsg: "",
    });
  }

  // Dynamically load Cashfree JS SDK v3
  function loadCashfreeScript(): Promise<boolean> {
    return new Promise((resolve) => {
      if (typeof window === "undefined") return resolve(false);
      const win = window as unknown as { Cashfree?: unknown };
      if (win.Cashfree) return resolve(true);
      const script = document.createElement("script");
      script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  }

  // Unified Cashfree Checkout Execution (Sandbox / Production via backend config)
  async function executeCashfreePayment(solved: CaptchaAnswer) {
    const currentForm = form;
    setSubmitting(true);
    setServerError("");
    const reference = newReference();

    try {
      // 1. Create Cashfree order & payment_session_id on Laravel API backend
      const orderRes = await ngoApi.donations.handle({
        action: "cashfree_order",
        payload: { ...currentForm, reference, ...solved },
      });
      captcha.current?.settle(orderRes);

      type CashfreeOrderPayload = {
        payment_session_id?: string;
        order_id?: string;
        env?: string;
        return_url?: string;
      };
      const orderData = (orderRes.data ?? orderRes) as CashfreeOrderPayload;
      const paymentSessionId: string = orderData?.payment_session_id || "";
      const orderId: string = orderData?.order_id || "";
      const cashfreeEnv: "sandbox" | "production" =
        orderData?.env === "production" || process.env.NEXT_PUBLIC_CASHFREE_ENV === "production"
          ? "production"
          : "sandbox";

      if (!orderRes.success || !paymentSessionId) {
        if (!orderRes.errors?.captcha) {
          setServerError(orderRes.message || "Unable to initialize Cashfree payment session. Please try again.");
        }
        setSubmitting(false);
        return;
      }

      // 2. Load Cashfree JS SDK v3
      const scriptLoaded = await loadCashfreeScript();
      type CashfreeSdkFactory = (opts: { mode: string }) => {
        checkout: (opts: { paymentSessionId: string; redirectTarget: string; returnUrl: string }) => Promise<{ redirect?: boolean } | undefined>;
      };
      const cashfreeFactory = (window as unknown as { Cashfree?: CashfreeSdkFactory }).Cashfree;
      if (!scriptLoaded || typeof window === "undefined" || !cashfreeFactory) {
        setServerError("Unable to load Cashfree Checkout SDK. Please check your internet connection and retry.");
        setSubmitting(false);
        return;
      }

      // 3. Track & launch Cashfree checkout
      tracker.funnelStep("payment_initiated", `Cashfree checkout window launched for ₹${currentForm.amount}`, 4, {
        amount: currentForm.amount,
        designation: currentForm.designation,
        reference,
        order_id: orderId,
        name: currentForm.name,
        email: currentForm.email,
      });

      const cashfree = cashfreeFactory({ mode: cashfreeEnv });
      // Full page on every screen: Cashfree's modal opens the bank/OTP page in a separate browser window,
      // and its iframe can render at the wrong size on phones. The donor returns to the thank-you page
      // (CASHFREE_RETURN_URL in the API's .env), which checks the payment with our backend.
      await stashPendingDonation(reference, currentForm);
      const returnUrl: string = orderData.return_url || "";
      const result = await cashfree.checkout({
        paymentSessionId,
        redirectTarget: "_self",
        returnUrl,
      });

      // Some in-app browsers get an iframe instead of a redirect, and it closes back onto this page.
      if (!result?.redirect && returnUrl) window.location.assign(returnUrl);
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : "Unable to initiate payment gateway.");
      setSubmitting(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError("");
    const found = validateDonation(form, lang, designationOptions.map((o) => o.value));
    setErrors(found);
    const firstKey = Object.keys(found)[0];
    if (firstKey) {
      document.getElementById(`donate-${firstKey}`)?.focus();
      return;
    }

    const solved = captcha.current?.read();
    if (!solved) return;

    // Safety Check: If email is an established registered donor and NOT logged in yet, prompt OTP modal first!
    if (
      form.email &&
      !welcomeMessageSent &&
      (!loggedInDonor || loggedInDonor.email.toLowerCase() !== form.email.toLowerCase())
    ) {
      setCheckingEmail(true);
      try {
        const check = await checkEmailStatus(form.email, false);
        if (check.exists) {
          setCheckingEmail(false);
          setExistingDonorModal({
            show: true,
            donor: check.donor,
            step: "ask",
            otp: "",
            sendingOtp: false,
            verifyingOtp: false,
            error: "",
            successMsg: "",
          });
          return;
        }
      } catch (err) {
        console.error("Submit email verification error", err);
      } finally {
        setCheckingEmail(false);
      }
    }

    // New donor or already verified donor: Proceed to Payment!
    await executeCashfreePayment(solved);
  }

  const amountLabel = form.amount >= MIN_AMOUNT ? formatINR(form.amount) : "";
  const impact = impactFor(form.designation, form.amount);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-10">
      {/* Honeypot, hidden from people and assistive tech */}
      <div className="hidden" aria-hidden="true">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => update("website", e.target.value)} />
        </label>
      </div>

      <fieldset>
        <legend className="text-xl sm:text-2xl text-navy">
          {lang === "hi" ? "1. आपका दान" : "1. Your gift"}
        </legend>

        <p className="field-label mt-5" id="amount-label">
          {lang === "hi" ? "दान राशि चुनें" : "Amount"}
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-labelledby="amount-label">
          {PRESET_AMOUNTS.map((a) => {
            const selected = form.amount === a && customAmount === "";
            return (
              <button
                key={a}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setCustomAmount("");
                  update("amount", a);
                }}
                className={`min-h-12 rounded-3xl border text-base font-semibold transition-colors ${selected ? "border-navy bg-navy text-white" : "border-rule text-navy hover:border-navy"}`}
              >
                {formatINR(a)}
              </button>
            );
          })}
        </div>

        <div className="mt-3">
          <label htmlFor="donate-amount" className="sr-only">Other amount in rupees</label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-navy">₹</span>
            <input
              id="donate-amount"
              inputMode="numeric"
              placeholder={lang === "hi" ? "अन्य राशि लिखें" : "Other amount"}
              className="field-input pl-7"
              value={customAmount}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? "err-amount" : undefined}
              onChange={(e) => {
                const digits = e.target.value.replace(/[^0-9]/g, "");
                setCustomAmount(digits);
                update("amount", digits ? Number(digits) : 0);
              }}
              onBlur={() => validateField("amount")}
            />
          </div>
          {errors.amount && <p id="err-amount" className="field-error" role="alert">{errors.amount}</p>}
        </div>

        {impact && (
          <p className="mt-4 flex gap-3 rounded-3xl bg-cream px-4 py-3 text-[15px] leading-6" aria-live="polite">
            <span aria-hidden="true" className="text-gold-dark">♥</span>
            <span>
              <strong className="text-navy">{formatINR(impact.amount)}</strong>{" "}
              {lang === "hi" ? "से पूरा होगा:" : "can pay for:"}{" "}
              {impact.covers.charAt(0).toLowerCase() + impact.covers.slice(1)}.
            </span>
          </p>
        )}

        {/* Live 80G Tax Benefit Savings Calculator */}
        {form.amount >= 500 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-leaf/30 bg-leaf/10 px-3.5 py-2 text-xs text-leaf">
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-leaf text-white text-[10px]">✓</span>
              {lang === "hi" ? "धारा 80G कर छूट (50% कटौती)" : "80G Tax Benefit (50% Deduction)"}
            </span>
            <span className="font-bold text-navy">
              {lang === "hi"
                ? `आयकर में ₹${Math.round(form.amount * 0.5).toLocaleString("en-IN")} तक की बचत`
                : `Save up to ₹${Math.round(form.amount * 0.5).toLocaleString("en-IN")} on income tax`}
            </span>
          </div>
        )}

        {/* Supported Instant Payment Options */}
        <div className="mt-3.5 rounded-2xl bg-pearl/80 border border-rule/70 p-3">
          <p className="text-[11px] font-semibold text-body/80 uppercase tracking-wider mb-1.5">
            {lang === "hi" ? "यूपीआई, क्यूआर कोड, कार्ड व नेटबैंकिंग द्वारा त्वरित भुगतान:" : "Instant 1-Click Checkout via UPI, QR & Cards:"}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {["Google Pay", "PhonePe", "Paytm", "BHIM UPI", "Scan QR", "Visa / Master", "NetBanking"].map((m) => (
              <span
                key={m}
                className="inline-flex items-center rounded-lg bg-white border border-rule px-2 py-0.5 text-[11px] font-bold text-navy shadow-2xs"
              >
                {m}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <label htmlFor="donate-designation" className="field-label">
            {lang === "hi" ? "किस कार्य हेतु दान देना चाहते हैं" : "Direct my gift to"}
          </label>
          <select
            id="donate-designation"
            className="field-input"
            value={form.designation}
            onChange={(e) => update("designation", e.target.value)}
          >
            {designationOptions.map((d) => (
              <option key={d.value} value={d.value}>
                {lang === "hi" ? (d.labelHi || d.label) : d.label}
              </option>
            ))}
          </select>
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-xl sm:text-2xl text-navy">
          {lang === "hi" ? "2. आपका विवरण" : "2. Your details"}
        </legend>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <NameField
            id="donate-name"
            className="sm:col-span-2"
            label={lang === "hi" ? "पूरा नाम" : "Full name"}
            value={form.name}
            onValueChange={(v) => update("name", v)}
            error={errors.name}
          />
          <div>
            <EmailField
              id="donate-email"
              label={lang === "hi" ? "ईमेल पता (रसीद प्राप्त करने हेतु)" : "Email (for your receipt)"}
              inputClassName="field-input pr-10"
              value={form.email}
              onValueChange={(v) => {
                update("email", v);
                setWelcomeMessageSent(false);
              }}
              onBlur={handleEmailBlur}
              error={errors.email}
              trailing={checkingEmail && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-gold-dark border-t-transparent" />
                </div>
              )}
            />
            {welcomeMessageSent && (
              <div className="mt-2.5 flex items-start gap-2.5 rounded-xl bg-gold/10 p-3 text-xs text-navy border border-gold/30 animate-fade-in">
                <span className="text-base leading-none">✨</span>
                <div>
                  <p className="font-semibold text-gold-dark">{lang === "hi" ? "रेडिएंट इंडिया फाउंडेशन में आपका स्वागत है!" : "Welcome to Radiant India Foundation!"}</p>
                  <p className="text-body/80 mt-0.5">
                    {lang === "hi"
                      ? <>हमने <b>{form.email}</b> पर स्वागत संदेश भेजा है। आपका दानकर्ता खाता तैयार हो गया है।</>
                      : <>We&apos;ve sent a welcome email to <b>{form.email}</b>. Your donor account has been created so you can easily track contributions and download donation receipts next time.</>}
                  </p>
                </div>
              </div>
            )}
          </div>
          <MobileField
            id="donate-phone"
            label={lang === "hi" ? "मोबाइल नंबर" : "Phone"}
            value={form.phone}
            onValueChange={(v) => update("phone", v)}
            error={errors.phone}
          />
        </div>

        <Checkbox
          id="wants80G"
          className="mt-6"
          checked={form.wants80G}
          onChange={(v) => update("wants80G", v)}
          label={lang === "hi" ? "मुझे धारा 80G आयकर छूट रसीद चाहिए" : "I want an official donation receipt"}
        />

        {form.wants80G && (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field
              id="pan"
              label={lang === "hi" ? "पैन नंबर (PAN)" : "PAN"}
              error={errors.pan}
              hint={lang === "hi" ? "आयकर विभाग के नियमानुसार 80G दान रसीद हेतु अनिवार्य।" : "Required by the Income Tax Department for official donation records."}
            >
              <input
                id="donate-pan"
                autoComplete="off"
                maxLength={10}
                className="field-input uppercase"
                value={form.pan}
                aria-invalid={Boolean(errors.pan)}
                aria-describedby={errors.pan ? "err-pan" : "hint-pan"}
                onChange={(e) => update("pan", e.target.value.toUpperCase())}
                onBlur={() => validateField("pan")}
              />
            </Field>
            <Field id="address" label={lang === "hi" ? "डाक पता" : "Postal address"} error={errors.address} className="sm:col-span-2">
              <textarea
                id="donate-address"
                rows={3}
                autoComplete="street-address"
                className="field-input"
                value={form.address}
                aria-invalid={Boolean(errors.address)}
                aria-describedby={errors.address ? "err-address" : undefined}
                onChange={(e) => update("address", e.target.value)}
                onBlur={() => validateField("address")}
              />
            </Field>
          </div>
        )}
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="sr-only">Declarations</legend>
        <Checkbox
          id="isIndianCitizen"
          checked={form.isIndianCitizen}
          onChange={(v) => update("isIndianCitizen", v)}
          error={errors.isIndianCitizen}
          label={lang === "hi" ? "मैं पुष्टि करता हूँ कि मैं एक भारतीय नागरिक हूँ और यह दान मेरी अपनी वैध आय से है।" : "I confirm that I am an Indian citizen and this donation is from my own funds."}
        />
        <Checkbox
          id="consentUpdates"
          checked={form.consentUpdates}
          onChange={(v) => update("consentUpdates", v)}
          label={lang === "hi" ? "दान के उपयोग संबंधी प्रगति विवरण मुझे ईमेल या व्हाट्सएप पर भेजें। (वैकल्पिक)" : "Send me occasional updates on how donations are used, by email or WhatsApp. (Optional)"}
        />
      </fieldset>

      <div className="border-t border-rule pt-8">
        {serverError && (
          <p className="field-error mb-4" role="alert">{serverError}</p>
        )}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <CaptchaField ref={captcha} className="w-full sm:w-[21rem]" />
          <button type="submit" className="btn-primary min-h-12 w-full text-base sm:w-auto" disabled={submitting}>
            {submitting
              ? (lang === "hi" ? "प्रक्रिया जारी है…" : "Sending…")
              : (lang === "hi" ? `${amountLabel} दान करें` : `Donate ${amountLabel}`)}
          </button>
        </div>
        <p className="mt-4 text-sm text-body">
          {lang === "hi" ? (
            <>
              दान देकर आप हमारी <Link href="/terms" className="link">नियम व शर्तों</Link> तथा{" "}
              <Link href="/refund-policy" className="link">दान व रिफंड नीति</Link> से सहमति जताते हैं। आपका डेटा हमारी{" "}
              <Link href="/privacy-policy" className="link">गोपनीयता नीति</Link> के तहत सुरक्षित है।
            </>
          ) : (
            <>
              By donating you agree to our <Link href="/terms" className="link">terms</Link> and{" "}
              <Link href="/refund-policy" className="link">donation & refund policy</Link>. We handle your data as set out in our{" "}
              <Link href="/privacy-policy" className="link">privacy policy</Link>.
            </>
          )}
        </p>
      </div>

      {/* Registered Donor Found / OTP Verification Modal */}
      {existingDonorModal.show && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl border border-gold/30">
            {/* Modal Header */}
            <div className="relative bg-gradient-to-br from-navy via-navy to-ink px-6 py-5 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-gold-light border border-white/15">
                  {existingDonorModal.step === "ask" ? (
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  ) : (
                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                    </svg>
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {existingDonorModal.step === "ask"
                      ? (lang === "hi" ? "पुनः स्वागत है!" : "Welcome Back!")
                      : (lang === "hi" ? "अपनी पहचान सत्यापित करें" : "Verify Your Identity")}
                  </h3>
                  <p className="text-xs text-gold-light">
                    {lang === "hi" ? "रेडिएंट इंडिया फाउंडेशन दानकर्ता पोर्टल" : "Radiant India Foundation Donor Portal"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelExistingDonor}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20 hover:text-white transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {existingDonorModal.step === "ask" ? (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-cream border border-gold/30 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">
                      {lang === "hi" ? "खाता उपलब्ध है" : "Account Detected"}
                    </p>
                    <p className="mt-1 text-sm font-medium text-navy">
                      {lang === "hi" ? (
                        <>ईमेल <strong className="text-navy">{form.email}</strong> हमारे दानकर्ता रिकॉर्ड में पहले से मौजूद है।</>
                      ) : (
                        <>The email <strong className="text-navy">{form.email}</strong> is already registered in our donor records.</>
                      )}
                    </p>
                  </div>

                  <p className="text-sm text-body leading-relaxed">
                    {lang === "hi" ? (
                      <>क्या यह आप हैं? स्वतः विवरण भरने हेतु <b>आगे बढ़ें</b> पर क्लिक करें।</>
                    ) : (
                      <>Is this you? Click <b>Continue</b> to verify.</>
                    )}
                  </p>

                  {existingDonorModal.error && (
                    <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
                      {existingDonorModal.error}
                    </p>
                  )}

                  <div className="mt-6 flex gap-3">
                    <button
                      type="button"
                      disabled={existingDonorModal.sendingOtp}
                      onClick={handleContinueExistingDonor}
                      className="flex-1 py-3 px-5 rounded-xl bg-gold hover:bg-gold-light text-navy font-bold text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                    >
                      {existingDonorModal.sendingOtp ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-navy border-t-transparent" />
                          <span>{lang === "hi" ? "ओटीपी भेजा जा रहा है..." : "Sending Code..."}</span>
                        </>
                      ) : (
                        <span>{lang === "hi" ? "आगे बढ़ें" : "Continue"}</span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelExistingDonor}
                      className="py-3 px-5 rounded-xl bg-pearl hover:bg-gray-200 text-body font-semibold text-sm transition cursor-pointer"
                    >
                      {lang === "hi" ? "रद्द करें" : "Cancel"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-body">
                      {lang === "hi" ? "हमने 6-अंकों का सत्यापन कोड भेजा है:" : "We have sent a 6-digit verification code to:"}
                    </p>
                    <p className="font-semibold text-navy mt-0.5">{form.email}</p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-body/80 mb-1.5">
                      {lang === "hi" ? "6-अंकों का ओटीपी दर्ज करें" : "Enter 6-Digit OTP"}
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      autoFocus
                      placeholder="000000"
                      value={existingDonorModal.otp}
                      onChange={(e) =>
                        setExistingDonorModal((prev) => ({
                          ...prev,
                          otp: e.target.value.replace(/\D/g, ""),
                          error: "",
                        }))
                      }
                      className="w-full text-center tracking-[0.5em] text-2xl font-mono py-3.5 px-4 rounded-xl border-2 border-rule focus:border-gold focus:outline-none bg-pearl/40"
                    />
                  </div>

                  {existingDonorModal.error && (
                    <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
                      {existingDonorModal.error}
                    </p>
                  )}

                  {existingDonorModal.successMsg && (
                    <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200 font-medium flex items-center gap-2">
                      <span>✓</span>
                      <span>{existingDonorModal.successMsg}</span>
                    </p>
                  )}

                  <div className="mt-6 flex flex-col gap-2.5">
                    <button
                      type="button"
                      disabled={existingDonorModal.verifyingOtp || existingDonorModal.otp.length < 6}
                      onClick={handleVerifyDonorOtp}
                      className="w-full py-3.5 px-5 rounded-xl bg-navy hover:bg-navy-light text-white font-bold text-sm shadow-md transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {existingDonorModal.verifyingOtp ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          <span>{lang === "hi" ? "सत्यापन जारी है..." : "Verifying Code..."}</span>
                        </>
                      ) : (
                        <span>{lang === "hi" ? "सत्यापित करें व विवरण भरें" : "Verify & Auto-Fill Details"}</span>
                      )}
                    </button>
                    <div className="flex items-center justify-between pt-2 text-xs">
                      <button
                        type="button"
                        onClick={handleContinueExistingDonor}
                        className="text-gold-dark hover:underline font-medium"
                      >
                        {lang === "hi" ? "पुनः कोड भेजें" : "Resend Code"}
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelExistingDonor}
                        className="text-body/60 hover:text-body font-medium"
                      >
                        {lang === "hi" ? "रद्द करें" : "Cancel"}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

// The largest gift example that the chosen amount covers, from the chosen
// programme (or all programmes for "where it is needed most").
function impactFor(designation: string, amount: number) {
  const pool = programmes.filter((p) => p.slug === designation).flatMap((p) => p.giftExamples);
  return pool.filter((g) => g.amount <= amount).sort((a, b) => b.amount - a.amount)[0];
}

function Field({
  id,
  label,
  error,
  hint,
  className = "",
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={`donate-${id}`} className="field-label">{label}</label>
      {children}
      {hint && !error && <p id={`hint-${id}`} className="mt-1.5 text-sm">{hint}</p>}
      {error && <p id={`err-${id}`} className="field-error" role="alert">{error}</p>}
    </div>
  );
}

function Checkbox({
  id,
  label,
  checked,
  onChange,
  error,
  className = "",
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  error?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={`donate-${id}`} className="flex cursor-pointer items-start gap-3 text-[15px] leading-6">
        <input
          id={`donate-${id}`}
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0 accent-navy"
          checked={checked}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `err-${id}` : undefined}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span>{label}</span>
      </label>
      {error && <p id={`err-${id}`} className="field-error ml-8" role="alert">{error}</p>}
    </div>
  );
}
