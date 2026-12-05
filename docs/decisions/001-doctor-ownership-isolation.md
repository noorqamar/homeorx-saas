# ADR 001: Strict Doctor & Tenant Ownership Isolation

## Context
Clinical server actions (`patients.ts`, `prescriptions.ts`, `dashboard.ts`) and `assertTenantAccess()` previously skipped `tenantId` filtering when `doctorRole === "SUPER_ADMIN"`, causing all doctors' patients and prescriptions to appear inside the Super Admin's personal clinical workspace. Additionally, `Patient` lacked an explicit `ownerDoctorId` column.

## Decision
1. **Explicit Doctor Ownership (`ownerDoctorId`)**:
   - Added nullable `Patient.ownerDoctorId -> Doctor.id` with composite index `(tenantId, ownerDoctorId)` and composite indexes `(tenantId, doctorId)` on `Prescription` and `Visit`.
   - Backfill migration (`20261205120000_enforce_doctor_ownership_isolation`) assigns `ownerDoctorId` only where unambiguous (single distinct `doctorId` in `Prescription`/`Visit` history, or single-doctor `Tenant`), leaving ambiguous/orphan records as `NULL` so they remain isolated and are never assigned to Super Admin by default.
2. **Two Separate Super Admin Contexts**:
   - **Context 1 (Personal Clinical Workspace)**: `getClinicalPatientScope(ctx)` (`{ tenantId, ownerDoctorId: doctorId }`) and `getClinicalDoctorScope(ctx)` (`{ tenantId, doctorId }`) apply identically to regular Doctors and Super Admin. All `SUPER_ADMIN` bypasses in clinical queries and `assertTenantAccess()` were removed.
   - **Context 2 (Administrative Portal)**: `getAllDoctorsAndClinics()` and `getDoctorAdministrativeOverview(doctorId)` require `requireSuperAdmin()` and return only per-doctor aggregate counts and timestamps without exposing clinical records.
3. **Database-Level Security (RLS vs Server-Enforced Prisma)**:
   - Because the application connects to PostgreSQL via a single pooled `DATABASE_URL` (Neon PgBouncer) with stateless HMAC session cookies rather than per-user DB roles, connection-pooled `SET LOCAL` RLS is not used; instead, all clinical data access is strictly enforced on the server via `getTenantContext()` + `getClinicalPatientScope` / `getClinicalDoctorScope` and verified by automated cross-doctor isolation tests.
