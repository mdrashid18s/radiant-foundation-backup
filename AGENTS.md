# Radiant Foundation — Security & Push Guidelines

## ⚠️ Sensitive Data & Secret Protection (Strict Zero-Leakage Policy)
This repository is configured to strictly enforce the following security policies for all Git commits and pushes:

1. **Excluded Secrets**:
   - Gmail / SMTP App Passwords (`MAIL_PASSWORD`)
   - MySQL / Database Passwords (`DB_PASSWORD`)
   - Razorpay Keys & Secrets (`RAZORPAY_KEY`, `RAZORPAY_SECRET`)
   - Real API credentials & private tokens

2. **Environment Files**:
   - `.env`, `.env.local`, and any custom environment files are excluded via `.gitignore`.
   - Setup instructions must always rely on `.env.example` templates with generic placeholders.

3. **Commit Standards**:
   - Commits are structured logically with clear semantic explanations (`feat`, `fix`, `docs`, `chore`, `refactor`).

## 🎯 Target Account & Repository
- **Owner Account**: `md1203`
- **Collaborator / Contributor**: `mdrashid18s` (MD Rashid)
- **Repository**: `radiant-foundation` (`https://github.com/md1203/radiant-foundation.git`)
