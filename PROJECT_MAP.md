# PROJECT_MAP.md

> **Repository Structural Topology & Inventory**
> This document maps the physical layout of the repository, key files, and architectural roles. AI agents must consult this map before searching the repository and update it when altering directory structures.

---

## 1. High-Level Summary
- **Repository Root**: `Homeopathy`
- **Detected Language(s)**: TypeScript (React 19), CSS (TailwindCSS), Next.js 15 (App Router), Prisma
- **Brand / Practice**: Dr. Noor ul Qamar Homeopathy Care
- **Doctor**: Dr. Noor ul Qamar (D.H.M.S, R.H.M.P) — 10 Years of Experience
- **Primary Canonical Domain**: `https://dr.noorulqamar.com`
- **Total Tracked Directories**: 20+
- **Total Tracked Files**: 45+
- **Last Synchronized**: 2026-12-02 (Migrated database architecture from ephemeral SQLite to persistent PostgreSQL with Prisma Migrations, serverless `PrismaClient` pooling, idempotent SQLite-to-PostgreSQL data reconciliation utility, and live Firebase Firestore/Storage Emulator rules suite)

---

## 2. Directory Taxonomy & Purpose

| Directory Path | Role / Domain | Key Contents |
| :--- | :--- | :--- |
| `src/app/` | Public Clinic Site & SaaS Pages | Homepage (`page.tsx`), `/about`, `/womens-health`, `/mens-health`, `/treatments`, `/treatments/[slug]`, `/blog`, `/blog/[slug]`, `/contact`, `/privacy-policy`, `/terms-of-service`, `/terms`, `/cancellation-refund`, `/sitemap.ts`, `/robots.ts` |
| `src/app/(dashboard)/` | Protected Doctor SaaS Workspace | Dashboard (`/dashboard`), `/patients`, `/prescriptions`, `/medicines`, `/clinical-library`, `/repertory`, `/clinic`, `/admin`, `/settings` |
| `src/components/public/` | Public Website Components | `site-header.tsx`, `site-footer.tsx`, `floating-whatsapp.tsx`, `appointment-form.tsx`, `doctor-card.tsx`, `schema-markup.tsx`, `condition-overview.tsx`, `home-interactive.tsx` |
| `src/data/` | Centralized Practice Data Models | `clinic-info.ts`, `treatments.ts` (101 conditions), `condition-overviews.ts`, `overviews-skin-women.ts`, `overviews-digestive-resp.ts`, `overviews-joints-general.ts`, `blog-posts.ts`, `faqs.ts`, `reviews.ts` |
| `src/components/dashboard/` | Doctor Dashboard UI | Behance-inspired clean clinical health dashboard view (`behance-dashboard-view.tsx`) |
| `src/components/layout/` | Workspace Layout Components | Sidebar navigation (`sidebar.tsx`), topbar (`topbar.tsx`), shell (`dashboard-shell.tsx`) |
| `src/components/prescription-templates/` | Prescription Print Engine | Single-Page A4 PDF letterhead generator (`prescription-renderer.tsx`, `a4-preview-stage.tsx`, `medicine-bottle.tsx`) |
| `src/lib/` | Core Infrastructure Engines | Cryptographic session cookies (`auth.ts`), Firebase Web/Admin SDKs (`firebase.ts`, `firebase-admin.ts`), RBAC & CSRF (`rbac.ts`), Auth lifecycle (`auth-service.ts`), Audit logger (`audit.ts`), serverless PostgreSQL Prisma singleton (`db.ts`), strict multi-tenancy (`tenant.ts`), Zod schemas (`validations.ts`), fast remedy search (`medicine-search.ts`), A4 fit-to-screen geometry (`a4-preview.ts`), idempotent clinical library seeder (`clinical-library-seed.ts`) |
| `src/app/api/auth/` | Auth & Bootstrap APIs | `/api/auth/session`, `/api/auth/register`, `/api/auth/bootstrap-super-admin`, `/api/auth/logout`, `/api/auth/link-google` |
| `src/app/setup-super-admin/` | One-Time Bootstrap UI | Protected initial Super Admin setup page gated by server `SUPER_ADMIN_BOOTSTRAP_SECRET` & verified Firebase identity |
| `firestore.rules` & `storage.rules` | Firebase Security Rules | Least-privilege Firestore & Storage access rules enforcing verified email, Custom Claims, tenant isolation, and immutable audit logs (configured in `firebase.json`) |
| `prisma/` | PostgreSQL Schema & Migrations | PostgreSQL Prisma schema (`schema.prisma`), versioned SQL migrations (`migrations/`), master remedy seeder (`seed.ts`), preserved legacy SQLite snapshots |
| `scripts/` | Operations & Reconciliation | Idempotent SQLite-to-PostgreSQL migration & reconciliation utility (`migrate-sqlite-to-postgres.ts`), QA verification suite (`verify-suite.ts`) |
| `tests/` | Automated Verification Suites | 24-scenario PostgreSQL security/RBAC suite (`security-suite.ts`), live Firebase Emulator Firestore/Storage rules suite (`firebase-rules.test.ts`), autocomplete & A4 preview suite (`autocomplete-and-a4-preview.test.ts`), clinical libraries & dynamic prescription suite (`clinical-libraries.test.ts`), Chief Complaints & Urdu RTL suite (`chief-complaints-and-urdu.test.ts`), PGlite ephemeral PG harness (`helpers/pg-test-server.ts`) |

---

## 3. Key Files & Entry Points

| File Path | Description | Role |
| :--- | :--- | :--- |
| `public/images/dr-noorul-qamar-studio.jpg` | Official Doctor Portrait | High-resolution studio portrait of Dr. Noor ul Qamar (926x1024) in medical coat & stethoscope with clean soft light ice-blue backdrop |
| `public/images/treatments/` | 202+ Clinical Visuals | Disease-specific primary photographs (`{slug}-primary.webp`) and supporting diagnostic/consultation visuals (`{slug}-secondary.webp`) for all 101 conditions |
| `CLINICAL_IMAGE_AUDIT_REPORT.md` | Master Clinical Image Audit Report | Audit verification ledger covering all 148 active site visuals with MD5 uniqueness validation (`0` duplicates) |
| `public/images/kits/` | 6 Unique Disease Kit Visuals | Condition-specific clinical visuals (`{slug}.webp`) for Hair Care, Skin Wellness, PCOS, Digestive, Respiratory, and Joint kits |
| `public/images/blog/` | 5 Unique Health Blog Visuals | Unique clinical cover visuals (`{slug}.webp`) matching the 5 active articles in `src/data/blog-posts.ts` |
| `public/images/womens-health/` | 2 Women's Health Visuals | Dedicated female clinical consultation (`hero.webp`) and pelvic ultrasound (`lifestyle.webp`) visuals |
| `src/app/page.tsx` | Clinic Homepage | Hero with official doctor portrait & side credentials, featured treatments, women's health spotlight, disease kits, doctor profile, reviews, FAQs, appointment form |
| `src/app/about/page.tsx` | About Dr. Noor ul Qamar | Professional profile, credentials (D.H.M.S, R.H.M.P), 10 years experience, clinical philosophy |
| `src/app/womens-health/page.tsx` | Women's Health & Fertility Wing | PCOS, irregular cycles, low AMH, recurrent miscarriage, endometriosis, IVF/IUI companion care, specialist red flags |
| `src/app/mens-health/page.tsx` | Men's Health & Urology Wing | Confidential care for Erectile Dysfunction, Premature Ejaculation, Prostate Enlargement (BPH), related men's wellness, and urology red flags |
| `src/app/treatments/page.tsx` | Treatments Directory | Searchable, filterable 60+ conditions directory with category tabs |
| `src/app/treatments/[slug]/page.tsx` | Individual Condition Guides | Evidence-based Condition Overview (1–8), medical references, review date, symptoms, urgent red flags, consultation steps, and FAQs for 66 conditions |
| `src/components/public/condition-overview.tsx` | Condition Overview UI | Renders structured medical overview (What Is, Causes, Symptoms, Red Flags, Assessment, Care Options, Consultation Notice, Booking CTA, and Medical References) |
| `src/app/blog/page.tsx` | Health Blog Index | Featured articles on hair fall, PCOS, stress, digestive wellness, and category filters |
| `src/app/blog/[slug]/page.tsx` | Blog Reading Page | Full clinical articles with takeaways, related treatments, and booking CTAs |
| `src/app/contact/page.tsx` | Contact & Map Page | Noor Street, LDA Avenue 1, Lahore address, interactive Google Maps embed, phone, WhatsApp, timings |
| `src/components/public/floating-whatsapp.tsx` | Interactive Clinic Chatbot | Bilingual (English & Roman Urdu) interactive clinical assistant widget with 66-condition matcher, safety triage, inline booking widget, and WhatsApp handoff |
| `src/lib/clinic-chatbot.ts` | Chatbot Engine | Intent matching, 66-condition/symptom aliases, red-flag emergency shield, kit & FAQ knowledge base |
| `src/components/public/appointment-form.tsx` | Appointment Booking Engine | Interactive form generating formatted WhatsApp appointment message |
| `src/components/public/schema-markup.tsx` | SEO JSON-LD Schema | LocalBusiness, Physician, MedicalClinic, FAQPage, and BlogPosting schemas |
| `src/data/clinic-info.ts` | Clinic Source of Truth | Contact details, coordinates, timings, WhatsApp booking URL generator |
| `src/data/treatments.ts` | 66 Treatment Conditions | Full repository of 66 conditions across 8 medical categories |
| `src/middleware.ts` | Edge Auth Middleware | Protects SaaS routes (`/dashboard`, `/patients`, etc.) while keeping clinic website fully public |
| `scripts/hostlico-app.js` | Hostlico Passenger Entrypoint | Loads `.env` via Node 22 `process.loadEnvFile`, normalizes `HOSTNAME`, and boots Next.js standalone `server.js` |
| `scripts/hostlico-pg-backup.js` | Hostlico Logical Backup Utility | Exports all `public` PostgreSQL 18 tables to gzipped JSON with SHA-256 verification and 14-day retention |
| `scripts/hostlico-pg-backup.sh` | Hostlico Daily Backup Wrapper | Shell wrapper invoked by cPanel daily cron (`02:15`) using single-threaded `psql` |
| `scripts/hostlico-maintenance.sh` | Hostlico Daily Maintenance Script | Safe off-peak (`02:30`) backup verification, 14-day retention pruning, log rotation, temp cleanup, and >=80% disk alerting |
| `src/lib/clinical-document-extractor.ts` | Clinical Document Validator & Extractor | Validates PDF/DOCX/TXT/JPG/PNG magic bytes & 8 MB limit and extracts text via `pdf-parse`/`mammoth` |
| `src/lib/clinical-pdf-ocr.ts` | Browser OCR & Scanned PDF Rasterizer | Client-side `pdfjs-dist` + `tesseract.js` (`eng`/`urd`) OCR with worker & canvas cleanup |
| `src/lib/approved-book-sync.ts` | Approved book promotion | Version-scoped preview, insert-only clinical records, complaint links, provenance and audit |
| `src/lib/clinical-case-intake.ts` | Bilingual Clinical NLP Engine | Extracts 8 separated clinical categories (English, Urdu, Roman Urdu) with English normalization, polarity, conflict & candidate detection |
| `src/lib/clinical-llm-extractor.ts` | Optional Clinical LLM Extractor | Server-side Gemini 2.5 Flash / OpenAI `gpt-4o-mini` structured extractor with Zod validation and timeout fallback |
| `src/app/api/clinical-intake/extract-document/route.ts` | Document Extraction API | Authenticated, rate-limited, origin-checked document upload & extraction endpoint |
| `src/app/api/clinical-intake/analyze/route.ts` | Clinical Case Analysis API | Authenticated, tenant-scoped clinical intake extraction & master-library matching endpoint |
| `src/components/prescriptions/clinical-case-intake.tsx` | Doctor Clinical Case Intake UI | ChatGPT-style intake composer (`+` upload, voice mic with Pause/Resume/Stop/Cancel, 8-category editable review) |
| `src/lib/microphone-permission.ts` | Microphone Permission & Lifecycle Helper | Checks `Permissions` API, verifies/releases `MediaStream` tracks, and classifies Web Speech / hardware errors |
| `.github/workflows/deploy-hostlico.yml` | Hostlico CI/CD Workflow | Builds Next.js standalone bundle on GitHub Actions, packages assets, deploys via SSH, runs `prisma migrate deploy`, and verifies `/api/health` |
