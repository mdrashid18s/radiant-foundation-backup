# Enterprise NGO Platform — Architecture & Security Blueprint (50-Year Industry Standard)

> **Mandatory Rule for All Future Prompts & Sessions**: Every code addition, refactoring, API endpoint, database modification, and UI screen MUST strictly adhere to this architectural specification. Treat this document as the system's foundational constitution.

---

## 1. High-Level System Architecture

The system is organized into a clean 3-tier decoupled enterprise structure:

```
c:\xampp\htdocs\ngo_extracted/
├── apis/            # Core Business Logic & Security Engine (Laravel 11 + Sanctum)
├── backend/         # Administrative Command Center (Next.js 16 + TypeScript + Tailwind)
├── frontend/        # High-Conversion Public Portal (Next.js 16 + TypeScript + Tailwind)
├── ngo.sql          # Production Database Schema & Seed Data (MySQL / phpMyAdmin)
└── PROJECT_GUIDELINES.md # Architectural Blueprint & Operational Rulebook
```

| Tier | Technology | Purpose | Port / URL |
| :--- | :--- | :--- | :--- |
| **Public Frontend** | Next.js 16 (App Router), Tailwind CSS v4, TypeScript | Public visitor facing portal: programmes, impact, donation forms, enquiry forms. | `http://localhost:3000` |
| **Admin Backend** | Next.js 16 (App Router), Tailwind CSS v4, TypeScript | Executive dashboard: Inquiry review & Amount (Donations) tracking with exact visual theme match. | `http://localhost:3001` |
| **Logic & APIs** | Laravel 11, Sanctum, Eloquent ORM, PHP 8.2 | Authentication, data validation, audit logging, rate limiting, secure storage, security headers. | `http://localhost:8000` |
| **Database** | MySQL (InnoDB, utf8mb4) via phpMyAdmin (`ngo`) | High-speed normalized relational database with foreign keys & compound indexes. | `localhost:3306` (`ngo`) |

---

## 2. Shared Code Reusability & OOP Class Standards

### 2.1 The Single-Function Parameterized Pattern
Per the core mandate, **Frontend and Backend must NOT duplicate API client functions**. Instead, a unified, strongly-typed Object-Oriented Service layer is used:
- Identical method signatures for data operations (`list`, `find`, `create`, `updateStatus`, `export`).
- Parameterized options determine context (e.g., `role: 'admin' | 'public'`, `filters: { status, search, page }`, `authToken?: string`).

```typescript
// Shared SDK Pattern (Class-based):
export class NgoApiService {
  constructor(private config: { baseUrl: string; tokenProvider?: () => string | null }) {}

  // Single parameterized method used by both frontend (public submit) and admin backend (list/filter)
  async enquiries(params: {
    action: 'submit' | 'list' | 'update_status' | 'get';
    payload?: EnquiryPayload;
    filters?: EnquiryFilters;
    id?: number;
  }): Promise<ApiResponse<any>> { ... }

  async donations(params: {
    action: 'pledge' | 'list' | 'totals' | 'verify';
    payload?: DonationPayload;
    filters?: DonationFilters;
    id?: number;
  }): Promise<ApiResponse<any>> { ... }
}
```

### 2.2 Class-Based Section Architecture
Every functional domain has a dedicated Class containing its operations:
1. `AuthService`: Sanctum token lifecycle, credentials verification, secure session revocation.
2. `EnquiryService`: Validation, bot honeypot verification, status workflows (`new` -> `reviewed` -> `resolved`).
3. `DonationService`: Currency formatting, PAN masking, 80G eligibility, ledger calculation, payment status tracking.
4. `AuditService`: Administrative traceability, IP and user-agent logging.

---

## 3. Database Architecture & 50-Year Optimization Standards

### 3.1 phpMyAdmin Setup
- **Database Name**: `ngo`
- **Charset & Collation**: `utf8mb4_unicode_ci` (full emoji support, 4-byte UTF-8, zero SQL truncation vulnerabilities).
- **Engine**: `InnoDB` with `ROW_FORMAT=DYNAMIC`.

### 3.2 Relational Integrity & Strict Foreign Keys
- `enquiries.resolved_by` ➔ `users.id` (`ON DELETE SET NULL ON UPDATE CASCADE`)
- `donations.verified_by` ➔ `users.id` (`ON DELETE SET NULL ON UPDATE CASCADE`)
- `a`audit_logs`.user_id` ➔ `users.id` (`ON DELETE SET NULL ON UPDATE CASCADE`)

### 3.3 High-Performance B-Tree Indexing Strategy
To guarantee sub-millisecond query responses under millions of rows:
1. **Compound Filtering Indexes**:
   - `idx_enquiries_status_created` (`status`, `created_at` DESC) — Instant dashboard sorting by active status.
   - `idx_donations_status_created` (`payment_status`, `created_at` DESC) — Immediate calculation of verified donation aggregates.
   - `idx_donations_designation_status` (`designation`, `payment_status`) — Instant breakdown by cause.
2. **Selective Single-Column Indexes**:
   - `donations.reference` (UNIQUE) — O(1) hash lookup for receipt verification.
   - `users.email` (UNIQUE) — Zero-latency login matching.
   - `idx_donations_amount` — High-speed donor range queries (`amount >= 50000`).

---

## 4. Threat Modeling & Defense-in-Depth Security (OWASP Top 10)

| Attack Vector | Hacker Technique | Enterprise Defense Implemented in this Project |
| :--- | :--- | :--- |
| **SQL Injection (SQLi)** | Concatenating untrusted inputs into SQL strings to bypass authentication or dump databases. | **Zero Raw SQL**. 100% Parameterized queries via Laravel Eloquent ORM and strict PDO bindings. Strict type casting on all incoming request parameters. |
| **Cross-Site Scripting (XSS)** | Injecting malicious JavaScript via enquiry comments or donor names. | Input sanitization using `strip_tags`, `htmlspecialchars`, React auto-escaping in Next.js, and strict `Content-Security-Policy` headers. |
| **Cross-Site Request Forgery (CSRF)** | Tricking authenticated admin browsers into executing unauthorized commands. | Laravel Sanctum tokenized authentication. Admin requests require signed Bearer tokens stored in secure client memory/HttpOnly cookies. |
| **Credential Stuffing & Brute Force** | Dictionary attacks on `/api/v1/auth/login`. | Laravel `throttle:5,1` (max 5 attempts per IP per minute) with progressive exponential backoff and audit log alerting. |
| **Sensitive Data Exposure** | Plaintext storage of donor PAN cards violating Indian IT Act / KYC norms. | PAN masking: only last 4 digits displayed (`••••••123A`). Sensitive fields encrypted at rest using AES-256-CBC with application key. |
| **Broken Object-Level Authorization (BOLA/IDOR)** | Modifying enquiry/donation ID in URL to view or alter records of another entity. | Policy-based role authorization (`admin`, `super_admin`) checking record ownership and RBAC abilities on every API call. |
| **Server-Side Request Forgery (SSRF) & Header Injection** | Injecting CRLF (`\r\n`) into form fields to hijack email headers (`Bcc:`) or trigger spam bots. | Regex filtering of all email headers; honeypot `website` field traps automated scrapers without processing mail. |
| **Mass Assignment** | Sending extra JSON attributes (e.g. `{"role": "super_admin"}`). | Strict Laravel `FormRequest` validation with explicit `$fillable` whitelisting on Eloquent models. |
| **Denial of Service (DoS)** | Bombarding donation pledge endpoints to fill disk space. | Per-IP sliding-window rate limiting (`throttle:10,1` on public endpoints) and payload size caps (max 20KB). |

---

## 5. Admin Panel (Backend) Specifications

### 5.1 Luxury NGO Design Language (Exact Match to Frontend)
The Admin Backend matches the Radiant Foundation visual palette:
- **Navy Primary**: `#0b1b3a`
- **Navy Secondary**: `#12264d`
- **Ink Background**: `#16294f`
- **Gold Accent**: `#b98a2e`
- **Gold Dark (Readable text)**: `#8a6416`
- **Cream Card Surface**: `#fbf7ee`
- **Pearl Muted Canvas**: `#f7f6f2`
- **Border Rule**: `#e4e2dc`
- **Typography**: Inter & Clean modern sans-serif.

### 5.2 Admin Panel Functional Scope
Per specific user requirement:
1. **Dynamic Section 1: Inquiries (Enquiries)**:
   - Live real-time table of inquiries (General, Volunteer, Partner, CSR).
   - Filter by status (`New`, `Reviewed`, `In Progress`, `Resolved`).
   - One-click status updates and admin response notes.
2. **Dynamic Section 2: Amount (Donations & Gateway Sync)**:
   - High-impact aggregate metric cards: Total Verified Funds, Pending Online Checkouts (Live), Pledges Awaiting Clearance, 80G Donors.
   - Live donation ledger with reference numbers, donor information, PAN masking status, designation breakdown.
   - Real-time Payment State Machine:
     * Pending: Recorded immediately when donor clicks Pay Now with order reference so admin sees attempt instantly.
     * Verified: Marked upon cryptographic HMAC SHA256 signature verification or automated Razorpay API capture confirmation.
     * Failed: Marked upon client decline callback or gateway failure report with error code and description.
     * Pledged: Recorded for offline bank transfer / UPI pledge awaiting manual verification.
   - **One-Click Razorpay Sync (Refresh Button)**:
     * Connects server-to-server to Razorpay REST API (/v1/orders/{id}/payments).
     * Audits all pending checkouts, automatically upgrades confirmed funds to Verified (generates receipt & sends official email), marks declined orders as Failed.
     * Real-time Slim Notification Banner displays confirmed funds aggregate, confirmed count, and pending counts.
     * Single-row Check Gateway button audits individual transactions on demand.
### 5.3 Integrated Payment Gateway & Email System
- **Razorpay Key ID**: `Configured in .env (RAZORPAY_KEY)`
- **Checkout Flow**: Standard modal checkout triggered on the client, verified strictly on Laravel API backend.
- **Hardcore Defense-in-Depth Security**:
  * Zero-trust verification: Client never determines paid status; HMAC SHA256 verified using `hash_equals()`.
  * Sanctum Bearer token authorization required for admin sync operations.
  * Rate-limiting (		`throttle:20,1` public, `throttle:10,1` sync) and comprehensive SOC2-grade audit trail (`audit_logs`).
- **5-Second Dynamic Popups**:
  * Success popup displayed for 5 seconds before redirection to /donate/thank-you/ with paid status.
  * Failure/Cancellation popup displayed for 5 seconds with auto-dismissal and retry option.
- **Centralized Email Architecture**:
  - Reusable responsive master template: `apis/resources/views/emails/layout.blade.php`.
  - Donor receipt email: `apis/resources/views/emails/donation_donor.blade.php`.
  - Admin real-time alert: `apis/resources/views/emails/donation_admin.blade.php` sent to `mrrashidsaikh0365@gmail.com`.
  - Password recovery email: `apis/resources/views/emails/password_reset.blade.php` with 6-digit cryptographic OTP.
  - Public inquiry notification: `apis/resources/views/emails/enquiry_notification.blade.php`.
  - SMTP Credentials: Gmail TLS (`smtp.gmail.com:587`, User: `mrrashidsaikh0365@gmail.com`, App Password: `your_gmail_app_password`).

---

## 6. Standard Execution Guide

### Database (phpMyAdmin):
1. Open phpMyAdmin (`http://localhost/phpmyadmin`).
2. Go to **Import** and select `c:\xampp\htdocs\ngo_extracted\ngo.sql`.
3. Default credentials created:
   - **Email**: `admin@radiantfoundation.org`
   - **Password**: `password123`

### Laravel APIs (`apis/`):
```bash
cd c:\xampp\htdocs\ngo_extracted\apis
php artisan serve --port=8000
```

### Public Frontend (`frontend/`):
```bash
cd c:\xampp\htdocs\ngo_extracted\frontend
npm run dev
# Running on http://localhost:3000/ngo/
```

### Admin Backend (`backend/`):
```bash
cd c:\xampp\htdocs\ngo_extracted\backend
npm run dev
# Running on http://localhost:3001
```

---

## 7. UI Layout & Visual Alignment Standards (Strict Mandatory Rule)

1. **Straight-Line Column Alignment**:
   - Every data table across Frontend & Backend must use `table-fixed` layout with explicit `<th>` pixel widths.
   - Column contents across all rows must be strictly vertically aligned down the column in a **straight vertical line** with zero horizontal shifting.
   - The `Action` column must enforce dedicated fixed-width slots (e.g. `w-[84px]` for Details and `w-[88px]` for Action/Status badges) so interactive buttons form a razor-sharp vertical line down the screen.

2. **Terminology & Status Nomenclature**:
   - Confirmed/received donations must display **"PAID"** (e.g. `✓ PAID` badge, `Paid ✓` action status, `Total Paid Funds`) instead of "VERIFIED".
   - The underlying database value remains `verified` for backward compatibility, but all user-facing labels must consistently read **"PAID"**.

3. **Badge Spacing & Typography**:
   - Subtitle text (receipt numbers, gateway notes) beneath status badges must reside in a dedicated container with adequate margin (`mt-1.5`) and `leading-none` so text **never touches or overlaps** badge borders.
   - All status pills must have identical fixed dimensions (e.g. `w-[88px] h-6`) for visual harmony.

4. **Mobile-First & Cross-Device Responsiveness Standard (Zero Clipping Mandate)**:
   - **Primary User Mandate**: The majority of traffic originates on mobile phones. Every header, hero, card, counter, table, and modal MUST look flawless on mobile (320px–430px) as well as tablets and laptops.
   - **Responsive Scaling**: Mobile typography and buttons must scale proportionately (`text-[26px]-text-[32px]` for hero headers, `text-[7px]-text-[8.5px]` for logo subtitles, compact `px-2.5 py-1.5` buttons) to avoid clipping or squishing.
   - **Header Density Protection**: Mobile header actions must use compact sizing (`h-8`/`h-9`, `gap-1.5`/`gap-2`) so the logo and actions never collide, wrap awkwardly, or overflow.
   - **Zero Horizontal Scroll**: Global `overflow-x-hidden` must be enforced so no negative margins or overlapping media ever cause horizontal page scroll or cutoff edges on mobile.
