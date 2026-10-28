# Radiant Foundation NGO — Senior Developer Handover & Architecture Guide

Welcome! This repository contains the complete 3-tier enterprise software suite for the **Radiant Foundation NGO** platform.

---

## 1. System Overview & Technology Stack

The platform is engineered as a decoupled 3-tier architecture:

| Tier | Directory | Framework & Tech | Port / Default URL |
| :--- | :--- | :--- | :--- |
| **Public Frontend** | `frontend/` | Next.js 16 (App Router), TypeScript, Tailwind CSS v4 | `http://localhost:3000/ngo` (or static deployment from `out/`) |
| **Admin Backend** | `backend/` | Next.js 16 (App Router), TypeScript, Tailwind CSS v4 | `http://localhost:3001` |
| **REST APIs & Engine** | `apis/` | Laravel 11, Sanctum, Eloquent ORM, PHP 8.2+ | `http://localhost:8000/api/v1` |
| **Database** | `ngo.sql` | MySQL (InnoDB, utf8mb4_unicode_ci) | `localhost:3306` (Database: `ngo`) |

---

## 2. Directory Structure

```text
├── apis/                   # Laravel 11 REST API engine & business logic
│   ├── app/                # Controllers, Models, Mailables, FormRequests
│   ├── routes/api.php      # All REST endpoints (v1)
│   ├── database/           # Migrations & seeders
│   ├── vendor/             # Composer dependencies (included for instant plug-and-play)
│   ├── .env                # Configured environment variables (MySQL, SMTP, Razorpay)
│   └── artisan             # Laravel CLI runner
│
├── frontend/               # Public-facing donor & visitor portal
│   ├── src/                # Next.js App Router (pages: /, /about, /donate, /contact, etc.)
│   ├── public/             # Static images, icons, metadata
│   ├── out/                # Production static export (HTML/CSS/JS) ready for Apache/Nginx
│   └── package.json        # Dependencies & scripts
│
├── backend/                # Administrative command center (Admin Panel)
│   ├── src/                # Next.js App Router (dashboard, donations, enquiries, login)
│   ├── public/             # Branding assets
│   ├── .next/              # Production build artifacts
│   └── package.json        # Dependencies & scripts
│
├── ngo.sql                 # Complete database dump with schema & initial seed data
├── PROJECT_GUIDELINES.md   # Architectural blueprint & security standards
└── README_SENIOR_DEVELOPER.md # This guide
```

---

## 3. Quickstart & Execution Guide

### Step 1: Database Setup (MySQL)
1. Start MySQL (e.g. via XAMPP or native MySQL on port `3306`).
2. Open phpMyAdmin (`http://localhost/phpmyadmin`) or MySQL CLI:
   ```sql
   CREATE DATABASE IF NOT EXISTS ngo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. Import `ngo.sql` into the `ngo` database.
4. Default Administrator Credentials:
   - **Email**: `admin@radiantfoundation.org`
   - **Password**: `password123`

---

### Step 2: Laravel APIs (`apis/`)
1. Ensure PHP 8.2+ is available.
2. Open terminal in the `apis` directory:
   ```bash
   cd apis
   php artisan serve --port=8000
   ```
3. The API server will start on `http://localhost:8000`.
4. Test health check:
   ```bash
   curl http://localhost:8000/api/v1/health
   # Returns: {"status":"healthy", "timestamp": "...", ...}
   ```
> **Note**: `vendor/` is already bundled. If you update packages, run `composer install`.

---

### Step 3: Public Frontend (`frontend/`)
1. Development Mode:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:3000/ngo` in your browser.

2. Production Static Deployment:
   - The compiled static HTML/CSS/JS bundle is in `frontend/out/`.
   - Deploy the contents of `frontend/out/` directly to any web server (Apache, LiteSpeed, Nginx, or cPanel public_html/ngo).

---

### Step 4: Admin Panel Backend (`backend/`)
1. Development Mode:
   ```bash
   cd backend
   npm install
   npm run dev
   ```
   Open `http://localhost:3001` in your browser.

2. Production Server Mode:
   ```bash
   cd backend
   npm run build
   npm run start
   ```

---

## 4. Key Integrations & Configurations

### 1. Payment Gateway (Razorpay)
- **Key ID**: Set via `RAZORPAY_KEY` in `apis/.env` and `frontend/.env.local`
- **Flow**: Orders created via `/api/v1/donations/order`, verified via `/api/v1/donations/verify` using HMAC SHA256 cryptographic signature.

### 2. Transactional Emails (SMTP)
- Configured with Google Workspace / Gmail TLS on port 587.
- Sends instant donor 80G tax-exemption receipts and real-time admin alerts.

### 3. Shared SDK Pattern
Both Frontend and Backend communicate with the Laravel engine using the unified SDK at:
- `frontend/src/lib/api-sdk.ts`
- `backend/src/lib/api-sdk.ts`

Endpoint base URL points to `http://localhost:8000/api/v1` (configurable via `NEXT_PUBLIC_API_URL`).

---

## 5. Security & Architecture Highlights
- **OWASP Compliance**: Zero raw SQL (100% Eloquent ORM parameterized queries), strict Sanctum token bearer authentication, XSS escaping, CSRF protection.
- **Audit Logging**: All administrative interactions logged to `audit_logs` table with client IP, user agent, and action timestamps.
- **PAN Masking**: Donor PAN cards stored and presented with masking (`••••••123A`) in compliance with Indian IT & KYC regulations.

---
*Generated for Senior Engineering Handover — Radiant Foundation NGO*
