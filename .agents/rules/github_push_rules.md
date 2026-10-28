# Security & GitHub Push Rules (Strict Policy)

This rule defines mandatory security, sanitization, and workflow standards that MUST ALWAYS be applied whenever pushing code to GitHub (e.g., on any `git push` or user request to push code).

---

## 1. Zero Sensitive Data Leakage Policy (MANDATORY)

Before staging or committing ANY file to Git:
1. **Never Commit Secret Credentials**:
   - **App Passwords / Gmail App Passwords** (e.g., `MAIL_PASSWORD=...`)
   - **SMTP Credentials** (host credentials, secret tokens)
   - **Database Passwords** (`DB_PASSWORD=...`)
   - **Payment Gateway Keys & Secrets** (`RAZORPAY_KEY`, `RAZORPAY_SECRET`, Stripe, etc.)
   - **JWT Secrets & Encryption Keys** (`APP_KEY` in production, auth secrets)
   - **AWS / Cloud Storage Keys** (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`)

2. **Environment Files Handling**:
   - Never commit `.env`, `.env.local`, `.env.production`, or `.env.*.local`.
   - Ensure all `.env` variants are explicitly listed in `.gitignore`.
   - Always provide clean `.env.example` files containing safe, generic placeholders (e.g., `your_gmail_app_password`, `rzp_test_placeholder`, `your_db_password`).

3. **Pre-Commit Secret Auditing**:
   - Always run an automated pattern audit or grep check before committing to ensure no credentials exist in source files or commit diffs.

---

## 2. Professional Human-like Commit Standards

All commits must look and read like those of a professional, senior software engineer:
1. **Conventional Commits Format**:
   - `feat(...)`: New features and modules
   - `fix(...)`: Bug fixes and corrections
   - `refactor(...)`: Code restructuring without behavioral changes
   - `docs(...)`: Documentation and manuals
   - `chore(...)`: Configuration, dependencies, and environment templates
2. **Descriptive Commit Body**:
   - Explain *what* was implemented and *why*.
   - Avoid generic messages like "update", "fixed stuff", or "push code".

---

## 3. Clean Repository Structure & .gitignore

Ensure the following are strictly excluded from git tracking:
- `node_modules/` (Node dependencies)
- `apis/vendor/` (Composer dependencies)
- `.next/` and `out/` (Build artifacts)
- `.env*` (All environment files, except `.env.example`)
- `scratch/` (Temporary scripts and staging folders)
- `DISTRIBUTIONS_FOR_SENIOR_DEVELOPER/` (Pre-packaged distribution archives)
- `*.log` (Application logs)
- System files (`.DS_Store`, `Thumbs.db`, `.idea/`, `.vscode/`)
