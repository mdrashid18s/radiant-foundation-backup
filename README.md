# Radiant Foundation NGO — Complete Web & Enterprise Suite

[![Next.js](https://img.shields.io/badge/Next.js-16.3.6-black?style=flat&logo=next.js)](https://nextjs.org/)
[![Laravel](https://img.shields.io/badge/Laravel-11.x-red?style=flat&logo=laravel)](https://laravel.com/)
[![React](https://img.shields.io/badge/React-19.2.8-blue?style=flat&logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-v4-38bdf8?style=flat&logo=tailwindcss)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-Proprietary-yellow)](LICENSE)

An enterprise-grade, 3-tier software ecosystem designed and built for the **Radiant Foundation NGO**. The platform provides a public donor portal, administrative control panel, RESTful API engine, and MySQL data store.

---

## 🏛️ System Architecture

```text
radiant-foundation/
├── frontend/               # Next.js 16 (App Router) — Public Visitor & Donor Portal
├── backend/                # Next.js 16 (App Router) — Admin Command Center & Analytics
├── apis/                   # Laravel 11 REST API Engine (Eloquent ORM, Sanctum)
├── .agents/rules/          # Automated AI agent workflow & security enforcement rules
├── ngo.sql                 # Complete database schema & seed definitions
├── package.json            # Root workspace orchestrator
├── start_all.bat           # One-click Windows development server launcher
└── start_all.ps1           # PowerShell orchestrator for dev processes
```

---

## 🚀 Quickstart Guide

### 1. Prerequisites
- **Node.js**: v20+ or v22+
- **PHP**: v8.2+ with `pdo_mysql`, `openssl`, `mbstring`, `curl` extensions
- **MySQL**: v8.0+ or MariaDB (via XAMPP)

### 2. Database Setup
1. Create a MySQL database named `ngo`:
   ```sql
   CREATE DATABASE ngo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Import `ngo.sql` into the `ngo` database.

### 3. Environment Configuration
Copy sample environment files into each service:
```bash
# APIs
cp apis/.env.example apis/.env

# Frontend
cp frontend/.env.example frontend/.env.local

# Backend
cp backend/.env.example backend/.env.local
```
Update `apis/.env` with your database credentials, SMTP credentials, and Razorpay API keys.

### 4. Running Development Servers
You can start all three services simultaneously using the root orchestrator:
```bash
npm run dev
```
Or start each service independently:
- **Public Frontend** (`http://localhost:3002/ngo`):
  ```bash
  npm run dev:frontend
  ```
- **Admin Backend** (`http://localhost:3003`):
  ```bash
  npm run dev:backend
  ```
- **Laravel APIs** (`http://localhost:8001/api/v1`):
  ```bash
  npm run dev:apis
  ```

---

## 🔒 Security & Sensitive Data Policy
- **Zero-Secret Commits**: All `.env` files, SMTP secrets, Razorpay keys, and database passwords are strictly excluded from version control via `.gitignore`.
- **Payment Verification**: Dual-layer cryptographic HMAC SHA-256 verification prevents donation tampering.
- **Role-Based Access**: Administrative endpoints are secured via Laravel Sanctum bearer tokens with automated audit logging.

---

## 📄 License & Credits
Developed for **Radiant India Foundation**. All rights reserved.
