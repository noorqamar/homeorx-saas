# ARCHITECTURE.md

> **System Architecture, Subsystem Data Flow & Invariants**
> This document outlines the technical design, component boundaries, runtime data flows, and architectural invariants of HomeoRx & Dr. Noor ul Qamar Homeopathy Care. AI agents must preserve these invariants during all code generation, refactoring, and feature additions.

---

## 1. System Overview
- **Practice / Brand Name**: Dr. Noor ul Qamar Homeopathy Care
- **Doctor**: Dr. Noor ul Qamar (D.H.M.S, R.H.M.P) — 10 Years Clinical Experience
- **Primary Canonical Domain**: `https://dr.noorulqamar.com`
- **Architecture Pattern**: Dual-Tier Architecture:
  1. **Public Patient Medical Portal**: High-speed, SEO-optimized, responsive public clinic website (SSG/SSR, Schema markup, WhatsApp engine, 66 clinical condition guides).
  2. **Protected Doctor SaaS Suite**: Multi-tenant clinical management suite, patient records, master homeopathic repertory, and luxury Single-Page A4 PDF prescription generator.
- **Primary Tech Stack**: Next.js 15 (App Router), React 19, TypeScript, TailwindCSS, Prisma ORM, PostgreSQL (Vercel Serverless Pooled Connection + Prisma Migrations)
- **Visual Design Identity**: Medical Health Clinic UI aesthetic: crisp White (`#ffffff`) & Clinical Light Grey (`#f2f3f4` / `#f6f6f6`), Primary Sky Blue (`#5bb7ed` / `#0195e5`), Secondary Cobalt Indigo (`#4d5fcb`), Pastel Mint accents (`#95e095`), Charcoal headings (`#333333` / `#444444`), and Slate Blue-Grey footer (`#4f6070`). Typography: `Mulish` headings (`--font-heading`), `Open Sans` body (`--font-sans`), `DM Serif Display` preserved for A4 clinical prescription print letterheads (`--font-serif`), and `Noto Nastaliq Urdu` (`--font-urdu`).
- **Layout Proportions Invariant**: Public pages standardize on a compact `max-w-6xl` (`1152px`) container with compact 3-tier header (`SiteHeader`) and space-efficient boxed `max-w-6xl` subpage hero banners (`py-4 sm:py-6`), ensuring primary content fits clearly in a single desktop viewport.

- **Last Synchronized**: 2026-12-02 (Replaced ephemeral SQLite with persistent PostgreSQL + Prisma Migrations, added idempotent SQLite-to-PostgreSQL reconciliation utility, verified Firebase Emulator rules & PG security suite)
- **Visual Asset Architecture**:
  - 100% self-hosted local WebP/JPEG images under `public/images/`.
  - **Clinical Photography & Deduplication Invariant**: All 148 non-bottle site visuals have unique MD5 hashes (`scripts/check-image-uniqueness.js` reports `Duplicate groups: 0`). Visuals depict authentic clinical pathology, non-graphic diagnostic imaging (ultrasound, CT, EEG, spirometry, pulse oximetry, gastroscopy), and dignified consultations with strict male/female condition alignment and zero inappropriate or repeated stock imagery.
  - **Disease Kits Standard**: Hair Care (scalp hair thinning parting), Skin Wellness (mild acne cheek/jawline), PCOS (woman in pelvic cramp relief), Digestive Wellness (abdominal clinical exam), Respiratory Care (metered-dose asthma inhaler), Joint Care (rheumatoid arthritis hands).
  - Fixed aspect ratios (`aspect-[16/10]`, `aspect-[16/9]`, `aspect-[21/9]`) and responsive `sizes` preventing Cumulative Layout Shift (CLS = 0.00).

---

## 2. Component Topology & Data Flow

```mermaid
flowchart TD
    subgraph ClientLayer [Client & Public Traffic]
        PatientVisitor([Patient / Mobile / Desktop])
        SearchCrawler([Google / Search Engine Crawlers])
        DoctorUser([Doctor / Clinic Staff])
    end

    subgraph EdgeRouting [Edge & Middleware Layer]
        AuthMiddleware[src/middleware.ts]
    end

    subgraph PublicPortal [Public Clinic Website - Dr. Noor ul Qamar]
        HomePage[Homepage /]
        AboutPage[/about]
        WomensHealth[/womens-health]
        MensHealth[/mens-health]
        TreatmentsDir[/treatments & /treatments/:slug]
        BlogEngine[/blog & /blog/:slug]
        ContactPage[/contact with Google Map]
        WhatsAppEngine[Interactive Clinic Chatbot & WhatsApp Engine]
        SchemaEngine[JSON-LD Schema Markup]
    end

    subgraph DoctorSaaS [Protected Clinic Workspace]
        DashboardView[/dashboard]
        PatientRegistry[/patients]
        PrescriptionStudio[/prescriptions/new]
        SinglePageA4Print[/prescriptions/:id/print]
        RepertoryDatabase[/medicines & /repertory]
    end

    subgraph StorageLayer [Persistence & Models]
        StaticRepositories[src/data/ - Treatments, Kits, FAQs, Clinic Info]
        PrismaORM[Prisma Client ORM]
        PostgresDB[(PostgreSQL Database)]
    end

    PatientVisitor -->|Public HTTP| EdgeRouting
    SearchCrawler -->|SEO Sitemap / Robots| EdgeRouting
    DoctorUser -->|Session Cookie| EdgeRouting

    EdgeRouting -->|Public Routes| PublicPortal
    EdgeRouting -->|Protected Routes| DoctorSaaS

    PublicPortal --> StaticRepositories
    DoctorSaaS --> PrismaORM
    PrismaORM --> PostgresDB
```

---

## 3. Core Architectural Invariants

1. **Strict Public vs. Protected Route Boundary**:
   - The public clinic website routes (`/`, `/about`, `/womens-health`, `/treatments/**`, `/blog/**`, `/contact`, `/privacy-policy`, `/terms`, `/cancellation-refund`) are entirely public and must never require authentication cookies.
   - Protected clinical SaaS routes (`/dashboard`, `/patients/**`, `/prescriptions/**`, `/medicines/**`, `/repertory/**`, `/clinic/**`, `/admin/**`, `/settings/**`) are protected by `src/middleware.ts` and require a valid `homeorx_session_token`.

2. **Responsible Medical Language & Ethics Invariant**:
   - All medical copy for Dr. Noor ul Qamar Homeopathy Care must strictly adhere to responsible medical ethics:
     - Every treatment guide (`/treatments/[slug]`) includes a structured, evidence-based `ConditionOverviewSections` block (What Is, Common Causes and Risk Factors, Common Signs and Symptoms, When to Seek Urgent Medical Care, How It Is Usually Assessed, Treatment and Care Options, ethical Homeopathic Consultation notice, Book a Consultation CTA, plus Medical References with clickable WHO/NHS/CDC/MedlinePlus/NIH links and Last Medically Reviewed date).
     - No "cure" claims, no "permanent relief" claims, no "guaranteed results", and never claim homeopathy treats the root cause of every disease.
     - Never advise patients to delay emergency care, self-diagnose, or stop prescribed conventional medications without their prescribing clinician's advice.

3. **Floating WhatsApp & Direct Appointment Integration**:
   - The floating WhatsApp button must remain persistent across all public pages, configured to open `https://wa.me/923004627881`.
   - The appointment form generates formatted clinical WhatsApp messages directly linking patients to the clinic.

4. **SEO & Structured Data Architecture**:
   - Every public condition page (`/treatments/[slug]`) and blog page (`/blog/[slug]`) is pre-rendered with Static Site Generation (SSG) via `generateStaticParams`.
   - Dynamic JSON-LD structured data is injected for `LocalBusiness`, `Physician`, `MedicalClinic`, `FAQPage`, and `BlogPosting`.

5. **Single-Page A4 PDF Print Invariant (Preserved)**:
   - For prescriptions generated in the doctor workspace (`/prescriptions/[id]/print`), the layout must fit strictly onto a single A4 page (`minHeight: 272mm`, `maxHeight: 284mm`) with zero page-2 overflow.

6. **Official Doctor Portrait Invariant**:
   - The authentic professional portrait of Dr. Noorul Qamar (`public/images/dr-noorul-qamar.jpg`, 926x1024) must be used across the website without AI modification, cropping of face/hair/hands, or alteration of the doctor's attire, stethoscope, or soft green arch background.
   - Displayed prominently in the Homepage Hero (with side credential card), About Doctor page, and Contact Page consultation trust banner.

7. **Enterprise Security & Defense-in-Depth Invariant**:
   - Next.js configured with `poweredByHeader: false` to eliminate technology fingerprinting.
   - Zero public Demo Mode and zero hardcoded credentials or email-based privilege escalation (`SUPER_ADMIN` requires verified Firebase UID, one-time atomic server bootstrap with `SUPER_ADMIN_BOOTSTRAP_SECRET`, and server-enforced RBAC / Custom Claims).
   - Edge Middleware (`src/middleware.ts`) cryptographically validates `homeorx_session_token` signatures via Web Crypto HMAC-SHA256 and blocks unauthenticated/unauthorized workspace access.
   - `getVerifiedSession()`, `requireApprovedDoctor()`, `requireSuperAdmin()`, and `getTenantContext()` enforce authoritative database status (`APPROVED`, `active`, `emailVerified`), role binding, and `tokenVersion`/`revokedAt` session revocation with zero unauthenticated fallbacks.
   - State-changing auth API routes enforce Origin/Referer CSRF validation and sliding-window rate limiting.
   - Passwords use scrypt hashing with 16-byte random salt (`crypto.timingSafeEqual`). All Prisma ORM queries are parameterized. Immutable audit events are logged to PostgreSQL `AuditLog` and Firestore `auditLogs`.

8. **Medical Authority SEO Architecture (Benchmarked)**:
   - Built to match and exceed top medical doctor authority websites (e.g., `drtariqkhan.com`).
   - Targets primary keyword entities ("Doctor", "Dr. Noor ul Qamar", "Homeopathic Doctor in Lahore", "Best Homeopath Pakistan", "PCOS Homeopathy Doctor", "Online Homeopathy Consultation Pakistan").
   - Emits rich Google Knowledge Graph JSON-LD schemas: `Physician`, `MedicalClinic`, `LocalBusiness`, `Person` (with D.H.M.S & R.H.M.P credentials and NCH Pakistan registration), `WebSite` with `SearchAction` (Sitelinks SearchBox), `BreadcrumbList` across all condition/blog pages, `MedicalWebPage`, `MedicalCondition`, and `FAQPage`.
   - Embeds geo-targeting metadata (`PK-PB`, Lahore, lat/long `31.370597, 74.195612`) and multi-locale OpenGraph / Twitter cards with explicit 1200x630 dimensions.

9. **Hostlico Standalone + PostgreSQL 18 Production Architecture**:
   - `next.config.ts` uses `output: "standalone"` and `prisma/schema.prisma` targets `["native", "rhel-openssl-1.1.x", "rhel-openssl-3.0.x", "debian-openssl-1.1.x", "debian-openssl-3.0.x", "debian-openssl-1.0.x"]` for CloudLinux/LiteSpeed `lsnode` compatibility.
   - Deployed to `/home/noorulqamar/homeorx-saas` via CloudLinux Setup Node.js App (`22.23.5`, `app.js` -> `server.js`), backed by isolated Hostlico PostgreSQL `18.7` (`noorulqamar_homeorx_prod`) on `127.0.0.200:5432` with daily verified backups (`scripts/hostlico-pg-backup.sh`).

## Approved book promotion

The source version review screen calls a Super Admin action for preview and commit. Each operation reads approved staging entries in a serializable transaction. Commit creates missing global clinical records and records page-level origins and an audit event. The prescription form resolves complaint IDs through ChiefComplaintSymptom.
