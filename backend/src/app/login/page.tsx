"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EmailField, FIELD_INPUT, FIELD_LABEL } from "@/components/EmailField";
import { ngoApi } from "@/lib/api-sdk";
import { emailError } from "@/lib/validation";

const PRIMARY_BUTTON =
  "inline-flex items-center justify-center rounded-lg bg-navy hover:bg-navy-2 text-white font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold";

export default function LoginPage() {
  const router = useRouter();

  // Login Form State
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  // Forgot Password Modal State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2>(1); // 1 = Enter Email, 2 = Enter OTP & New Password
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Auto-redirect if already authenticated with a valid Sanctum token
  useEffect(() => {
    const token = localStorage.getItem("ngo_admin_token");
    if (token) {
      ngoApi.auth.handle({ action: "me" }).then((res) => {
        if (res.success && res.user) {
          router.replace("/admin/donations");
        }
      });
    }
  }, [router]);

  // Resend OTP countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Calculate password strength score (0 to 4)
  function getPasswordStrength(pwd: string): { score: number; label: string; color: string } {
    if (!pwd) return { score: 0, label: "None", color: "bg-slate-200" };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;

    if (score <= 1) return { score: 1, label: "Weak", color: "bg-rose-500" };
    if (score === 2) return { score: 2, label: "Fair", color: "bg-amber-500" };
    if (score === 3) return { score: 3, label: "Good", color: "bg-blue-500" };
    return { score: 4, label: "Strong", color: "bg-emerald-500" };
  }

  const pwdStrength = getPasswordStrength(newPassword);

  // Handle Admin Login via Laravel Sanctum
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    const badEmail = emailError(email);
    if (badEmail) {
      setError(badEmail);
      return;
    }
    setLoading(true);

    try {
      const res = await ngoApi.auth.handle({
        action: "login",
        credentials: {
          email,
          password,
        },
      });

      if (res.success && res.token) {
        localStorage.setItem("ngo_admin_token", res.token);
        if (res.user) {
          localStorage.setItem("ngo_admin_user", JSON.stringify(res.user));
        }
        setSuccessMsg("Signed in. Opening the admin panel…");
        redirectTimerRef.current = setTimeout(() => {
          router.push("/admin/donations");
        }, 500);
      } else {
        setError(res.message || "Invalid credentials. Please verify your email and password.");
        setLoading(false);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not reach the server. Please check your connection and try again.");
      setLoading(false);
    }
  }

  // Handle Step 1: Send OTP to Email via SMTP
  async function handleSendResetOtp(e?: React.FormEvent) {
    e?.preventDefault();
    setForgotError(null);
    setForgotSuccess(null);

    const badEmail = emailError(forgotEmail);
    if (badEmail) {
      setForgotError(badEmail);
      return;
    }
    setForgotLoading(true);

    try {
      const res = await ngoApi.auth.handle({
        action: "forgot_password",
        forgotPayload: { email: forgotEmail },
      });

      if (res.success) {
        setForgotSuccess(res.message || `A 6-digit verification code has been dispatched to ${forgotEmail}.`);
        setForgotOtp(""); // Ensure OTP input is blank so user enters code from their email
        setResendCooldown(60);
        setForgotStep(2);
      } else {
        setForgotError(res.message || "Failed to send reset code. Please check the email address.");
      }
    } catch (err: unknown) {
      setForgotError(err instanceof Error ? err.message : "Network error while dispatching verification code.");
    } finally {
      setForgotLoading(false);
    }
  }

  // Handle Step 2: Verify OTP and Set New Password
  async function handleVerifyAndResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setForgotError(null);
    setForgotSuccess(null);

    if (newPassword.length < 6) {
      setForgotError("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setForgotError("Passwords do not match. Please verify your entry.");
      return;
    }

    setForgotLoading(true);

    try {
      const res = await ngoApi.auth.handle({
        action: "reset_password",
        resetPayload: {
          email: forgotEmail.trim(),
          otp: forgotOtp.trim(),
          password: newPassword,
        },
      });

      if (res.success) {
        setSuccessMsg("Password reset successfully! You can now sign in with your new password.");
        setEmail(forgotEmail.trim());
        setPassword(newPassword);
        setShowForgotModal(false);
        setForgotStep(1);
        setForgotOtp("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        setForgotError(res.message || "Invalid or expired verification code.");
      }
    } catch (err: unknown) {
      setForgotError(err instanceof Error ? err.message : "Network error while updating password.");
    } finally {
      setForgotLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-white selection:bg-gold-light selection:text-navy">
      {/* Brand panel: a strip on phones, the left third on laptops */}
      <aside className="bg-navy text-white px-6 py-5 sm:px-10 lg:w-[33%] lg:min-w-[400px] lg:max-w-[560px] lg:shrink-0 lg:p-14 flex flex-col lg:justify-between lg:gap-12">
        <div className="flex items-center gap-3">
          <span className="w-12 h-12 rounded-xl bg-white p-1 shrink-0">
            <img src="/logo.png" alt="" className="w-full h-full object-contain" />
          </span>
          <span className="text-[17px] font-bold tracking-tight">Radiant India Foundation</span>
        </div>

        <div className="hidden lg:block">
          <span className="block w-10 h-1 rounded-full bg-gold" aria-hidden="true"></span>
          <p className="mt-5 text-4xl font-bold leading-[1.2] tracking-tight text-balance">
            One place to run programmes, donors and volunteers.
          </p>
          <p className="mt-5 text-base leading-relaxed text-white/80">
            Authorised staff only. Every sign-in is logged.
          </p>
        </div>

        <p className="hidden lg:block text-xs leading-normal text-white/65">
          12A &amp; 80G registered · NITI Aayog Darpan: BR/2014/0000000
        </p>
      </aside>

      <main className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-[380px]">
          <h1 className="text-[28px] leading-tight font-bold text-navy">Welcome back</h1>
          <p className="mt-1.5 text-[15px] text-body">Sign in with your admin account</p>

          {successMsg && (
            <p role="status" className="mt-6 px-3.5 py-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
              {successMsg}
            </p>
          )}
          {error && (
            <p role="alert" className="mt-6 px-3.5 py-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
              {error}
            </p>
          )}

          <form className="mt-7 space-y-5" onSubmit={handleLogin}>
            <EmailField
              label="Email"
              value={email}
              onValueChange={setEmail}
              placeholder="admin@radiantindia.org"
            />

            <div>
              <div className="flex justify-between items-baseline">
                <label htmlFor="login-password" className={FIELD_LABEL}>
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotModal(true);
                    setForgotError(null);
                    setForgotSuccess(null);
                    setForgotStep(1);
                    setForgotEmail(email);
                  }}
                  className="text-[13px] font-medium text-gold-dark hover:text-navy hover:underline transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>

              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${FIELD_INPUT} border-slate-300 pr-11`}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-400 hover:text-navy cursor-pointer transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg aria-hidden="true" className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    </svg>
                  ) : (
                    <svg aria-hidden="true" className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className={`${PRIMARY_BUTTON} w-full h-[46px] text-[15px]`}>
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="mt-5 text-center text-[13px] text-slate-500">© 2026 Radiant India Foundation</p>
        </div>
      </main>

      {/* ========================================================================= */}
      {/* FORGOT PASSWORD MODAL (EMAIL OTP VERIFICATION SYSTEM)                     */}
      {/* ========================================================================= */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div
            className="bg-white rounded-2xl max-w-md w-full max-h-[calc(100dvh-2rem)] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-rule space-y-5 relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-gold-dark flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-bold text-navy text-lg">
                    Reset your password
                  </h3>
                  <p className="text-xs text-gold-dark font-medium">
                    {forgotStep === 1 ? "Step 1 of 2: get a code by email" : "Step 2 of 2: enter the code and a new password"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer text-xl leading-none"
                aria-label="Close"
              >
                &times;
              </button>
            </div>

            {/* Error in Modal */}
            {forgotError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                <svg className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1 font-medium">{forgotError}</div>
              </div>
            )}

            {/* Success in Modal */}
            {forgotSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2">
                <svg className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1 font-medium">{forgotSuccess}</div>
              </div>
            )}

            {/* STEP 1: Enter Email to Receive OTP */}
            {forgotStep === 1 ? (
              <form onSubmit={handleSendResetOtp} className="space-y-4">
                <p className="text-sm text-body leading-relaxed">
                  Enter your admin email. We will send a 6-digit code to it.
                </p>

                <EmailField
                  label="Email"
                  value={forgotEmail}
                  onValueChange={setForgotEmail}
                  placeholder="admin@radiantindia.org"
                />

                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className={`${PRIMARY_BUTTON} px-5 h-11 text-sm gap-2`}
                  >
                    {forgotLoading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Sending…</span>
                      </>
                    ) : (
                      <>
                        <span>Send code</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : (
              /* STEP 2: Enter OTP & Set New Password */
              <form onSubmit={handleVerifyAndResetPassword} className="space-y-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-500 block">Code sent to</span>
                    <span className="font-semibold text-slate-900">{forgotEmail}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setForgotStep(1)}
                    className="text-xs font-semibold text-gold-dark hover:underline cursor-pointer"
                  >
                    Change email
                  </button>
                </div>

                {/* 6-Digit OTP Input */}
                <div>
                  <div className="flex items-baseline justify-between">
                    <label htmlFor="reset-otp" className={FIELD_LABEL}>
                      6-digit code
                    </label>
                    {resendCooldown > 0 ? (
                      <span className="text-[11px] text-slate-400 font-mono">
                        Resend in {resendCooldown}s
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSendResetOtp()}
                        className="text-[11px] font-semibold text-gold-dark hover:underline cursor-pointer"
                      >
                        Resend code
                      </button>
                    )}
                  </div>

                  <input
                    id="reset-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    maxLength={6}
                    value={forgotOtp}
                    onChange={(e) => setForgotOtp(e.target.value.replace(/[^0-9]/g, ""))}
                    placeholder="• • • • • •"
                    className={`${FIELD_INPUT} border-slate-300 text-center text-xl! font-semibold tracking-[0.4em]`}
                  />
                  <p className="text-[10px] text-slate-500 mt-1 text-center">
                    Valid for 15 minutes. Check inbox &amp; spam folder.
                  </p>
                </div>

                {/* New Password */}
                <div>
                  <label htmlFor="reset-password" className={FIELD_LABEL}>
                    New password
                  </label>
                  <div className="relative">
                    <input
                      id="reset-password"
                      autoComplete="new-password"
                      type={showNewPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className={`${FIELD_INPUT} border-slate-300 pr-11`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      aria-label={showNewPassword ? "Hide password" : "Show password"}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showNewPassword ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>

                  {/* Password Strength Indicator */}
                  {newPassword && (
                    <div className="mt-1.5 space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-500">Strength:</span>
                        <span className="font-bold text-slate-700">{pwdStrength.label}</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full ${pwdStrength.color} transition-all duration-300`}
                          style={{ width: `${(pwdStrength.score / 4) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <div className="flex justify-between items-baseline">
                    <label htmlFor="reset-confirm" className={FIELD_LABEL}>
                      Confirm new password
                    </label>
                    {confirmPassword && (
                      <span className={`text-[10px] font-semibold ${confirmPassword === newPassword ? "text-emerald-600" : "text-rose-500"}`}>
                        {confirmPassword === newPassword ? "✓ Match" : "✕ Passwords differ"}
                      </span>
                    )}
                  </div>
                  <input
                    id="reset-confirm"
                    autoComplete="new-password"
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your new password"
                    className={`${FIELD_INPUT} border-slate-300`}
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setForgotStep(1)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    &larr; Back
                  </button>
                  <button
                    type="submit"
                    disabled={forgotLoading || !forgotOtp || !newPassword || newPassword !== confirmPassword}
                    className={`${PRIMARY_BUTTON} px-5 h-11 text-sm gap-2`}
                  >
                    {forgotLoading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Saving…</span>
                      </>
                    ) : (
                      <span>Save new password</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
