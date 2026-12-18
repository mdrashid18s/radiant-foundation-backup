/**
 * Enterprise NGO Platform — Shared API Client & OOP Service Layer
 * 50-Year Senior Architecture Standard:
 * - Single parameterized execution functions for maximum code reusability across Frontend & Backend
 * - Class-based encapsulation for each business section
 * - Robust error handling, typed request/response contracts, and token abstraction
 */

export interface AdminUser {
  id?: number;
  name: string;
  email: string;
  phone?: string | null;
  address?: string | null;
  designation?: string | null;
  bio?: string | null;
  role: string;
  last_login_at?: string | null;
  created_at?: string | null;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  user?: AdminUser;
  token?: string;
  summary?: {
    checked_count: number;
    confirmed_count: number;
    failed_count: number;
    still_pending_count: number;
    total_confirmed_amount: number;
  };
  status_changed?: boolean;
  dev_otp?: string;
  errors?: Record<string, string | string[]>;
  pagination?: {
    current_page: number;
    last_page: number;
    total: number;
    per_page: number;
  };
  meta?: { counts?: Record<string, number> };
}

/** A solved picture captcha. The public form endpoints refuse a request without one. */
export interface CaptchaAnswer {
  captcha_token: string;
  captcha_answer: string;
}

export interface EnquiryItem {
  id: number;
  type: 'general' | 'volunteer' | 'partner' | 'csr';
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: 'new' | 'reviewed' | 'in_progress' | 'resolved' | 'archived';
  admin_notes: string | null;
  ip_address: string | null;
  consent_given: boolean;
  resolved_by: number | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  resolver?: { id: number; name: string; email: string } | null;
}

export interface DonationItem {
  id: number;
  donor_id?: number;
  donor?: { id: number; name: string; email: string; phone?: string; pan_masked?: string | null; address?: string | null };
  reference: string;
  amount: number | string;
  currency?: string;
  designation: string;
  donor_name?: string;
  donor_email?: string;
  donor_phone?: string;
  name?: string;
  email?: string;
  phone?: string;
  wants_80g?: boolean;
  pan_masked?: string | null;
  donor_address?: string | null;
  address?: string | null;
  is_indian_citizen?: boolean;
  consent_updates?: boolean;
  payment_status?: string;
  status?: string;
  payment_method?: string;
  payment_mode?: string;
  transaction_id?: string | null;
  razorpay_payment_id?: string | null;
  receipt_number?: string | null;
  verified_by?: number | null;
  verified_at?: string | null;
  admin_notes?: string | null;
  created_at: string;
  verifier?: { id: number; name: string; email: string } | null;
}

export interface DonationTotals {
  verified_amount: number;
  pledged_amount: number;
  pending_amount?: number;
  failed_amount?: number;
  total_amount: number;
  total_80g_amount: number;
  total_count: number;
  verified_count: number;
  pledged_count: number;
  pending_count?: number;
  failed_count?: number;
}

export interface DashboardStats {
  verified_amount: number;
  pledged_amount: number;
  pending_amount?: number;
  total_donations: number;
  pending_donations?: number;
  failed_donations?: number;
  total_enquiries: number;
  new_enquiries: number;
  resolved_enquiries: number;
  active_programmes: number;
  districts_covered: number;
}

// ============================================================================
// CORE HTTP CLIENT CLASS
// ============================================================================
export class ApiClient {
  private baseUrl: string;
  private tokenProvider: () => string | null;

  constructor(options?: { baseUrl?: string; tokenProvider?: () => string | null }) {
    this.baseUrl = options?.baseUrl || (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001/api/v1');
    this.tokenProvider = options?.tokenProvider || (() => {
      if (typeof window !== 'undefined') {
        return localStorage.getItem('ngo_admin_token');
      }
      return null;
    });
  }

  public async request<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    const token = this.tokenProvider();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        return {
          success: false,
          message: data.message || `Request failed with status ${response.status}`,
          errors: data.errors,
          data: data,
        };
      }

      return data as ApiResponse<T>;
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Network connection error. Please verify the API server is active.';
      return {
        success: false,
        message: msg,
      };
    }
  }
}

// ============================================================================
// SECTION 1: ENQUIRY SERVICE CLASS (Unified Parameterized Method)
// ============================================================================
export class EnquiryService {
  constructor(private client: ApiClient) {}

  /**
   * Unified Enquiry Function: Handles all operations (public submit & admin list/manage)
   * simply by altering the input parameters.
   */
  public async handle(params: {
    action: 'submit' | 'list' | 'get' | 'update_status';
    payload?: Partial<CaptchaAnswer> & {
      type: string;
      name: string;
      email: string;
      phone?: string;
      message: string;
      consent?: boolean;
      website?: string;
    };
    filters?: {
      status?: string;
      type?: string;
      search?: string;
      page?: number;
      per_page?: number;
    };
    id?: number;
    statusUpdate?: {
      status: string;
      admin_notes?: string;
    };
  }): Promise<ApiResponse> {
    switch (params.action) {
      case 'submit':
        return this.client.request('/enquiries', {
          method: 'POST',
          body: JSON.stringify(params.payload),
        });

      case 'list': {
        const query = new URLSearchParams();
        if (params.filters?.status) query.set('status', params.filters.status);
        if (params.filters?.type) query.set('type', params.filters.type);
        if (params.filters?.search) query.set('search', params.filters.search);
        if (params.filters?.page) query.set('page', String(params.filters.page));
        if (params.filters?.per_page) query.set('per_page', String(params.filters.per_page));

        return this.client.request(`/enquiries?${query.toString()}`, {
          method: 'GET',
        });
      }

      case 'get':
        return this.client.request(`/enquiries/${params.id}`, {
          method: 'GET',
        });

      case 'update_status':
        return this.client.request(`/enquiries/${params.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify(params.statusUpdate),
        });

      default:
        throw new Error(`Unsupported action: ${(params as { action: string }).action}`);
    }
  }
}

// ============================================================================
// SECTION 2: DONATION SERVICE CLASS (Unified Parameterized Method)
// ============================================================================
export class DonationService {
  constructor(private client: ApiClient) {}

  /**
   * Unified Donation Function: Handles pledges, ledger listing, totals, and verification
   * through a single parameterized signature.
   */
  public async handle(params: {
    action: 'pledge' | 'list' | 'totals' | 'verify' | 'cashfree_order' | 'cashfree_verify' | 'sync_cashfree' | 'razorpay_order' | 'razorpay_verify' | 'payment_failed' | 'sync_razorpay' | 'sync_single';
    payload?: Partial<CaptchaAnswer> & {
      reference?: string;
      amount: number;
      designation: string;
      name: string;
      email: string;
      phone: string;
      wants80G?: boolean;
      pan?: string;
      address?: string;
      isIndianCitizen: boolean;
      consentUpdates?: boolean;
      website?: string;
    };
    filters?: {
      status?: string;
      designation?: string;
      search?: string;
      page?: number;
      per_page?: number;
    };
    id?: number;
    verifyData?: {
      transaction_id?: string;
      admin_notes?: string;
    };
    cashfreeData?: {
      reference?: string;
      order_id?: string;
    };
    razorpayData?: {
      reference: string;
      razorpay_payment_id: string;
      razorpay_order_id?: string;
      razorpay_signature?: string;
    };
    failureData?: {
      reference: string;
      error_code?: string;
      error_description?: string;
      error_source?: string;
      error_step?: string;
      error_reason?: string;
    };
    syncData?: {
      limit?: number;
    };
  }): Promise<ApiResponse> {
    switch (params.action) {
      case 'pledge':
        return this.client.request('/donations', {
          method: 'POST',
          body: JSON.stringify(params.payload),
        });

      case 'cashfree_order':
        return this.client.request('/donations/cashfree-order', {
          method: 'POST',
          body: JSON.stringify(params.payload),
        });

      case 'cashfree_verify':
        return this.client.request('/donations/cashfree-verify', {
          method: 'POST',
          body: JSON.stringify(params.cashfreeData),
        });

      case 'sync_cashfree':
        return this.client.request('/donations/sync-cashfree', {
          method: 'POST',
          body: JSON.stringify(params.syncData ?? {}),
        });

      case 'razorpay_order':
        return this.client.request('/donations/razorpay-order', {
          method: 'POST',
          body: JSON.stringify(params.payload),
        });

      case 'razorpay_verify':
        return this.client.request('/donations/razorpay-verify', {
          method: 'POST',
          body: JSON.stringify(params.razorpayData),
        });

      case 'payment_failed':
        return this.client.request('/donations/payment-failed', {
          method: 'POST',
          body: JSON.stringify(params.failureData),
        });

      case 'sync_razorpay':
        return this.client.request('/donations/sync-razorpay', {
          method: 'POST',
          body: JSON.stringify(params.syncData ?? {}),
        });

      case 'sync_single':
        return this.client.request(`/donations/${params.id}/sync-status`, {
          method: 'POST',
        });

      case 'list': {
        const query = new URLSearchParams();
        if (params.filters?.status) query.set('status', params.filters.status);
        if (params.filters?.designation) query.set('designation', params.filters.designation);
        if (params.filters?.search) query.set('search', params.filters.search);
        if (params.filters?.page) query.set('page', String(params.filters.page));
        if (params.filters?.per_page) query.set('per_page', String(params.filters.per_page));

        return this.client.request(`/donations?${query.toString()}`, {
          method: 'GET',
        });
      }

      case 'totals':
        return this.client.request('/donations/totals', {
          method: 'GET',
        });

      case 'verify':
        return this.client.request(`/donations/${params.id}/verify`, {
          method: 'PATCH',
          body: JSON.stringify(params.verifyData),
        });

      default:
        throw new Error(`Unsupported action: ${(params as { action: string }).action}`);
    }
  }
}

// ============================================================================
// SECTION 3: AUTHENTICATION SERVICE CLASS
// ============================================================================
export class AuthService {
  constructor(private client: ApiClient) {}

  public async handle(params: {
    action: 'login' | 'logout' | 'me' | 'update_profile' | 'change_password' | 'forgot_password' | 'reset_password';
    credentials?: { email: string; password: string };
    profilePayload?: {
      name: string;
      email: string;
      phone?: string;
      address?: string;
      designation?: string;
      bio?: string;
    };
    passwordPayload?: {
      current_password: string;
      new_password: string;
      new_password_confirmation: string;
    };
    forgotPayload?: { email: string };
    resetPayload?: { email: string; otp: string; password: string };
  }): Promise<ApiResponse> {
    switch (params.action) {
      case 'login':
        return this.client.request('/auth/login', {
          method: 'POST',
          body: JSON.stringify(params.credentials),
        });

      case 'logout':
        return this.client.request('/auth/logout', {
          method: 'POST',
        });

      case 'me':
        return this.client.request('/auth/me', {
          method: 'GET',
        });

      case 'update_profile':
        return this.client.request('/auth/profile', {
          method: 'PUT',
          body: JSON.stringify(params.profilePayload),
        });

      case 'change_password':
        return this.client.request('/auth/change-password', {
          method: 'POST',
          body: JSON.stringify(params.passwordPayload),
        });

      case 'forgot_password':
        return this.client.request('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify(params.forgotPayload),
        });

      case 'reset_password':
        return this.client.request('/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify(params.resetPayload),
        });

      default:
        throw new Error(`Unsupported action: ${(params as { action: string }).action}`);
    }
  }
}

// ============================================================================
// SECTION 4: DASHBOARD SERVICE CLASS
// ============================================================================
export class DashboardService {
  constructor(private client: ApiClient) {}

  public async handle(params: { action: 'overview' }): Promise<ApiResponse> {
    switch (params.action) {
      case 'overview':
        return this.client.request('/dashboard/overview', {
          method: 'GET',
        });

      default:
        throw new Error(`Unsupported action: ${(params as { action: string }).action}`);
    }
  }
}

// ============================================================================
// SECTION 5: DONOR IDENTITY & SELF-SERVICE PORTAL SERVICE
// ============================================================================
export interface DonorItem {
  id: number;
  name: string | null;
  email: string;
  phone: string | null;
  pan: string | null;
  pan_masked: string | null;
  address: string | null;
  created_at?: string;
}

export class DonorService {
  constructor(private client: ApiClient) {}

  public async checkEmail(email: string): Promise<ApiResponse<{ exists: boolean; donor?: DonorItem }>> {
    return this.client.request('/donors/check-email', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  public async sendWelcome(data: { email: string; name?: string; phone?: string }): Promise<ApiResponse<{ donor: DonorItem }>> {
    return this.client.request('/donors/send-welcome', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async sendOtp(data: { email: string; name?: string }): Promise<ApiResponse> {
    return this.client.request('/donors/send-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async verifyOtp(data: { email: string; otp: string }): Promise<ApiResponse<{ donor: DonorItem; donations: DonationItem[] }>> {
    return this.client.request('/donors/verify-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async getProfile(email: string): Promise<ApiResponse<{ donor: DonorItem; donations: DonationItem[] }>> {
    return this.client.request(`/donors/profile?email=${encodeURIComponent(email)}`, {
      method: 'GET',
    });
  }

  public async updateProfile(data: { email: string; name?: string; phone?: string; pan?: string; address?: string }): Promise<ApiResponse<{ donor: DonorItem; donations: DonationItem[] }>> {
    return this.client.request('/donors/profile', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}

export interface ActivityLogItem {
  id: number;
  session_id: string;
  user_type: string;
  donor_id: number | null;
  email: string | null;
  name: string | null;
  phone: string | null;
  page_url: string;
  page_title: string | null;
  referrer: string | null;
  event_category: string;
  event_action: string;
  event_label: string | null;
  event_data: Record<string, unknown> | null;
  step_number: number | null;
  status: 'success' | 'failed' | 'dropped_off' | 'warning' | 'info';
  error_message: string | null;
  ip_address: string | null;
  user_agent: string | null;
  device_type: string | null;
  created_at: string;
  donor?: { id: number; name: string; email: string; phone: string | null } | null;
}

export class ActivityService {
  constructor(private client: ApiClient) {}

  public async track(event: Partial<ActivityLogItem> | { events: Partial<ActivityLogItem>[] }): Promise<ApiResponse> {
    return this.client.request('/activity/track', {
      method: 'POST',
      body: JSON.stringify(event),
    });
  }

  public async getLogs(filters?: {
    session_id?: string;
    email?: string;
    event_category?: string;
    event_action?: string;
    status?: string;
    search?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
    per_page?: number;
  }): Promise<ApiResponse<ActivityLogItem[]>> {
    const query = new URLSearchParams();
    if (filters?.session_id) query.set('session_id', filters.session_id);
    if (filters?.email) query.set('email', filters.email);
    if (filters?.event_category) query.set('event_category', filters.event_category);
    if (filters?.event_action) query.set('event_action', filters.event_action);
    if (filters?.status) query.set('status', filters.status);
    if (filters?.search) query.set('search', filters.search);
    if (filters?.date_from) query.set('date_from', filters.date_from);
    if (filters?.date_to) query.set('date_to', filters.date_to);
    if (filters?.page) query.set('page', String(filters.page));
    if (filters?.per_page) query.set('per_page', String(filters.per_page));

    return this.client.request(`/activity/logs?${query.toString()}`, {
      method: 'GET',
    });
  }

  public async getFunnel(filters?: { date_from?: string; date_to?: string }): Promise<ApiResponse<{
    summary: {
      total_sessions: number;
      visited_donate: number;
      entered_email: number;
      opened_checkout: number;
      dismissed_checkout: number;
      failed_payment: number;
      successful_payment: number;
      conversion_rate: number;
      dropoff_rate: number;
    };
    recent_issues: ActivityLogItem[];
  }>> {
    const query = new URLSearchParams();
    if (filters?.date_from) query.set('date_from', filters.date_from);
    if (filters?.date_to) query.set('date_to', filters.date_to);

    return this.client.request(`/activity/funnel?${query.toString()}`, {
      method: 'GET',
    });
  }

  public async getSessionJourney(sessionId: string): Promise<ApiResponse<{
    session_id: string;
    timeline: ActivityLogItem[];
  }>> {
    return this.client.request(`/activity/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'GET',
    });
  }
}

export interface ProgramItem {
  id: number;
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  problem?: string | null;
  approach?: { title: string; text: string }[] | null;
  where_location?: string | null;
  since_year?: string | null;
  image?: string | null;
  image_alt?: string | null;
  gallery?: { src: string; alt: string }[] | null;
  facts?: { label: string; value: number; suffix?: string; prefix?: string }[] | null;
  gift_examples?: { amount: number; covers: string }[] | null;
  story?: { name: string; place: string; quote: string } | null;
  status: 'active' | 'inactive';
  sort_order: number;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

export class ProgramService {
  constructor(private client: ApiClient) {}

  public async handle(params: {
    action: 'list' | 'get' | 'create' | 'update' | 'update_status' | 'delete';
    id?: number;
    identifier?: string | number;
    payload?: Partial<ProgramItem>;
    filters?: {
      status?: string;
      search?: string;
    };
    status?: 'active' | 'inactive';
  }): Promise<ApiResponse<ProgramItem[] | ProgramItem>> {
    switch (params.action) {
      case 'list': {
        const query = new URLSearchParams();
        if (params.filters?.status) query.set('status', params.filters.status);
        if (params.filters?.search) query.set('search', params.filters.search);
        return this.client.request(`/admin/programs?${query.toString()}`, { method: 'GET' });
      }
      case 'get':
        return this.client.request(`/programs/${params.identifier || params.id}`, { method: 'GET' });
      case 'create':
        return this.client.request('/admin/programs', {
          method: 'POST',
          body: JSON.stringify(params.payload),
        });
      case 'update':
        return this.client.request(`/admin/programs/${params.id}`, {
          method: 'PUT',
          body: JSON.stringify(params.payload),
        });
      case 'update_status':
        return this.client.request(`/admin/programs/${params.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: params.status }),
        });
      case 'delete':
        return this.client.request(`/admin/programs/${params.id}`, {
          method: 'DELETE',
        });
    }
  }
}

export interface GiftPayItem {
  id: number;
  amount: number;
  covers: string;
  covers_hi?: string | null;
  programme_slug: string;
  status: 'active' | 'inactive';
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export class GiftPayService {
  constructor(private client: ApiClient) {}

  public async handle(params: {
    action: 'list' | 'create' | 'update' | 'update_status' | 'delete';
    id?: number;
    payload?: Partial<GiftPayItem>;
    filters?: {
      status?: string;
      search?: string;
    };
    status?: 'active' | 'inactive';
  }): Promise<ApiResponse<GiftPayItem[] | GiftPayItem>> {
    switch (params.action) {
      case 'list': {
        const query = new URLSearchParams();
        if (params.filters?.status) query.set('status', params.filters.status);
        if (params.filters?.search) query.set('search', params.filters.search);
        return this.client.request(`/admin/gift-pays?${query.toString()}`, { method: 'GET' });
      }
      case 'create':
        return this.client.request('/admin/gift-pays', {
          method: 'POST',
          body: JSON.stringify(params.payload),
        });
      case 'update':
        return this.client.request(`/admin/gift-pays/${params.id}`, {
          method: 'PUT',
          body: JSON.stringify(params.payload),
        });
      case 'update_status':
        return this.client.request(`/admin/gift-pays/${params.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: params.status }),
        });
      case 'delete':
        return this.client.request(`/admin/gift-pays/${params.id}`, {
          method: 'DELETE',
        });
    }
  }
}

export interface TrusteeSettingItem {
  name: string;
  name_hi?: string;
  role: string;
  role_hi?: string;
}

export interface SiteSettingsData {
  org_name: string;
  org_subtitle: string;
  legal_form: string;
  address: string;
  phone: string;
  email: string;
  pan: string;
  registration_no: string;
  section_12a: string;
  section_80g: string;
  darpan: string;
  csr1: string;
  bank_branch: string;
  authorized_signatory: string;
  signatory_title: string;
  trustees: TrusteeSettingItem[];
}

export interface TestimonialItem {
  id: number;
  name: string;
  name_hi?: string | null;
  role: string;
  role_hi?: string | null;
  quote: string;
  quote_hi?: string | null;
  status: 'active' | 'inactive';
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export class TestimonialService {
  constructor(private client: ApiClient) {}

  public async handle(params: {
    action: 'list' | 'create' | 'update' | 'update_status' | 'delete';
    id?: number;
    payload?: Partial<TestimonialItem>;
    filters?: {
      status?: string;
      search?: string;
    };
    status?: 'active' | 'inactive';
  }): Promise<ApiResponse<TestimonialItem[] | TestimonialItem>> {
    switch (params.action) {
      case 'list': {
        const query = new URLSearchParams();
        if (params.filters?.status) query.set('status', params.filters.status);
        if (params.filters?.search) query.set('search', params.filters.search);
        return this.client.request(`/admin/testimonials?${query.toString()}`, { method: 'GET' });
      }
      case 'create':
        return this.client.request('/admin/testimonials', {
          method: 'POST',
          body: JSON.stringify(params.payload),
        });
      case 'update':
        return this.client.request(`/admin/testimonials/${params.id}`, {
          method: 'PUT',
          body: JSON.stringify(params.payload),
        });
      case 'update_status':
        return this.client.request(`/admin/testimonials/${params.id}/status`, {
          method: 'PATCH',
          body: JSON.stringify({ status: params.status }),
        });
      case 'delete':
        return this.client.request(`/admin/testimonials/${params.id}`, {
          method: 'DELETE',
        });
    }
  }
}

export class SiteSettingService {
  constructor(private client: ApiClient) {}

  public async get(): Promise<ApiResponse<SiteSettingsData>> {
    return this.client.request('/admin/site-settings', { method: 'GET' });
  }

  public async update(payload: Partial<SiteSettingsData>): Promise<ApiResponse<SiteSettingsData>> {
    return this.client.request('/admin/site-settings', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }
}

// ============================================================================
// UNIFIED NGO PLATFORM SERVICE (Single Entry Point for Frontend and Backend)
// ============================================================================
export class NgoPlatform {
  public client: ApiClient;
  public enquiries: EnquiryService;
  public donations: DonationService;
  public auth: AuthService;
  public dashboard: DashboardService;
  public donors: DonorService;
  public activity: ActivityService;
  public programs: ProgramService;
  public giftPays: GiftPayService;
  public testimonials: TestimonialService;
  public siteSettings: SiteSettingService;

  constructor(options?: { baseUrl?: string; tokenProvider?: () => string | null }) {
    this.client = new ApiClient(options);
    this.enquiries = new EnquiryService(this.client);
    this.donations = new DonationService(this.client);
    this.auth = new AuthService(this.client);
    this.dashboard = new DashboardService(this.client);
    this.donors = new DonorService(this.client);
    this.activity = new ActivityService(this.client);
    this.programs = new ProgramService(this.client);
    this.giftPays = new GiftPayService(this.client);
    this.testimonials = new TestimonialService(this.client);
    this.siteSettings = new SiteSettingService(this.client);
  }

  /** A new captcha picture. Each one can be answered once. */
  public captcha(): Promise<ApiResponse<{ token: string; image: string }>> {
    return this.client.request('/captcha');
  }
}

// Singleton instances for universal consumption
export const ngoApi = new NgoPlatform();

