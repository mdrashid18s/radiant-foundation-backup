"use client";

import { type ActivityLogItem } from "@/lib/api-sdk";

const SESSION_KEY = "ngo_session_id";
const USER_KEY = "ngo_tracker_user";

export class ActivityTracker {
  private static instance: ActivityTracker;
  private sessionId: string = "";
  private currentStep: number = 0;

  private constructor() {
    if (typeof window !== "undefined") {
      this.sessionId = this.getOrCreateSessionId();
    }
  }

  public static getInstance(): ActivityTracker {
    if (!ActivityTracker.instance) {
      ActivityTracker.instance = new ActivityTracker();
    }
    return ActivityTracker.instance;
  }

  public getSessionId(): string {
    if (!this.sessionId && typeof window !== "undefined") {
      this.sessionId = this.getOrCreateSessionId();
    }
    return this.sessionId;
  }

  private getOrCreateSessionId(): string {
    try {
      let id = sessionStorage.getItem(SESSION_KEY);
      if (!id) {
        id = localStorage.getItem(SESSION_KEY);
      }
      if (!id) {
        id = "sess_" + Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 9);
        sessionStorage.setItem(SESSION_KEY, id);
        localStorage.setItem(SESSION_KEY, id);
      }
      return id;
    } catch {
      return "sess_" + Date.now().toString(36);
    }
  }

  private getUserContext(): { email?: string; name?: string; phone?: string; donor_id?: number } {
    if (typeof window === "undefined") return {};
    try {
      // 1. Check logged-in donor
      const rawDonor = localStorage.getItem("ngo_donor");
      if (rawDonor) {
        const d = JSON.parse(rawDonor);
        if (d && (d.email || d.name)) {
          return { email: d.email, name: d.name, phone: d.phone, donor_id: d.id };
        }
      }
      // 2. Check transient tracking user
      const rawUser = sessionStorage.getItem(USER_KEY);
      if (rawUser) {
        return JSON.parse(rawUser);
      }
    } catch {}
    return {};
  }

  public identify(user: { email?: string; name?: string; phone?: string }) {
    if (typeof window === "undefined") return;
    try {
      const cur = this.getUserContext();
      const updated = { ...cur, ...user };
      sessionStorage.setItem(USER_KEY, JSON.stringify(updated));
    } catch {}
  }

  public async track(params: {
    event_category: string;
    event_action: string;
    event_label?: string;
    event_data?: Record<string, unknown>;
    status?: "success" | "failed" | "dropped_off" | "warning" | "info";
    error_message?: string;
    step_number?: number;
  }) {
    if (typeof window === "undefined") return;

    this.currentStep = params.step_number ?? (this.currentStep + 1);
    const user = this.getUserContext();
    const sessionId = this.getSessionId();

    const payload: Partial<ActivityLogItem> = {
      session_id: sessionId,
      page_url: window.location.pathname + window.location.search,
      page_title: document.title || "Radiant India Foundation",
      referrer: document.referrer || undefined,
      user_type: user.donor_id ? "donor" : user.email ? "identified_guest" : "guest",
      donor_id: user.donor_id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      event_category: params.event_category,
      event_action: params.event_action,
      event_label: params.event_label,
      event_data: params.event_data,
      step_number: this.currentStep,
      status: params.status || "info",
      error_message: params.error_message,
      device_type: window.innerWidth < 768 ? "mobile" : window.innerWidth < 1024 ? "tablet" : "desktop",
    };

    // Fire-and-forget beacon or non-blocking request
    try {
      const apiEndpoint = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8001/api/v1") + "/activity/track";
      
      // Use sendBeacon if available for guaranteed transmission on tab close/unload
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
        navigator.sendBeacon(apiEndpoint, blob);
        return;
      }

      // Fallback to fetch with keepalive
      fetch(apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Non-blocking catch
    }
  }

  // Quick Tracking Methods
  public pageView(pageTitle?: string) {
    this.track({
      event_category: "navigation",
      event_action: "page_view",
      event_label: pageTitle || (typeof document !== "undefined" ? document.title : "Page View"),
      status: "info",
    });
  }

  public funnelStep(
    action: string,
    label: string,
    step: number,
    data?: Record<string, unknown>,
    status: "success" | "failed" | "dropped_off" | "warning" | "info" = "info",
    error?: string
  ) {
    this.track({
      event_category: "donation_funnel",
      event_action: action,
      event_label: label,
      step_number: step,
      event_data: data,
      status: status,
      error_message: error,
    });
  }

  public dropOff(
    action: string,
    label: string,
    reason: string,
    data?: Record<string, unknown>
  ) {
    this.track({
      event_category: "dropoff",
      event_action: action,
      event_label: label,
      status: "dropped_off",
      error_message: reason,
      event_data: data,
    });
  }
}

export const tracker = ActivityTracker.getInstance();
