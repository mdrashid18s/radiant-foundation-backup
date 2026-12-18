"use client";

import { useEffect, useState } from "react";
import { site } from "@/config/site";
import { ngoApi, type SiteSettingsData } from "@/lib/api-sdk";

export const defaultSiteSettings: SiteSettingsData = {
  org_name: "Radiant India Foundation",
  org_subtitle: "Charitable Trust & Welfare Society",
  legal_form: site.registration.legalForm,
  address: site.contact.address.join(", "),
  phone: site.contact.phone,
  email: site.contact.email,
  pan: site.registration.pan,
  registration_no: site.registration.registrationNo,
  section_12a: site.registration.section12A,
  section_80g: site.registration.section80G,
  darpan: site.registration.darpan,
  csr1: site.registration.csr1,
  bank_branch: "SBI Darbhanga Main Branch",
  authorized_signatory: "M. Faishal",
  signatory_title: "Authorized Signatory",
  trustees: site.trustees.map((t) => ({
    name: t.name,
    name_hi: t.nameHi,
    role: t.role,
    role_hi: t.roleHi,
  })),
};

const STORAGE_KEY = "ngo_site_settings_v1";
const UPDATE_EVENT = "ngo_site_settings_updated";

let cachedSettings: SiteSettingsData | null = null;
let inflightPromise: Promise<SiteSettingsData> | null = null;

function mergeSettings(raw: Partial<SiteSettingsData> | null | undefined): SiteSettingsData {
  if (!raw || typeof raw !== "object") return defaultSiteSettings;
  const trustees = Array.isArray(raw.trustees) && raw.trustees.length > 0
    ? raw.trustees
    : defaultSiteSettings.trustees;

  return {
    org_name: raw.org_name || defaultSiteSettings.org_name,
    org_subtitle: raw.org_subtitle || defaultSiteSettings.org_subtitle,
    legal_form: raw.legal_form || defaultSiteSettings.legal_form,
    address: raw.address || defaultSiteSettings.address,
    phone: raw.phone || defaultSiteSettings.phone,
    email: raw.email || defaultSiteSettings.email,
    pan: raw.pan || defaultSiteSettings.pan,
    registration_no: raw.registration_no || defaultSiteSettings.registration_no,
    section_12a: raw.section_12a || defaultSiteSettings.section_12a,
    section_80g: raw.section_80g || defaultSiteSettings.section_80g,
    darpan: raw.darpan || defaultSiteSettings.darpan,
    csr1: raw.csr1 || defaultSiteSettings.csr1,
    bank_branch: raw.bank_branch || defaultSiteSettings.bank_branch,
    authorized_signatory: raw.authorized_signatory || defaultSiteSettings.authorized_signatory,
    signatory_title: raw.signatory_title || defaultSiteSettings.signatory_title,
    trustees,
  };
}

/** Synchronous reader for non-React callers like `printReceipt()`. */
export function getSiteSettingsSync(): SiteSettingsData {
  if (cachedSettings) return cachedSettings;
  if (typeof window !== "undefined") {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        cachedSettings = mergeSettings(JSON.parse(stored));
        return cachedSettings;
      }
    } catch {
      // ignore invalid JSON
    }
  }
  return defaultSiteSettings;
}

/** Fetch live organisation, PAN, 12A/80G, signatory & trustee settings from Laravel API. */
export async function fetchSiteSettings(force = false): Promise<SiteSettingsData> {
  if (!force && inflightPromise) return inflightPromise;

  inflightPromise = ngoApi.siteSettings
    .getPublic()
    .then((res) => {
      if (res.success && res.data) {
        const merged = mergeSettings(res.data);
        cachedSettings = merged;
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          } catch {
            // ignore storage quota
          }
          window.dispatchEvent(new Event(UPDATE_EVENT));
        }
        return merged;
      }
      return getSiteSettingsSync();
    })
    .catch(() => getSiteSettingsSync())
    .finally(() => {
      inflightPromise = null;
    });

  return inflightPromise;
}

/** React hook keeping components synced with live Receipt & Trustee settings. */
export function useSiteSettings(): SiteSettingsData {
  const [settings, setSettings] = useState<SiteSettingsData>(() => getSiteSettingsSync());

  useEffect(() => {
    let mounted = true;

    const handleUpdate = () => {
      if (mounted) setSettings(getSiteSettingsSync());
    };
    window.addEventListener(UPDATE_EVENT, handleUpdate);

    fetchSiteSettings().then((live) => {
      if (mounted) setSettings(live);
    });

    return () => {
      mounted = false;
      window.removeEventListener(UPDATE_EVENT, handleUpdate);
    };
  }, []);

  return settings;
}
