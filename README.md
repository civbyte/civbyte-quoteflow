# CivByte QuoteFlow

**A focused quotation workspace for independent professionals and small businesses.**

QuoteFlow helps a business maintain client details, create line-item quotations, generate downloadable branded PDF documents, and track accepted work and manually recorded payments. This is a newly built CivByte portfolio project, developed with AI-assisted implementation; it is not presented as an existing paying-client engagement.

## Interactive preview

The images below are screenshots of the actual production build running in Chromium with fictional local demo data.

![QuoteFlow desktop dashboard](dashboard.png)

[Login screen](login.png) · [Quotation editor](quotation.png) · [Mobile workspace](mobile.png) · [Actual generated sample PDF](sample-quotation.pdf)

## Features

- Dashboard with quotation count, open pipeline, payments received and outstanding balances.
- Add, update, search and manage client and quotation records.
- Quantity × unit-rate calculations, discounts, tax, totals and validation using integer-paise arithmetic.
- Draft, Sent, Accepted and Declined quote statuses.
- Unpaid, Partial and Paid indicators based on manually entered amounts.
- Real downloadable, multi-page PDF quotations, including business and client details.
- Configurable document branding.
- Interactive **local demo** with fictional customers and persistent browser storage.
- Real Firebase email/password authentication, verification-email and password reset integration when configured.
- Firestore collections isolated by authenticated, verified user ID.

**Payment tracking is recordkeeping only; no bank, card or payment gateway is integrated.** "Sent" is a manual document status and does not send a quotation by email.

## Run locally

Requires Node.js 22+ and npm. From the project directory:

```bash
npm ci
npm run dev
```

Open the local URL Vite prints and choose **Explore interactive demo**. No Firebase configuration or email sending is required. Demo records are fictional; changes are stored only in the current browser and can be reset. Do not enter confidential or real customer data in the public demo.

```bash
npm test
npm run build
npm run preview
```

## Enable real sign-in and cloud persistence

Use your own **new** Firebase project, following the official [Firebase web setup](https://firebase.google.com/docs/web/setup) and [Authentication documentation](https://firebase.google.com/docs/auth/web/password-auth).

1. Register a Web app in your Firebase project and enable the Email/Password sign-in provider in Authentication.
2. Create Firestore in production mode. Configure the authorized domains for your app under Authentication settings. Customize verification and password-reset email templates if desired.
3. Copy `.env.example` to `.env.local` and fill the four Web app configuration values. Do not use a service-account key in browser code.
4. Deploy the supplied `firestore.rules` to **that new project**. The rules require an authenticated user, verified email claim, and matching owner UID for each record. This is a baseline authorization policy for a single-user workspace, not a substitute for a security audit.
5. Restart the development server or rebuild the production bundle after changing environment variables.

Registration uses Firebase's actual verification email (an email link managed by Firebase, not a simulated OTP). After following the link the user returns to QuoteFlow, presses **I have verified my email**, refreshes the ID token, and can access their workspace. Firebase Auth is responsible for email delivery; this project does not claim verification deliveries have been tested in a real project. No existing project, credentials, email addresses or paid resources are used.

## Deploy (optional)

The `dist/` output is static and can be hosted on any suitable static host. For Firebase Hosting, install the official CLI, sign in personally and select your **new** project in the CLI:

```bash
npm ci
npm run build
firebase login
firebase use <your-new-project-id>
firebase deploy --only hosting,firestore:rules
```

Confirm the target project before deploying. No deployment has been performed for this repository. If hosting as a public demo only, leave the Firebase config empty and deploy just Hosting (no real authentication will be offered).

## Project structure

| File | Responsibility |
| --- | --- |
| `main.js`, `style.css`, `index.html` | Responsive UI, forms, navigation and demo |
| `domain.js` | Quotation arithmetic, validation, payment and dashboard metrics |
| `store.js` | Local demo persistence |
| `firebase.js` | Firebase Auth and per-user Firestore persistence |
| `firestore.rules` | Server-enforced ownership and verification |
| `pdf.js` | Downloadable quotation PDF generation |
| `*.test.js` | Arithmetic, validation, persistence and PDF tests |

## Verification and scope

- Node.js test suite: **11 passing** tests covering calculations, exact rounding, invalid discounts/tax/overpayment, client/quote validation, dashboard totals, fictional samples, local persistence/reset and multi-page PDF creation.
- Production build: Vite build completed successfully. Firebase Firestore is loaded separately from the local demo.
- Chromium browser smoke test: login screen rendered, local demo opened, a fictional client and quotation were created, totals verified (₹2,360 total and ₹1,360 outstanding), status and payment displayed, PDF downloaded, data persisted after reload, linked-client deletion was blocked, settings updated, and mobile viewport had no page overflow. No uncaught page errors.
- Re-run the browser smoke test optionally with Python and Playwright: `python -m pip install playwright`, `python -m playwright install chromium`, `npm run build`, then `python browser_smoke.py`. The script runs a temporary local server and saves test artifacts only to a temporary folder unless `ARTIFACT_DIR` is explicitly set.
- Real Firebase registration, email delivery, verification, authorization-rule integration and deployed hosting have **not** been exercised against a live Firebase project.
- Current scope: INR currency, single-user workspaces, manual quote/payment statuses, Latin-script PDF text. No payment processing, accounting compliance, automatic reminder sending, multi-user roles, production audit, or server-side business calculation service.

Before production use, test the Firebase security rules with the emulator and test complete registration and sign-in in your own new project. Add privacy, audit, backup, accessibility and data-retention review as appropriate.
