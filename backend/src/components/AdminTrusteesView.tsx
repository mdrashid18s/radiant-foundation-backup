"use client";

import { useState } from "react";
import {
  ngoApi,
  type SiteSettingsData,
  type TrusteeSettingItem,
} from "@/lib/api-sdk";
import { ADMIN_CONFIG, DEFAULT_SITE_SETTINGS } from "@/config/admin";
import { translateEnglishToHindi, transliterateToHindi } from "@/lib/transliterate";
import { Skeleton } from "@/components/Skeleton";

function getInitials(value: string) {
  const clean = value
    .replace(/^(Dr|Mr|Mrs|Ms|Md|Mohd|Prof)\.?\s+/i, "")
    .trim();
  if (!clean) return "TR";
  return clean
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function AdminTrusteesView({
  siteSettings,
  loading,
  onTrusteesUpdated,
}: {
  siteSettings: SiteSettingsData | null;
  loading: boolean;
  onTrusteesUpdated: (updated: SiteSettingsData) => void;
}) {
  const trustees = siteSettings?.trustees ?? DEFAULT_SITE_SETTINGS.trustees;

  const [banner, setBanner] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [formData, setFormData] = useState<TrusteeSettingItem>({
    name: "",
    name_hi: "",
    role: "Member",
    role_hi: "सदस्य",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [deletingIndex, setDeletingIndex] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  function openAdd() {
    setEditIndex(null);
    setFormData({
      name: "",
      name_hi: "",
      role: "Member",
      role_hi: "सदस्य",
    });
    setErrors({});
    setIsModalOpen(true);
  }

  function openEdit(item: TrusteeSettingItem, index: number) {
    setEditIndex(index);
    setFormData({
      name: item.name,
      name_hi: item.name_hi || "",
      role: item.role,
      role_hi: item.role_hi || "",
    });
    setErrors({});
    setIsModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!formData.name.trim()) errs.name = "Trustee name is required";
    if (!formData.role.trim()) errs.role = "Role / designation is required";

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const cleanEntry: TrusteeSettingItem = {
      name: formData.name.trim(),
      name_hi: (formData.name_hi || "").trim(),
      role: formData.role.trim(),
      role_hi: (formData.role_hi || "").trim(),
    };

    const nextTrustees =
      editIndex === null
        ? [...trustees, cleanEntry]
        : trustees.map((t, idx) => (idx === editIndex ? cleanEntry : t));

    setSaving(true);
    try {
      const res = await ngoApi.siteSettings.update({ trustees: nextTrustees });
      if (res.success && res.data) {
        onTrusteesUpdated(res.data);
        setIsModalOpen(false);
        setBanner({
          type: "success",
          message:
            editIndex === null
              ? `Trustee "${cleanEntry.name}" added to Board of Trustees.`
              : `Trustee "${cleanEntry.name}" updated successfully.`,
        });
        setTimeout(() => setBanner(null), 4000);
      } else {
        setErrors({ form: res.message || "Failed to save trustee details." });
      }
    } catch {
      setErrors({ form: "Unable to connect to API server. Please try again." });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (deletingIndex === null || trustees.length <= 1) return;
    const removedName = trustees[deletingIndex]?.name || "Trustee";
    const nextTrustees = trustees.filter((_, i) => i !== deletingIndex);

    setDeleting(true);
    try {
      const res = await ngoApi.siteSettings.update({ trustees: nextTrustees });
      if (res.success && res.data) {
        onTrusteesUpdated(res.data);
        setDeletingIndex(null);
        setBanner({
          type: "success",
          message: `Trustee "${removedName}" removed from Board of Trustees.`,
        });
        setTimeout(() => setBanner(null), 4000);
      } else {
        setBanner({ type: "error", message: res.message || "Failed to remove trustee." });
      }
    } catch {
      setBanner({ type: "error", message: "Network error while removing trustee." });
    } finally {
      setDeleting(false);
    }
  }

  const q = search.trim().toLowerCase();
  const visibleTrustees = trustees
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.name_hi && item.name_hi.toLowerCase().includes(q)) ||
        item.role.toLowerCase().includes(q) ||
        (item.role_hi && item.role_hi.toLowerCase().includes(q))
      );
    });

  return (
    <div className="space-y-6">
      {banner && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between shadow-xs ${
            banner.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          <div className="flex items-center space-x-2">
            <span>{banner.type === "success" ? "✓" : "⚠️"}</span>
            <span className="font-medium">{banner.message}</span>
          </div>
          <button
            onClick={() => setBanner(null)}
            className="text-slate-400 hover:text-slate-700 text-sm font-bold cursor-pointer"
          >
            &times;
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-2xl border border-rule p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-navy">Board of Trustees</h2>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-cream text-gold-dark border border-gold/30">
              {trustees.length} Members
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
            Add, edit, or manage the Board of Trustees displayed on the About page and trust governance records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openAdd}
            className="px-4 py-2.5 rounded-xl bg-gold hover:bg-gold-dark text-navy text-xs font-bold shadow-xs hover:shadow transition cursor-pointer flex items-center space-x-2 active:scale-95"
          >
            <span className="text-sm">+</span>
            <span>Add Trustee</span>
          </button>

          <a
            href={`${ADMIN_CONFIG.publicSiteUrl}/about`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl bg-navy hover:bg-navy-2 text-white text-xs font-semibold shadow-xs transition flex items-center space-x-1.5"
          >
            <span>View About Page</span>
            <span>↗</span>
          </a>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs font-semibold text-slate-600">
          Showing {visibleTrustees.length} of {trustees.length} trustees
        </span>

        <div className="relative w-full sm:w-72">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search trustee name or role..."
            className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-navy"
          />
          <span className="absolute left-2.5 top-1.5 text-slate-400 text-xs">🔍</span>
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2 top-1 text-slate-400 hover:text-slate-600 text-sm cursor-pointer"
            >
              &times;
            </button>
          )}
        </div>
      </div>

      {/* Trustees Cards Grid */}
      {loading && !siteSettings ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : visibleTrustees.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-12 text-center shadow-xs">
          <h3 className="text-base font-bold text-navy">No Trustees Found</h3>
          <p className="text-xs text-slate-500 mt-1">
            {search ? `No trustee matching "${search}".` : "Click below to add a trustee."}
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-4 px-4 py-2 rounded-xl bg-navy text-white text-xs font-semibold shadow-xs hover:bg-navy-2 transition cursor-pointer"
          >
            + Add Trustee
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {visibleTrustees.map(({ item, idx }) => (
            <div
              key={`${item.name}-${idx}`}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-all min-w-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-[#0B1B3A] text-gold-light font-bold flex items-center justify-center text-sm shrink-0 border border-gold/40 shadow-xs">
                    {getInitials(item.name)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-bold text-navy truncate">
                      {item.name}
                    </h3>
                    {item.name_hi && (
                      <p className="text-xs text-slate-500 truncate mt-0.5">{item.name_hi}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(item, idx)}
                    className="w-7 h-7 rounded-lg border border-slate-200 hover:border-navy text-slate-600 hover:text-navy flex items-center justify-center transition cursor-pointer bg-white text-xs"
                    title="Edit Trustee"
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingIndex(idx)}
                    disabled={trustees.length <= 1}
                    className="w-7 h-7 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 flex items-center justify-center transition cursor-pointer bg-white text-xs disabled:opacity-35 disabled:cursor-not-allowed"
                    title={trustees.length <= 1 ? "At least one trustee is required" : "Delete Trustee"}
                  >
                    🗑
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-cream text-gold-dark border border-gold/30">
                  <span>{item.role}</span>
                  {item.role_hi && <span className="text-slate-500 font-medium">({item.role_hi})</span>}
                </span>
                <span className="text-[10px] font-mono text-slate-400">#{idx + 1}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Trustee Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setIsModalOpen(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-2xl border border-slate-200/90 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-navy">
                {editIndex === null ? "Add New Trustee" : "Edit Trustee"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={saving}
                className="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center text-sm font-bold transition cursor-pointer"
              >
                &times;
              </button>
            </div>

            {errors.form && (
              <div className="p-3 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs">
                {errors.form}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Trustee Name (English) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData((f) => ({ ...f, name: e.target.value }))}
                    onKeyDown={async (e) => {
                      if (e.key === "Enter" && !formData.name_hi?.trim() && formData.name.trim()) {
                        e.preventDefault();
                        const hi = await transliterateToHindi(formData.name);
                        if (hi) setFormData((f) => (f.name_hi?.trim() ? f : { ...f, name_hi: hi }));
                      }
                    }}
                    onBlur={async () => {
                      if (!formData.name_hi?.trim() && formData.name.trim()) {
                        const hi = await transliterateToHindi(formData.name);
                        if (hi) setFormData((f) => (f.name_hi?.trim() ? f : { ...f, name_hi: hi }));
                      }
                    }}
                    placeholder="e.g. Md Ragbar Bedar"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-hidden focus:border-navy"
                  />
                  {errors.name && <p className="text-[11px] text-rose-600 mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Trustee Name (Hindi — optional)
                  </label>
                  <input
                    type="text"
                    value={formData.name_hi || ""}
                    onChange={(e) => setFormData((f) => ({ ...f, name_hi: e.target.value }))}
                    placeholder="e.g. मो. रगबर बेदार"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-hidden focus:border-navy"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Role / Designation (English) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.role}
                    onChange={(e) => setFormData((f) => ({ ...f, role: e.target.value }))}
                    onKeyDown={async (e) => {
                      if (e.key === "Enter" && !formData.role_hi?.trim() && formData.role.trim()) {
                        e.preventDefault();
                        const hi = await translateEnglishToHindi(formData.role);
                        if (hi) setFormData((f) => (f.role_hi?.trim() ? f : { ...f, role_hi: hi }));
                      }
                    }}
                    onBlur={async () => {
                      if (!formData.role_hi?.trim() && formData.role.trim()) {
                        const hi = await translateEnglishToHindi(formData.role);
                        if (hi) setFormData((f) => (f.role_hi?.trim() ? f : { ...f, role_hi: hi }));
                      }
                    }}
                    placeholder="e.g. Chairman / President / Member"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-hidden focus:border-navy"
                  />
                  {errors.role && <p className="text-[11px] text-rose-600 mt-1">{errors.role}</p>}
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy mb-1">
                    Role (Hindi — optional)
                  </label>
                  <input
                    type="text"
                    value={formData.role_hi || ""}
                    onChange={(e) => setFormData((f) => ({ ...f, role_hi: e.target.value }))}
                    placeholder="e.g. चेयरमैन / अध्यक्ष / सदस्य"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 bg-white focus:outline-hidden focus:border-navy"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-navy hover:bg-navy-2 text-white text-xs font-semibold shadow-xs transition cursor-pointer flex items-center gap-2 disabled:opacity-60"
                >
                  {saving && <span className="animate-spin">↻</span>}
                  <span>{editIndex === null ? "Add Trustee" : "Save Changes"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200/90 space-y-4 text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center text-2xl shadow-xs">
              🗑
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900 tracking-tight">Remove Trustee?</h3>
              <p className="text-xs text-slate-500 leading-relaxed px-2">
                Are you sure you want to remove{" "}
                <strong className="text-navy">{trustees[deletingIndex]?.name}</strong> from the Board of Trustees?
              </p>
            </div>
            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingIndex(null)}
                disabled={deleting}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-xs hover:shadow transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                {deleting && <span className="animate-spin">↻</span>}
                <span>Yes, Remove</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
