# Radiant Foundation website

Next.js 16 (App Router) + TypeScript + Tailwind CSS v4, exported as a **static site** and hosted at **https://areezsoftware.com/ngo/** on Hostinger. The original design brief is in `docs/`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000/ngo/
```

Forms do not send email in dev (PHP does not run under `next dev`); they show the success state instead.

## Deploy to Hostinger

1. Set the mail addresses in `public/api/_config.php` (`MAIL_FROM` must be a mailbox on your domain, created in hPanel → Emails).
2. `npm run build` — writes the whole site to `out/`.
3. In hPanel → File Manager, open `public_html/`, create a folder `ngo`, and upload the **contents** of `out/` into it (including the hidden `.htaccess` file and the `api/` folder).
4. Visit https://areezsoftware.com/ngo/ and submit the contact form once to check the email arrives.

To redeploy, rebuild and replace the contents of `public_html/ngo/`.

**Moving to another folder or domain:** change `BASE_PATH` in `next.config.ts`, the `ErrorDocument` path in `public/.htaccess`, and `url` in `src/config/site.ts`.

## Demo vs live

This deployment is a **demo**: `noindex` is on and the organisation details are sample data. For a real launch:

- Replace the sample content (table below).
- Set `noindex: false` in `src/config/site.ts` and remove the `X-Robots-Tag` line from `public/.htaccess`.
- Add report PDFs to `public/reports/` and set `REPORTS_PUBLISHED = true` in `src/app/transparency/page.tsx`.
- Replace stock photos with the foundation's own photographs, taken with consent.

| What | Where |
| --- | --- |
| Name, registrations (12A, 80G, CSR-1, FCRA), contact, bank/UPI details | `src/config/site.ts` |
| Programmes, figures, stories, "what your gift pays for" | `src/content/programmes.ts` |
| Impact numbers, campaign, spending split, team, testimonials, FAQs | `src/content/organisation.ts` |
| Photos (Unsplash licence) | `src/assets/images/`, mapped in `src/content/images.ts` |

## How the forms work

| Form | Browser | Server |
| --- | --- | --- |
| Contact / volunteer | `src/components/EnquiryForm.tsx` | `public/api/enquiry.php` emails the message |
| Donation | `src/components/DonateForm.tsx` | `public/api/donation.php` emails the pledge |

Both PHP scripts validate input, use a honeypot and a per-IP rate limit, and never put visitor input into mail headers except a validated Reply-To. The donation email masks the PAN (last 4 characters only).

**Donations today:** the donor gets a reference number (e.g. `DN-20260926-3F9A1C`) and the thank-you page shows bank/UPI details to complete the transfer.

### Integrating Razorpay later

Razorpay needs a server to create orders and verify payments, which static files cannot do. On this hosting that means PHP:

1. Add `public/api/razorpay-order.php` using the official `razorpay/razorpay` PHP SDK (Orders API; all gifts are one-time). Keep the key secret in a file outside `public_html`.
2. In `DonateForm.tsx` (marked `TODO(razorpay)`), call it, then open Razorpay Checkout with the returned order id.
3. Add `public/api/razorpay-webhook.php` that verifies the webhook signature and records the payment. Confirm payment from the webhook, never from the browser redirect.
4. Redirect to `/donate/thank-you/?status=paid&…` after checkout.
