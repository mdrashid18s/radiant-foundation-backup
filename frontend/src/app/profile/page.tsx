"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ngoApi, type DonorItem, type DonationItem } from "@/lib/api-sdk";
import { formatINR } from "@/lib/donation";
import { programmes } from "@/content/programmes";
import { HeartIcon, ReceiptIcon, ShieldIcon, UserIcon } from "@/components/icons";
import { tracker } from "@/lib/tracker";
import { printReceipt, numberToWordsINR } from "@/lib/receipt";
import { useLanguage } from "@/context/LanguageContext";

export default function DonorProfilePage() {
  const { lang } = useLanguage();
  const [donor, setDonor] = useState<DonorItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [donations, setDonations] = useState<DonationItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Unauthenticated OTP Login State
  const [loginEmail, setLoginEmail] = useState("");
  const [loginStep, setLoginStep] = useState<"email" | "otp">("email");
  const [loginOtp, setLoginOtp] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginSuccess, setLoginSuccess] = useState("");

  // Profile Edit State
  const [editForm, setEditForm] = useState({
    name: "",
    phone: "",
    pan: "",
    address: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Receipt Modal State
  const [receiptModal, setReceiptModal] = useState<{
    show: boolean;
    donation?: DonationItem;
  }>({
    show: false,
  });

  // Logout Confirmation Modal State
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Toggle see all donations
  const [showAllDonations, setShowAllDonations] = useState(false);

  // Load donor session
  useEffect(() => {
    loadSession();
    window.addEventListener("ngo_donor_updated", loadSession);
    return () => window.removeEventListener("ngo_donor_updated", loadSession);
  }, []);

  async function loadSession() {
    setLoading(true);
    try {
      const raw = localStorage.getItem("ngo_donor");
      if (raw) {
        const storedDonor = JSON.parse(raw);
        if (storedDonor && storedDonor.email) {
          setDonor(storedDonor);
          setEditForm({
            name: storedDonor.name || "",
            phone: storedDonor.phone || "",
            pan: storedDonor.pan || "",
            address: storedDonor.address || "",
          });
          const cachedDonations = localStorage.getItem("ngo_donor_donations");
          if (cachedDonations) {
            try {
              const parsed = JSON.parse(cachedDonations);
              if (Array.isArray(parsed) && parsed.length > 0) {
                setDonations(parsed);
              }
            } catch {}
          }
          // Fetch live profile + donation history from API
          await fetchProfileData(storedDonor.email);
        } else {
          setDonor(null);
        }
      } else {
        setDonor(null);
      }
    } catch {
      setDonor(null);
    } finally {
      setLoading(false);
    }
  }

  async function fetchProfileData(email: string) {
    setRefreshing(true);
    try {
      const res = await ngoApi.donors.getProfile(email);
      if (res.success && res.data) {
        if (res.data.donor) {
          setDonor(res.data.donor);
          tracker.identify({ email, name: res.data.donor.name || undefined, phone: res.data.donor.phone || undefined });
          tracker.funnelStep("profile_view", "Donor viewed self-service dashboard", 1, { email });
          setEditForm({
            name: res.data.donor.name || "",
            phone: res.data.donor.phone || "",
            pan: res.data.donor.pan || "",
            address: res.data.donor.address || "",
          });
          localStorage.setItem("ngo_donor", JSON.stringify(res.data.donor));
        }
        if (Array.isArray(res.data.donations)) {
          setDonations(res.data.donations);
          try {
            localStorage.setItem("ngo_donor_donations", JSON.stringify(res.data.donations));
          } catch {}
        }
      }
    } catch (err) {
      console.error("Failed to load donor profile data", err);
    } finally {
      setRefreshing(false);
    }
  }

  // Handle Login Step 1: Send OTP
  async function handleSendLoginOtp(e: React.FormEvent) {
    e.preventDefault();
    const email = loginEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setLoginError("Please enter a valid email address.");
      return;
    }
    setLoginLoading(true);
    setLoginError("");
    setLoginSuccess("");

    try {
      const res = await ngoApi.donors.sendOtp({ email });
      if (res.success) {
        setLoginStep("otp");
        setLoginSuccess(`Verification code dispatched to ${email}. Check your inbox.`);
      } else {
        setLoginError(res.message || "Unable to send verification code. Please retry.");
      }
    } catch {
      setLoginError("Server communication error. Please check your network.");
    } finally {
      setLoginLoading(false);
    }
  }

  // Handle Login Step 2: Verify OTP
  async function handleVerifyLoginOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!loginOtp || loginOtp.length < 6) {
      setLoginError("Please enter the complete 6-digit verification code.");
      return;
    }
    setLoginLoading(true);
    setLoginError("");

    try {
      const res = await ngoApi.donors.verifyOtp({
        email: loginEmail.trim(),
        otp: loginOtp.trim(),
      });
      if (res.success && res.data?.donor) {
        const donorData = res.data.donor;
        localStorage.setItem("ngo_donor", JSON.stringify(donorData));
        window.dispatchEvent(new Event("ngo_donor_updated"));
        setDonor(donorData);
        setEditForm({
          name: donorData.name || "",
          phone: donorData.phone || "",
          pan: donorData.pan || "",
          address: donorData.address || "",
        });
        if (Array.isArray(res.data.donations)) {
          setDonations(res.data.donations);
        }
        setLoginStep("email");
        setLoginOtp("");
        setLoginEmail("");
      } else {
        setLoginError(res.message || "Invalid or expired OTP code.");
      }
    } catch {
      setLoginError("Verification failed. Please retry.");
    } finally {
      setLoginLoading(false);
    }
  }

  // Handle Save Profile
  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!donor) return;
    setSavingProfile(true);
    setProfileMsg(null);

    try {
      const res = await ngoApi.donors.updateProfile({
        email: donor.email,
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
        pan: editForm.pan.trim().toUpperCase(),
        address: editForm.address.trim(),
      });

      if (res.success && res.data?.donor) {
        const updated = res.data.donor;
        setDonor(updated);
        tracker.funnelStep("profile_updated", "Saved updated donor details", 2, {
          email: donor.email,
          has_pan: Boolean(updated.pan),
        }, "success");
        localStorage.setItem("ngo_donor", JSON.stringify(updated));
        window.dispatchEvent(new Event("ngo_donor_updated"));
        setProfileMsg({
          type: "success",
          text: lang === "hi" ? "आपकी प्रोफ़ाइल जानकारी सफलतापूर्वक सहेज ली गई है!" : "Your profile details have been saved successfully!",
        });
      } else {
        setProfileMsg({
          type: "error",
          text: res.message || (lang === "hi" ? "प्रोफ़ाइल सहेजने में विफल। कृपया पुनः प्रयास करें।" : "Failed to update profile."),
        });
      }
    } catch {
      setProfileMsg({
        type: "error",
        text: lang === "hi" ? "सर्वर से संपर्क त्रुटि। कृपया नेटवर्क जांचें।" : "Error saving profile. Please check connection.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  function confirmLogout() {
    localStorage.removeItem("ngo_donor");
    localStorage.removeItem("ngo_donor_donations");
    window.dispatchEvent(new Event("ngo_donor_updated"));
    setDonor(null);
    setDonations([]);
    setShowLogoutConfirm(false);
  }

  // Calculations - Filter out pending donations (keep only verified and cancelled)
  const validDonations = donations.filter((item) => {
    const st = (item.status || item.payment_status || "").toLowerCase();
    return st !== "pending" && st !== "created" && st !== "initiated" && st !== "pledged";
  });

  const paidDonations = validDonations.filter((d) => {
    const st = (d.status || d.payment_status || "verified").toLowerCase();
    return st === "paid" || st === "verified" || st === "success";
  });
  const totalContributed = paidDonations.reduce((sum, d) => sum + Number(d.amount), 0);
  const displayedDonations = showAllDonations ? validDonations : validDonations.slice(0, 3);

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-pearl/40">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-3 border-navy border-t-gold" />
          <p className="text-sm font-medium text-navy">
            {lang === "hi" ? "दानकर्ता प्रोफ़ाइल लोड हो रही है..." : "Loading donor profile..."}
          </p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW A: UNAUTHENTICATED GUEST (OTP LOGIN CARD)
  // =========================================================================
  if (!donor) {
    return (
      <div className="min-h-[85vh] bg-gradient-to-b from-cream/60 to-white py-14 px-4 sm:px-6">
        <div className="max-w-md mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-3xl bg-navy text-gold-light shadow-lg mb-4">
              <UserIcon className="h-7 w-7" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif text-navy font-bold">
              {lang === "hi" ? "दानकर्ता पोर्टल लॉगिन" : "Donor Portal Login"}
            </h1>
            <p className="text-sm text-body/80 mt-2 max-w-sm mx-auto">
              {lang === "hi"
                ? "अपने दान रिकॉर्ड देखें, आधिकारिक 80G रसीदें डाउनलोड करें और अपनी जानकारी प्रबंधित करें।"
                : "Access your donation records, download official donation receipts, and manage contact details."}
            </p>
          </div>

          {/* Login Card */}
          <div className="rounded-3xl bg-white p-7 sm:p-8 shadow-xl border border-gold/25 relative overflow-hidden">
            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-navy via-gold to-navy" />

            {loginStep === "email" ? (
              <form onSubmit={handleSendLoginOtp} className="space-y-5">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold uppercase tracking-wider text-navy mb-2">
                    {lang === "hi" ? "पंजीकृत ईमेल पता" : "Registered Email Address"}
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    placeholder="name@example.com"
                    autoFocus
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      setLoginError("");
                    }}
                    className="w-full rounded-2xl border-2 border-rule px-4 py-3 text-sm text-navy focus:border-gold focus:outline-none transition bg-pearl/20"
                  />
                  <p className="mt-1.5 text-xs text-body/70">
                    {lang === "hi"
                      ? "आपकी पहचान सत्यापित करने हेतु हम 6-अंकों का ओटीपी कोड भेजेंगे।"
                      : "We will send a 6-digit one-time code to verify your identity."}
                  </p>
                </div>

                {loginError && (
                  <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full py-3.5 px-6 rounded-2xl bg-navy hover:bg-navy-light text-white font-bold text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                >
                  {loginLoading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>{lang === "hi" ? "सत्यापन कोड भेजा जा रहा है..." : "Sending Verification Code..."}</span>
                    </>
                  ) : (
                    <>
                      <span>{lang === "hi" ? "ओटीपी कोड भेजें" : "Send One-Time Passcode (OTP)"}</span>
                      <span>→</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyLoginOtp} className="space-y-5">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label htmlFor="login-otp" className="text-xs font-semibold uppercase tracking-wider text-navy">
                      {lang === "hi" ? "6-अंकों का सुरक्षा कोड (OTP)" : "6-Digit Security Code"}
                    </label>
                    <button
                      type="button"
                      onClick={() => setLoginStep("email")}
                      className="text-xs text-gold-dark hover:underline font-medium"
                    >
                      {lang === "hi" ? "ईमेल बदलें" : "Change Email"}
                    </button>
                  </div>
                  <p className="text-xs text-body/80 mb-3">
                    {lang === "hi" ? "इस पते पर भेजा गया: " : "Dispatched to "}
                    <strong className="text-navy">{loginEmail}</strong>
                  </p>
                  <input
                    id="login-otp"
                    type="text"
                    maxLength={6}
                    autoFocus
                    placeholder="000000"
                    value={loginOtp}
                    onChange={(e) => {
                      setLoginOtp(e.target.value.replace(/\D/g, ""));
                      setLoginError("");
                    }}
                    className="w-full text-center tracking-[0.5em] text-2xl font-mono py-3.5 px-4 rounded-2xl border-2 border-rule focus:border-gold focus:outline-none bg-pearl/30"
                  />
                </div>

                {loginSuccess && (
                  <p className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800 border border-emerald-200">
                    {loginSuccess}
                  </p>
                )}

                {loginError && (
                  <p className="rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loginLoading || loginOtp.length < 6}
                  className="w-full py-3.5 px-6 rounded-2xl bg-gold hover:bg-gold-light text-navy font-bold text-sm shadow-md transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loginLoading ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-navy border-t-transparent" />
                      <span>{lang === "hi" ? "सत्यापित किया जा रहा है..." : "Verifying Code..."}</span>
                    </>
                  ) : (
                    <span>{lang === "hi" ? "सत्यापित करें व प्रोफ़ाइल खोलें" : "Verify & Open My Profile"}</span>
                  )}
                </button>

                <div className="text-center pt-1">
                  <button
                    type="button"
                    disabled={loginLoading}
                    onClick={handleSendLoginOtp}
                    className="text-xs font-semibold text-gold-dark hover:underline cursor-pointer"
                  >
                    {lang === "hi" ? "कोड नहीं मिला? ओटीपी पुनः भेजें" : "Didn't receive code? Resend OTP"}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-6 pt-5 border-t border-rule/60 text-center">
              <Link href="/donate" className="text-xs text-body hover:text-navy inline-flex items-center gap-1.5 font-medium">
                <HeartIcon className="h-3.5 w-3.5 text-gold-dark" />
                <span>{lang === "hi" ? "नया योगदान देना चाहते हैं? अभी दान करें" : "Want to make a new contribution? Donate now"}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW B: AUTHENTICATED DONOR PROFILE DASHBOARD
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#faf8f5] py-10 lg:py-14">
      <div className="container-page max-w-6xl">
        {/* Top Header Card */}
        <div className="rounded-3xl bg-gradient-to-br from-navy via-navy to-ink text-white p-4.5 sm:p-8 lg:p-10 shadow-xl border border-white/10 relative overflow-hidden mb-8">
          <div className="absolute right-0 top-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-gold/10 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
            <div className="flex items-start sm:items-center gap-3.5 sm:gap-5 min-w-0">
              <div className="flex h-13 w-13 sm:h-18 sm:w-18 shrink-0 items-center justify-center rounded-2xl sm:rounded-3xl bg-gold/20 text-gold-light border-2 border-gold/40 text-xl sm:text-3xl font-bold shadow-inner">
                {donor.name ? donor.name.charAt(0).toUpperCase() : donor.email.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white font-serif break-words">
                    {donor.name || (lang === "hi" ? "आदरणीय दानदाता" : "Valued Supporter")}
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 whitespace-nowrap">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {lang === "hi" ? "सत्यापित दानकर्ता" : "Verified Donor"}
                  </span>
                </div>
                <div className="text-xs sm:text-sm text-gold-light mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="break-all">{donor.email}</span>
                  {donor.phone && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="opacity-40 hidden xs:inline">•</span>
                      <span className="whitespace-nowrap">{donor.phone}</span>
                    </span>
                  )}
                </div>
                <p className="text-[11px] sm:text-xs text-white/65 mt-1 leading-snug">
                  {lang === "hi"
                    ? "रेडिएंट इंडिया फाउंडेशन सहयोगी • सत्यापित दानकर्ता खाता"
                    : "Radiant India Foundation Patron • Verified Donor Account"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 sm:gap-3 w-full md:w-auto pt-1 md:pt-0">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(true)}
                className="py-2 sm:py-2.5 px-3.5 sm:px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white/90 hover:text-white text-xs font-semibold border border-white/15 transition cursor-pointer whitespace-nowrap w-full sm:w-auto text-center"
              >
                {lang === "hi" ? "लॉग आउट" : "Sign Out"}
              </button>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="mt-6 pt-5 sm:mt-8 sm:pt-6 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
            <div className="p-3 sm:p-4 rounded-2xl bg-white/5 border border-white/10 min-w-0">
              <p className="text-[11px] sm:text-xs text-white/70 truncate">{lang === "hi" ? "कुल दिया गया दान" : "Total Contributed"}</p>
              <p className="text-lg sm:text-2xl font-bold text-gold-light mt-0.5 sm:mt-1 truncate">{formatINR(totalContributed)}</p>
            </div>
            <div className="p-3 sm:p-4 rounded-2xl bg-white/5 border border-white/10 min-w-0">
              <p className="text-[11px] sm:text-xs text-white/70 truncate">{lang === "hi" ? "कुल दान संख्या" : "Contributions"}</p>
              <p className="text-lg sm:text-2xl font-bold text-white mt-0.5 sm:mt-1 truncate">
                {validDonations.length} {lang === "hi" ? "रिकॉर्ड" : "Records"}
              </p>
            </div>
            <div className="p-3 sm:p-4 rounded-2xl bg-white/5 border border-white/10 min-w-0">
              <p className="text-[11px] sm:text-xs text-white/70 truncate">{lang === "hi" ? "आयकर छूट (80G)" : "Tax Benefit"}</p>
              <p className="text-base sm:text-xl lg:text-2xl font-bold text-emerald-400 mt-0.5 sm:mt-1 leading-tight truncate">
                {lang === "hi" ? "50% कर छूट" : "50% Exemption"}
              </p>
            </div>
            <div className="p-3 sm:p-4 rounded-2xl bg-white/5 border border-white/10 min-w-0">
              <p className="text-[11px] sm:text-xs text-white/70 truncate">{lang === "hi" ? "पैन की स्थिति" : "PAN Status"}</p>
              <p className="text-lg sm:text-2xl font-bold text-white mt-0.5 sm:mt-1 truncate">
                {donor.pan ? (lang === "hi" ? "दर्ज है ✓" : "Recorded ✓") : (lang === "hi" ? "लंबित" : "Pending")}
              </p>
            </div>
          </div>
        </div>

        {/* Two Column Layout: Profile Form & Donation History */}
        <div className="grid gap-8 lg:grid-cols-12 items-start">
          {/* Column 1: Profile & Tax Details (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl bg-white p-4.5 sm:p-8 shadow-sm border border-gold/20">
              <div className="flex items-center gap-3 mb-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cream text-gold-dark border border-gold/30 shrink-0">
                  <UserIcon className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-navy">
                    {lang === "hi" ? "व्यक्तिगत व प्रोफ़ाइल विवरण" : "Personal & Profile Details"}
                  </h2>
                  <p className="text-xs text-body">
                    {lang === "hi"
                      ? "अपनी आधिकारिक दान रसीदों पर प्रदर्शित विवरण प्रबंधित करें"
                      : "Manage information on your official donation receipts"}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy mb-1">
                    {lang === "hi" ? "पूरा नाम" : "Full Name"}
                  </label>
                  <input
                    type="text"
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full rounded-xl border border-rule px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none bg-pearl/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy mb-1">
                    {lang === "hi" ? "ईमेल पता" : "Email Address"}{" "}
                    <span className="text-[10px] text-emerald-600 font-normal lowercase">
                      {lang === "hi" ? "(सत्यापित)" : "(verified)"}
                    </span>
                  </label>
                  <input
                    type="email"
                    disabled
                    value={donor.email}
                    className="w-full rounded-xl border border-rule/60 px-3.5 py-2.5 text-sm text-body/70 bg-gray-50 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy mb-1">
                    {lang === "hi" ? "मोबाइल नंबर" : "Phone Number"}
                  </label>
                  <input
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="+91 "
                    className="w-full rounded-xl border border-rule px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none bg-pearl/20"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold uppercase tracking-wider text-navy">
                      {lang === "hi" ? "पैन कार्ड संख्या (PAN)" : "PAN Card Number"}
                    </label>
                    <span className="text-[11px] text-gold-dark font-medium">
                      {lang === "hi" ? "आधिकारिक रिकॉर्ड" : "Official Records"}
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={10}
                    value={editForm.pan}
                    onChange={(e) => setEditForm((f) => ({ ...f, pan: e.target.value.toUpperCase() }))}
                    placeholder="ABCDE1234F"
                    className="w-full rounded-xl border border-rule px-3.5 py-2.5 text-sm font-mono uppercase text-navy focus:border-gold focus:outline-none bg-pearl/20"
                  />
                  <p className="text-[11px] text-body/70 mt-1">
                    {lang === "hi"
                      ? "आधिकारिक दान रसीदें (80G) तैयार करने हेतु उपयोग किया जाता है।"
                      : "Used for generating official donation receipts."}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-navy mb-1">
                    {lang === "hi" ? "डाक पता (पता)" : "Postal Address"}
                  </label>
                  <textarea
                    rows={3}
                    value={editForm.address}
                    onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))}
                    placeholder={lang === "hi" ? "मकान सं., सड़क, शहर, राज्य, पिन कोड" : "Street, City, State, PIN Code"}
                    className="w-full rounded-xl border border-rule px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none bg-pearl/20"
                  />
                </div>

                {profileMsg && (
                  <p
                    className={`rounded-xl p-3 text-xs border ${
                      profileMsg.type === "success"
                        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                        : "bg-rose-50 text-rose-700 border-rose-200"
                    }`}
                  >
                    {profileMsg.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full py-3 px-5 rounded-xl bg-navy hover:bg-navy-light text-white font-bold text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2"
                >
                  {savingProfile ? (
                    <>
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      <span>{lang === "hi" ? "सहेजा जा रहा है..." : "Saving Changes..."}</span>
                    </>
                  ) : (
                    <span>{lang === "hi" ? "प्रोफ़ाइल विवरण सहेजें" : "Save Profile Changes"}</span>
                  )}
                </button>
              </form>
            </div>

            {/* Official Donation Guarantee */}
            <div className="rounded-3xl bg-cream/70 p-5 sm:p-6 border border-gold/30">
              <div className="flex items-start gap-3">
                <ShieldIcon className="h-5 w-5 text-gold-dark mt-0.5 shrink-0" />
                <div className="text-xs text-body leading-relaxed">
                  <p className="font-bold text-navy mb-1">
                    {lang === "hi" ? "आधिकारिक दान पावती व गारंटी" : "Official Donation Acknowledgement & Guarantee"}
                  </p>
                  <p>
                    {lang === "hi" ? (
                      <>
                        रेडिएंट इंडिया फाउंडेशन को दिया जाने वाला समस्त आर्थिक योगदान आधिकारिक रूप से पंजीकृत है। विशिष्ट पंजीकरण सं.: <strong>AAATR9142CF20214</strong>
                      </>
                    ) : (
                      <>
                        All monetary contributions to Radiant India Foundation are officially registered. Unique Registration No: <strong>AAATR9142CF20214</strong>.
                      </>
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Column 2: Donation History & Receipts (7 cols) */}
          <div className="lg:col-span-7" id="donations">
            <div className="rounded-3xl bg-white p-4.5 sm:p-8 shadow-sm border border-gold/20">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-cream text-gold-dark border border-gold/30 shrink-0">
                    <ReceiptIcon className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-navy">
                        {lang === "hi" ? "दान इतिहास व आधिकारिक रसीदें" : "Donation History & Receipts"}
                      </h2>
                      {validDonations.length > 0 && (
                        <span className="text-xs bg-gold/15 text-gold-dark font-bold px-2 py-0.5 rounded-full border border-gold/30">
                          {validDonations.length}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-body">
                      {lang === "hi"
                        ? "आधिकारिक 80G प्रमाण-पत्र डाउनलोड करें व सत्यापन स्थिति देखें"
                        : "Download certificates and view verification status"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => donor && fetchProfileData(donor.email)}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pearl hover:bg-cream text-navy text-xs font-semibold transition cursor-pointer"
                >
                  <span className={refreshing ? "animate-spin" : ""}>↻</span>
                  <span>{lang === "hi" ? "ताज़ा करें" : "Refresh"}</span>
                </button>
              </div>

              {validDonations.length === 0 ? (
                <div className="text-center py-12 px-4 rounded-2xl bg-pearl/20 border border-dashed border-rule">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cream text-gold-dark mb-3">
                    <HeartIcon className="h-6 w-6" />
                  </div>
                  <h3 className="text-sm font-bold text-navy">
                    {lang === "hi" ? "अभी तक कोई दान रिकॉर्ड नहीं मिला" : "No Donation Records Found Yet"}
                  </h3>
                  <p className="text-xs text-body/80 mt-1 max-w-sm mx-auto">
                    {lang === "hi" ? (
                      <>इस ईमेल <b>{donor.email}</b> द्वारा किए गए सभी दान यहाँ स्वतः जुड़ेंगे और कर रसीदें उपलब्ध होंगी।</>
                    ) : (
                      <>Contributions made with <b>{donor.email}</b> will automatically synchronize and generate tax receipts here.</>
                    )}
                  </p>
                  <Link href="/donate" className="btn-primary mt-4 py-2 px-5 text-xs inline-flex">
                    <HeartIcon /> {lang === "hi" ? "पहला दान करें" : "Make First Contribution"}
                  </Link>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {displayedDonations.map((item) => {
                    const prog = programmes.find((p) => p.slug === item.designation);
                    const currentStatus = (item.status || item.payment_status || "verified").toLowerCase();
                    const isPaid = currentStatus === "paid" || currentStatus === "verified" || currentStatus === "success";
                    const isCancelled = currentStatus === "failed" || currentStatus === "cancelled" || currentStatus === "canceled" || currentStatus === "refunded";

                    return (
                      <div
                        key={item.id}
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
                                ? (lang === "hi" ? "सत्यापित" : "VERIFIED")
                                : (lang === "hi" ? "रद्द" : "CANCELLED")}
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
                                ? (lang === "hi" && (prog as any).title_hi ? (prog as any).title_hi : prog.title)
                                : (lang === "hi" ? "शिक्षा कार्यक्रम (Study)" : "Education (Study)")}
                            </p>
                            <p className="text-xs text-body/70 mt-0.5 truncate">
                              {lang === "hi" ? "भुगतान माध्यम: " : "Payment: "}
                              {item.payment_mode || item.payment_method || (lang === "hi" ? "रेज़रपे ऑनलाइन" : "Razorpay Online")}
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
                  })}

                  {/* See All / Show Less Toggle Button */}
                  {validDonations.length > 3 && (
                    <div className="pt-3 mt-1 border-t border-rule/60">
                      {!showAllDonations ? (
                        <button
                          type="button"
                          onClick={() => setShowAllDonations(true)}
                          className="w-full py-3 px-4 rounded-2xl bg-pearl hover:bg-cream border border-gold/30 text-navy font-bold text-xs sm:text-sm shadow-xs hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer group"
                        >
                          <span>
                            {lang === "hi"
                              ? `सभी ${validDonations.length} दान देखें (शेष ${validDonations.length - 3} और)`
                              : `See All ${validDonations.length} Donations (+${validDonations.length - 3} more)`}
                          </span>
                          <span className="text-gold-dark font-black text-sm group-hover:translate-y-0.5 transition-transform duration-200">
                            ↓
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setShowAllDonations(false);
                            const el = document.getElementById("donations");
                            if (el) el.scrollIntoView({ behavior: "smooth" });
                          }}
                          className="w-full py-2.5 px-4 rounded-2xl bg-pearl/60 hover:bg-cream border border-rule text-body/80 hover:text-navy font-semibold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>{lang === "hi" ? "कम दिखाएं (वापस समेटें)" : "Show Less (Collapse)"}</span>
                          <span className="font-bold text-xs">↑</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* OFFICIAL PRINTABLE RECEIPT MODAL */}
      {/* ========================================================================= */}
      {receiptModal.show && receiptModal.donation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/70 backdrop-blur-md animate-fade-in overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl rounded-3xl bg-white shadow-2xl border border-gold/40 my-8 overflow-hidden">
            {/* Modal Actions Header */}
            <div className="bg-navy px-6 py-4 flex items-center justify-between text-white print:hidden">
              <div className="flex items-center gap-2">
                <ShieldIcon className="h-5 w-5 text-gold-light" />
                <span className="text-sm font-bold">
                  {lang === "hi" ? "आधिकारिक दान रसीद" : "Official Donation Receipt"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    printReceipt({
                      reference: receiptModal.donation!.reference,
                      amount: Number(receiptModal.donation!.amount),
                      donorName: receiptModal.donation!.donor_name || receiptModal.donation!.name || donor?.name,
                      donorEmail: donor?.email || receiptModal.donation!.donor_email || receiptModal.donation!.email,
                      donorPhone: donor?.phone || receiptModal.donation!.donor_phone || receiptModal.donation!.phone,
                      pan: donor?.pan || receiptModal.donation!.pan_masked,
                      address: donor?.address || receiptModal.donation!.donor_address,
                      date: new Date(receiptModal.donation!.created_at).toLocaleDateString("en-IN"),
                      paymentId: receiptModal.donation!.razorpay_payment_id || receiptModal.donation!.transaction_id || receiptModal.donation!.reference,
                    });
                  }}
                  className="py-1.5 px-3 rounded-lg bg-gold hover:bg-gold-light text-navy font-bold text-xs transition cursor-pointer"
                >
                  {lang === "hi" ? "प्रिंट / PDF सहेजें" : "Print / Save PDF"}
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptModal({ show: false })}
                  className="h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Printable Receipt Paper */}
            <div className="p-5 sm:p-7 bg-[#ffffff] text-navy font-sans">
              {/* OUTSIDE BORDER: Centered Logo and Company Header */}
              <div className="text-center mb-4">
                <img
                  src="/ngo/logo.png"
                  alt="Radiant Emblem"
                  className="h-12 w-auto object-contain mx-auto mb-1.5"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/logo.png";
                  }}
                />
                <h2 className="text-xl sm:text-2xl font-black text-navy uppercase tracking-tight leading-tight">
                  Radiant India Foundation
                </h2>
                <p className="text-[10.5px] font-bold text-gold-dark uppercase tracking-wider mt-0.5">
                  Charitable Trust &amp; Welfare Society
                </p>
                <p className="text-[10px] text-body/80 mt-1">
                  Registered Public Charitable Trust • Benipur, Darbhanga, Bihar – 847103
                </p>
                <p className="text-[9.5px] text-gold-dark font-medium mt-0.5">
                  Trust Reg: 2014/DRB/0412 • PAN: AAATR0000K • 12A Reg: AAATR0000KE20214 • 80G Approval: AAATR0000KF20214
                </p>
                <div className="mt-2.5">
                  <span className="inline-block text-[11px] uppercase font-bold text-white bg-navy px-4 py-1 rounded tracking-wider shadow-xs">
                    {lang === "hi" ? "आधिकारिक दान रसीद / DONATION RECEIPT" : "Official Donation Receipt / दान रसीद"}
                  </span>
                </div>
              </div>

              {/* THE BORDER BOX: Starts here below the header */}
              <div className="border-2 border-gold/70 rounded-xl p-4 sm:p-5 bg-white shadow-xs">
                {/* Top Reference & Date Bar */}
                <div className="bg-[#fbf7ee] border border-[#e0c179] rounded-lg p-2.5 mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="block text-[10px] uppercase text-body/60 font-semibold">{lang === "hi" ? "रसीद क्रमांक:" : "Receipt Number:"}</span>
                    <strong className="font-mono text-navy text-xs">{receiptModal.donation.reference}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase text-body/60 font-semibold">{lang === "hi" ? "दिनांक:" : "Date of Issue:"}</span>
                    <strong className="text-navy text-xs">{new Date(receiptModal.donation.created_at).toLocaleDateString("en-IN")}</strong>
                  </div>
                  <div className="text-right">
                    <span className="inline-block bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold px-2.5 py-0.5 rounded-full text-[10.5px]">
                      {lang === "hi" ? "सत्यापित एवं पूर्ण" : "Payment Verified & Completed"}
                    </span>
                  </div>
                </div>

                {/* Section: Donor Particulars Table */}
                <h3 className="text-[11px] font-bold text-gold-dark uppercase tracking-wider pb-1 mb-2 border-b border-gold/40">
                  {lang === "hi" ? "दानदाता विवरण / Donor Particulars" : "Donor Particulars / दानदाता विवरण"}
                </h3>
                <div className="overflow-x-auto mb-3">
                  <table className="w-full text-xs border border-rule border-collapse">
                    <tbody>
                      <tr className="border-b border-rule">
                        <td className="w-1/4 bg-pearl/40 font-semibold p-2 text-body/80 border-r border-rule">{lang === "hi" ? "दानदाता का नाम" : "Donor Name"}</td>
                        <td className="w-1/4 p-2 font-bold text-navy border-r border-rule">{receiptModal.donation.donor_name || receiptModal.donation.name || donor?.name || (lang === "hi" ? "आदरणीय दानदाता" : "Patron Donor")}</td>
                        <td className="w-1/4 bg-pearl/40 font-semibold p-2 text-body/80 border-r border-rule">{lang === "hi" ? "पैन नंबर" : "PAN Number"}</td>
                        <td className="w-1/4 p-2 font-mono font-bold text-gold-dark">{donor?.pan || receiptModal.donation.pan_masked || (lang === "hi" ? "दर्ज नहीं" : "ON FILE")}</td>
                      </tr>
                      <tr className="border-b border-rule">
                        <td className="bg-pearl/40 font-semibold p-2 text-body/80 border-r border-rule">{lang === "hi" ? "पता" : "Address"}</td>
                        <td colSpan={3} className="p-2 text-navy">{donor?.address || receiptModal.donation.donor_address || (lang === "hi" ? "अभिलेखानुसार" : "Address on official record")}</td>
                      </tr>
                      <tr>
                        <td className="bg-pearl/40 font-semibold p-2 text-body/80 border-r border-rule">{lang === "hi" ? "ईमेल" : "Email Address"}</td>
                        <td className="p-2 text-navy border-r border-rule">{donor?.email || receiptModal.donation.donor_email || receiptModal.donation.email || "N/A"}</td>
                        <td className="bg-pearl/40 font-semibold p-2 text-body/80 border-r border-rule">{lang === "hi" ? "मोबाइल नंबर" : "Mobile / Contact"}</td>
                        <td className="p-2 text-navy">{donor?.phone || receiptModal.donation.donor_phone || receiptModal.donation.phone || "On File"}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Section: Contribution Ledger Table */}
                <h3 className="text-[11px] font-bold text-gold-dark uppercase tracking-wider pb-1 mb-2 border-b border-gold/40">
                  {lang === "hi" ? "दान का विवरण / Contribution Details" : "Contribution Details / दान का विवरण"}
                </h3>
                <div className="overflow-x-auto mb-2">
                  <table className="w-full text-xs border border-rule border-collapse">
                    <thead>
                      <tr className="bg-navy text-white text-[10.5px]">
                        <th className="p-2 text-center w-10">Sr.</th>
                        <th className="p-2 text-left">{lang === "hi" ? "दान का उद्देश्य / विवरण" : "Description / Purpose of Donation"}</th>
                        <th className="p-2 text-left">{lang === "hi" ? "लेनदेन संदर्भ" : "Transaction / Ref ID"}</th>
                        <th className="p-2 text-right">{lang === "hi" ? "राशि (रु.)" : "Amount (INR)"}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-rule">
                        <td className="p-2 text-center font-bold">1</td>
                        <td className="p-2">
                          <strong className="text-navy">{lang === "hi" ? "समाज कल्याण एवं जनकल्याणकारी योगदान" : "Charitable Welfare Contribution"}</strong>
                          <span className="block text-[10px] text-body/70 capitalize">
                            {lang === "hi" ? "निर्दिष्ट कार्यक्रम: " : "Earmarked: "}
                            {receiptModal.donation.designation || "General Welfare Fund"}
                          </span>
                        </td>
                        <td className="p-2 font-mono text-[11px] text-body/80">
                          {receiptModal.donation.razorpay_payment_id || receiptModal.donation.transaction_id || receiptModal.donation.reference}
                        </td>
                        <td className="p-2 text-right font-bold text-sm text-navy">
                          {formatINR(Number(receiptModal.donation.amount))}
                        </td>
                      </tr>
                      <tr className="bg-cream font-bold">
                        <td colSpan={3} className="p-2 text-right text-navy uppercase text-[11px]">
                          {lang === "hi" ? "कुल प्राप्त राशि (Total Amount Received):" : "Total Amount Received:"}
                        </td>
                        <td className="p-2 text-right text-navy text-sm font-extrabold">
                          {formatINR(Number(receiptModal.donation.amount))}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Amount in words */}
                <div className="bg-pearl/50 border border-rule rounded p-2 text-xs mb-3">
                  <span className="text-[10px] uppercase font-bold text-body/60 mr-1.5">{lang === "hi" ? "शब्दों में:" : "Amount in Words:"}</span>
                  <strong className="text-navy">{numberToWordsINR(Number(receiptModal.donation.amount))}</strong>
                </div>

                {/* Statutory 80G Notice */}
                <div className="border-l-4 border-gold bg-pearl/30 border-y border-r border-rule p-2.5 text-[10.5px] text-body/80 mb-4 leading-relaxed">
                  <strong>{lang === "hi" ? "धारा 80G आयकर छूट सूचना:" : "Section 80G Tax Exemption Note:"}</strong>{" "}
                  {lang === "hi"
                    ? "रेडिएंट इंडिया फाउंडेशन को दिया गया दान आयकर अधिनियम, 1961 की धारा 80G(5)(vi) के तहत कर कटौती हेतु मान्य है। यह कंप्यूटर जनित रसीद आधिकारिक रूप से मान्य है।"
                    : "Donations to Radiant India Foundation Charitable Trust are exempt from income tax under Section 80G(5)(vi) of the Income Tax Act, 1961. This official computer-generated receipt confirms the receipt of funds towards non-profit charitable initiatives."}
                </div>

                {/* Footer and Signatures */}
                <div className="pt-3 border-t border-rule flex items-end justify-between text-xs">
                  <div className="text-[10px] text-body/60">
                    <p className="font-semibold text-navy">{lang === "hi" ? "कंप्यूटर जनित आधिकारिक रसीद।" : "Computer-Generated Official Receipt."}</p>
                    <p className="font-mono mt-0.5">Checksum: {receiptModal.donation.reference}-RCPT-VALID</p>
                    <p>Radiant India Foundation • Darbhanga, Bihar</p>
                  </div>
                  <div className="text-center">
                    <div className="text-gold-dark italic font-serif text-base pb-1">
                      M. Faishal
                    </div>
                    <div className="w-32 border-b border-navy/60 mx-auto mb-1"></div>
                    <p className="text-[11px] font-bold text-navy">
                      {lang === "hi" ? "अधिकृत हस्ताक्षरकर्ता" : "Authorized Signatory"}
                    </p>
                    <p className="text-[9.5px] text-body/60">Radiant India Foundation</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DONOR SIGN OUT CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy/60 backdrop-blur-xs animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl border border-rule/80 text-center animate-scale-in">
            {/* Header Icon */}
            <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-100">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </div>

            <h3 className="mt-4 text-lg font-bold text-navy">
              {lang === "hi" ? "खाते से लॉग आउट करना चाहते हैं?" : "Sign out of your account?"}
            </h3>

            <p className="mt-2 text-xs sm:text-sm text-body leading-relaxed">
              {lang === "hi"
                ? "क्या आप वाकई लॉग आउट करना चाहते हैं? आप किसी भी समय अपने पंजीकृत ईमेल और ओटीपी द्वारा पुनः लॉग इन कर सकते हैं।"
                : "Are you sure you want to sign out? You can sign back in at any time with your email and OTP."}
            </p>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-rule hover:border-gold/50 bg-pearl hover:bg-cream text-xs font-semibold text-navy transition cursor-pointer"
              >
                {lang === "hi" ? "रद्द करें" : "Cancel"}
              </button>

              <button
                type="button"
                onClick={confirmLogout}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-semibold text-white shadow-sm transition cursor-pointer"
              >
                {lang === "hi" ? "हाँ, लॉग आउट करें" : "Yes, Sign Out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
