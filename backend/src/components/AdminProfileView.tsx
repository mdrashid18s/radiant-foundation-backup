"use client";

import { useEffect, useState } from "react";
import {
  ngoApi,
  type AdminUser,
  type SiteSettingsData,
} from "@/lib/api-sdk";
import { DEFAULT_SITE_SETTINGS } from "@/config/admin";

interface AdminProfileViewProps {
  adminUser: AdminUser | null;
  onProfileUpdated: (user: AdminUser) => void;
  onSiteSettingsUpdated?: (settings: SiteSettingsData) => void;
  onBack: () => void;
}

function getInitials(name?: string): string {
  if (!name) return "AD";
  return (
    name
      .trim()
      .split(/\s+/)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AD"
  );
}

export default function AdminProfileView({
  adminUser,
  onProfileUpdated,
  onSiteSettingsUpdated,
  onBack,
}: AdminProfileViewProps) {
  // Profile details form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [designation, setDesignation] = useState("");
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Organisation & Receipt details form state
  const [siteSettings, setSiteSettings] = useState<SiteSettingsData>(DEFAULT_SITE_SETTINGS);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsStatus, setSettingsStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    ngoApi.siteSettings
      .get()
      .then((res) => {
        if (mounted && res.success && res.data) {
          setSiteSettings(res.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingSettings(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  async function handleSaveSiteSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsStatus(null);

    if (!siteSettings.org_name.trim() || !siteSettings.pan.trim() || !siteSettings.registration_no.trim() || !siteSettings.section_12a.trim() || !siteSettings.section_80g.trim() || !siteSettings.authorized_signatory.trim() || !siteSettings.address.trim()) {
      setSettingsStatus({
        type: "error",
        text: "Please fill all required Organisation, PAN, 12A, 80G, Signatory and Address fields.",
      });
      return;
    }

    setSavingSettings(true);
    try {
      const { trustees: omittedTrustees, ...orgPayload } = siteSettings;
      void omittedTrustees;
      const res = await ngoApi.siteSettings.update(orgPayload);
      if (res.success && res.data) {
        setSiteSettings(res.data);
        onSiteSettingsUpdated?.(res.data);
        setSettingsStatus({
          type: "success",
          text: res.message || "Organisation & receipt details saved successfully.",
        });
      } else {
        const firstErr = res.errors ? Object.values(res.errors).flat()[0] : undefined;
        setSettingsStatus({
          type: "error",
          text: firstErr || res.message || "Unable to update organisation details.",
        });
      }
    } catch {
      setSettingsStatus({
        type: "error",
        text: "Failed to connect to API server. Please try again.",
      });
    } finally {
      setSavingSettings(false);
    }
  }

  // Change password form state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordStatus, setPasswordStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setName(adminUser?.name || "");
      setEmail(adminUser?.email || "");
      setPhone(adminUser?.phone || "");
      setDesignation(adminUser?.designation || "");
      setAddress(adminUser?.address || "");
      setBio(adminUser?.bio || "");
    }, 0);
    return () => clearTimeout(t);
  }, [adminUser]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileStatus(null);

    if (name.trim().length < 2) {
      setProfileStatus({ type: "error", text: "Please enter a valid full name." });
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setProfileStatus({ type: "error", text: "Please enter a valid email address." });
      return;
    }

    setSavingProfile(true);
    try {
      const res = await ngoApi.auth.handle({
        action: "update_profile",
        profilePayload: {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          designation: designation.trim(),
          address: address.trim(),
          bio: bio.trim(),
        },
      });

      if (res.success && res.user) {
        localStorage.setItem("ngo_admin_user", JSON.stringify(res.user));
        onProfileUpdated(res.user);
        setProfileStatus({
          type: "success",
          text: res.message || "Profile details updated successfully.",
        });
      } else {
        const firstErr = res.errors ? Object.values(res.errors).flat()[0] : undefined;
        setProfileStatus({
          type: "error",
          text: firstErr || res.message || "Unable to update profile details.",
        });
      }
    } catch {
      setProfileStatus({
        type: "error",
        text: "Failed to connect to API server. Please try again.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordStatus(null);

    if (!currentPassword) {
      setPasswordStatus({ type: "error", text: "Please enter your current password." });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordStatus({ type: "error", text: "New password must be at least 6 characters." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: "error", text: "New password and confirmation do not match." });
      return;
    }

    setChangingPassword(true);
    try {
      const res = await ngoApi.auth.handle({
        action: "change_password",
        passwordPayload: {
          current_password: currentPassword,
          new_password: newPassword,
          new_password_confirmation: confirmPassword,
        },
      });

      if (res.success) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordStatus({
          type: "success",
          text: res.message || "Password changed successfully.",
        });
      } else {
        const firstErr = res.errors ? Object.values(res.errors).flat()[0] : undefined;
        setPasswordStatus({
          type: "error",
          text: firstErr || res.message || "Unable to change password.",
        });
      }
    } catch {
      setPasswordStatus({
        type: "error",
        text: "Failed to connect to API server. Please try again.",
      });
    } finally {
      setChangingPassword(false);
    }
  }

  const roleLabel =
    adminUser?.role === "manager" ? "Manager" : "Admin";

  return (
    <div className="space-y-6 w-full">
      {/* Page Top Header Card */}
      <div className="rounded-2xl bg-[#0B1B3A] text-white p-6 sm:p-7 shadow-sm border border-slate-200/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white/10 border-2 border-gold/60 text-gold-light font-bold flex items-center justify-center text-lg sm:text-xl shrink-0">
            {getInitials(adminUser?.name || name)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-lg sm:text-xl font-bold text-white truncate">
                {adminUser?.name || "Admin"}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-gold/20 text-gold-light border border-gold/40">
                {adminUser?.designation || roleLabel}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 truncate mt-0.5">
              {adminUser?.email}
            </p>
            {adminUser?.last_login_at && (
              <p className="text-[11px] text-slate-400 mt-1">
                Last login:{" "}
                {new Date(adminUser.last_login_at).toLocaleString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onBack}
          className="w-full sm:w-auto self-start sm:self-center px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition cursor-pointer shrink-0 border border-white/15 text-center"
        >
          &larr; Back to Dashboard
        </button>
      </div>

      {/* Section 1: Personal Details */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-8 space-y-5"
      >
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-sm sm:text-base font-bold text-navy uppercase tracking-wider">
            My Profile &amp; Personal Details
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Update your name, email, phone number, designation, and address.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter full name"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@radiantfoundation.org"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Phone Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Designation / Title
            </label>
            <input
              type="text"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g. Managing Trustee"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Address
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, Village/City, District, State, PIN Code"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Personal Bio / Notes
            </label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Short bio or administrative responsibility note"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>
        </div>

        {profileStatus && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs border ${
              profileStatus.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            {profileStatus.text}
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={savingProfile}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#0B1B3A] hover:bg-[#12264D] text-white text-xs font-bold uppercase tracking-wider shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {savingProfile ? "Saving..." : "Save Profile Details"}
          </button>
        </div>
      </form>

      {/* Section 2: Organisation & Receipt Details */}
      <form
        onSubmit={handleSaveSiteSettings}
        className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-8 space-y-5"
      >
        <div className="border-b border-slate-100 pb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-navy uppercase tracking-wider">
              Organisation &amp; Receipt Details
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage official trust name, PAN, 12A/80G numbers, bank branch, and authorized signatory shown on donation receipts.
            </p>
          </div>
          {loadingSettings && (
            <span className="text-xs text-slate-400">Loading...</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Organisation Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={siteSettings.org_name}
              onChange={(e) => setSiteSettings((s) => ({ ...s, org_name: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Organisation Subtitle
            </label>
            <input
              type="text"
              value={siteSettings.org_subtitle}
              onChange={(e) => setSiteSettings((s) => ({ ...s, org_subtitle: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Legal Form
            </label>
            <input
              type="text"
              value={siteSettings.legal_form}
              onChange={(e) => setSiteSettings((s) => ({ ...s, legal_form: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Trust PAN Card Number <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              maxLength={20}
              value={siteSettings.pan}
              onChange={(e) => setSiteSettings((s) => ({ ...s, pan: e.target.value.toUpperCase() }))}
              placeholder="AAATR0000K"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono uppercase text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Section 12A Registration <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={siteSettings.section_12a}
              onChange={(e) => setSiteSettings((s) => ({ ...s, section_12a: e.target.value.toUpperCase() }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono uppercase text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Section 80G Approval <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={siteSettings.section_80g}
              onChange={(e) => setSiteSettings((s) => ({ ...s, section_80g: e.target.value.toUpperCase() }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono uppercase text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Trust Registration No. <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={siteSettings.registration_no}
              onChange={(e) => setSiteSettings((s) => ({ ...s, registration_no: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              NITI Darpan ID
            </label>
            <input
              type="text"
              value={siteSettings.darpan}
              onChange={(e) => setSiteSettings((s) => ({ ...s, darpan: e.target.value.toUpperCase() }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono uppercase text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              CSR-1 Number
            </label>
            <input
              type="text"
              value={siteSettings.csr1}
              onChange={(e) => setSiteSettings((s) => ({ ...s, csr1: e.target.value.toUpperCase() }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono uppercase text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Authorized Signatory Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={siteSettings.authorized_signatory}
              onChange={(e) => setSiteSettings((s) => ({ ...s, authorized_signatory: e.target.value }))}
              placeholder="e.g. M. Faishal"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Signatory Title
            </label>
            <input
              type="text"
              value={siteSettings.signatory_title}
              onChange={(e) => setSiteSettings((s) => ({ ...s, signatory_title: e.target.value }))}
              placeholder="Authorized Signatory"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Bank Branch
            </label>
            <input
              type="text"
              value={siteSettings.bank_branch}
              onChange={(e) => setSiteSettings((s) => ({ ...s, bank_branch: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Registered Office Address (on Receipt) <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={siteSettings.address}
              onChange={(e) => setSiteSettings((s) => ({ ...s, address: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>
        </div>

        {settingsStatus && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs border ${
              settingsStatus.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            {settingsStatus.text}
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={savingSettings || loadingSettings}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#0B1B3A] hover:bg-[#12264D] text-white text-xs font-bold uppercase tracking-wider shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {savingSettings ? "Saving..." : "Save Organisation Details"}
          </button>
        </div>
      </form>

      {/* Section 3: Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-navy uppercase tracking-wider">
              Change Password
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verify your current password first to set a new login password.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="text-xs font-semibold text-gold-dark hover:underline cursor-pointer shrink-0"
          >
            {showPasswords ? "Hide Passwords" : "Show Passwords"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Current Password *
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              New Password *
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Min. 6 characters"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Confirm Password *
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-navy focus:border-gold focus:outline-none focus:ring-2 focus:ring-gold/25"
            />
          </div>
        </div>

        {passwordStatus && (
          <div
            className={`rounded-xl px-4 py-2.5 text-xs border ${
              passwordStatus.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            {passwordStatus.text}
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={changingPassword}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gold hover:bg-gold-dark text-navy hover:text-white text-xs font-bold uppercase tracking-wider shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {changingPassword ? "Updating..." : "Update Password"}
          </button>
        </div>
      </form>
    </div>
  );
}
