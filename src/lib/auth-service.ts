import { db, ensureDbSchema } from "@/lib/db";
import {
  constantTimeCompare,
  createSession,
  getAuthorizedSuperAdminEmail,
  isAuthorizedSuperAdminIdentity,
} from "@/lib/auth";
import { createMfaLoginChallenge } from "@/lib/mfa";
import { recordAuditLog } from "@/lib/audit";
import {
  verifyFirebaseIdToken,
  setDoctorCustomClaims,
  syncDoctorLifecycleToFirestore,
  executeAtomicFirestoreBootstrap,
  isFirestoreBootstrapInitialized,
  isFirebaseAdminConfigured,
} from "@/lib/firebase-admin";
import {
  doctorRegistrationSchema,
  superAdminBootstrapSchema,
} from "@/lib/validations";

export type AuthServiceOutcome = {
  ok: boolean;
  status: number;
  code?: string;
  message?: string;
  error?: string;
  role?: string;
  isSuperAdmin?: boolean;
  doctorId?: string;
  tenantId?: string;
  redirectTo?: string;
  rejectionReason?: string | null;
  mfaRequired?: boolean;
  mfaMethods?: {
    passkey: boolean;
    totp: boolean;
    recovery: boolean;
  };
};

/**
 * Checks whether the one-time Super Admin bootstrap has already been completed.
 */
export async function getSuperAdminBootstrapStatus() {
  await ensureDbSchema();

  const [bootstrapRow, existingFirebaseSuperAdmin, firestoreInitialized] = await Promise.all([
    db.systemBootstrap.findUnique({ where: { id: "bootstrap_singleton" } }),
    db.doctor.count({
      where: {
        role: "SUPER_ADMIN",
        active: true,
        firebaseUid: { not: null },
      },
    }),
    isFirestoreBootstrapInitialized().catch(() => null),
  ]);

  const initialized = Boolean(
    bootstrapRow?.initialized ||
      existingFirebaseSuperAdmin > 0 ||
      firestoreInitialized === true
  );

  return {
    initialized,
    adminSdkConfigured: isFirebaseAdminConfigured(),
    bootstrapSecretConfigured: Boolean(
      (process.env.SUPER_ADMIN_BOOTSTRAP_SECRET || "").trim().length >= 16
    ),
  };
}

/**
 * Executes atomic, one-time initial Super Admin creation protected by a server-side secret,
 * Firebase ID token verification, email verification check, and Custom Claims assignment.
 */
export async function bootstrapInitialSuperAdmin(
  input: { idToken: string; bootstrapSecret: string; fullName?: string },
  ipAddress?: string | null
): Promise<AuthServiceOutcome> {
  await ensureDbSchema();

  const parsed = superAdminBootstrapSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      error: parsed.error.issues[0]?.message || "Invalid bootstrap payload.",
    };
  }

  const expectedSecret = (process.env.SUPER_ADMIN_BOOTSTRAP_SECRET || "").trim();
  if (!expectedSecret || expectedSecret.length < 16) {
    return {
      ok: false,
      status: 503,
      code: "BOOTSTRAP_SECRET_UNCONFIGURED",
      error: "Super Admin bootstrap secret is not configured in server environment variables.",
    };
  }

  if (!constantTimeCompare(parsed.data.bootstrapSecret.trim(), expectedSecret)) {
    await recordAuditLog({
      actorUid: "anonymous",
      eventType: "BOOTSTRAP_REJECTED",
      outcome: "DENIED",
      metadata: { reason: "invalid_bootstrap_secret" },
      ipAddress,
    });
    return {
      ok: false,
      status: 403,
      code: "INVALID_BOOTSTRAP_SECRET",
      error: "Invalid bootstrap authorization secret.",
    };
  }

  // Verify Firebase ID token cryptographically
  let identity;
  try {
    identity = await verifyFirebaseIdToken(parsed.data.idToken, true);
  } catch (err: any) {
    await recordAuditLog({
      actorUid: "anonymous",
      eventType: "BOOTSTRAP_REJECTED",
      outcome: "DENIED",
      metadata: { reason: "invalid_firebase_token" },
      ipAddress,
    });
    return {
      ok: false,
      status: 401,
      code: "INVALID_TOKEN",
      error: err?.message || "Invalid or expired Firebase authentication token.",
    };
  }

  if (!identity.emailVerified) {
    await recordAuditLog({
      actorUid: identity.uid,
      eventType: "BOOTSTRAP_REJECTED",
      outcome: "DENIED",
      metadata: { reason: "email_not_verified", email: identity.email },
      ipAddress,
    });
    return {
      ok: false,
      status: 403,
      code: "EMAIL_NOT_VERIFIED",
      error: "A verified Google or verified email account is required for Super Admin initialization.",
    };
  }

  // Verify bootstrap lock in Firestore first if Admin SDK is active
  const fsInit = await isFirestoreBootstrapInitialized().catch(() => null);
  if (fsInit === true) {
    await recordAuditLog({
      actorUid: identity.uid,
      eventType: "BOOTSTRAP_REJECTED",
      outcome: "DENIED",
      metadata: { reason: "firestore_bootstrap_already_initialized" },
      ipAddress,
    });
    return {
      ok: false,
      status: 409,
      code: "ALREADY_INITIALIZED",
      error: "Super Admin bootstrap is permanently disabled. An initial Super Admin already exists.",
    };
  }

  if (!isAuthorizedSuperAdminIdentity(identity.email)) {
    await recordAuditLog({
      actorUid: identity.uid,
      eventType: "BOOTSTRAP_REJECTED",
      outcome: "DENIED",
      metadata: { reason: "unauthorized_super_admin_email", email: identity.email },
      ipAddress,
    });
    return {
      ok: false,
      status: 403,
      code: "SUPER_ADMIN_IDENTITY_MISMATCH",
      error: "Access Denied: Only the authorized Super Admin Google account can initialize Super Admin access.",
    };
  }

  const superAdminTenantId = "tenant-superadmin";
  const displayName =
    parsed.data.fullName?.trim() ||
    identity.name ||
    "HomeoRx Super Administrator";

  let doctorRecordId = "";

  try {
    // Atomic Prisma transaction with conditional claim preventing concurrent bootstrap race conditions
    const result = await db.$transaction(async (tx) => {
      await tx.systemBootstrap.upsert({
        where: { id: "bootstrap_singleton" },
        update: {},
        create: { id: "bootstrap_singleton", initialized: false },
      });

      const claimed = await tx.systemBootstrap.updateMany({
        where: { id: "bootstrap_singleton", initialized: false },
        data: {
          initialized: true,
          superAdminUid: identity.uid,
          initializedAt: new Date(),
        },
      });
      if (claimed.count !== 1) {
        throw new Error("BOOTSTRAP_ALREADY_INITIALIZED");
      }

      const [existingSuperCount, otherSuperCount] = await Promise.all([
        tx.doctor.count({
          where: {
            role: "SUPER_ADMIN",
            active: true,
            firebaseUid: { not: null },
          },
        }),
        tx.doctor.count({
          where: {
            role: "SUPER_ADMIN",
            active: true,
            email: { not: identity.email },
          },
        }),
      ]);
      if (existingSuperCount > 0 || otherSuperCount > 0) {
        throw new Error("BOOTSTRAP_ALREADY_INITIALIZED");
      }

      await tx.tenant.upsert({
        where: { id: superAdminTenantId },
        update: {
          accountStatus: "active",
          ownerUid: identity.uid,
          email: identity.email,
        },
        create: {
          id: superAdminTenantId,
          name: "HomeoRx SaaS Central Administration",
          clinicName: "HomeoRx Central Administration",
          email: identity.email,
          ownerUid: identity.uid,
          currency: "PKR",
          accountStatus: "active",
        },
      });

      const existingByEmail = await tx.doctor.findUnique({
        where: { email: identity.email },
      });

      const doctor = existingByEmail
        ? await tx.doctor.update({
            where: { id: existingByEmail.id },
            data: {
              firebaseUid: identity.uid,
              googleEmail: identity.googleEmail || existingByEmail.googleEmail,
              emailVerified: true,
              name: displayName,
              role: "SUPER_ADMIN",
              status: "APPROVED",
              accountStatus: "active",
              active: true,
              tenantId: superAdminTenantId,
              accountStatusUpdatedAt: new Date(),
              accountStatusUpdatedBy: identity.uid,
            },
          })
        : await tx.doctor.create({
            data: {
              firebaseUid: identity.uid,
              tenantId: superAdminTenantId,
              name: displayName,
              qualification: "Chief Medical Officer & Platform Administrator",
              registrationNumber: "HOM-ADMIN-001",
              email: identity.email,
              googleEmail: identity.googleEmail || null,
              emailVerified: true,
              role: "SUPER_ADMIN",
              status: "APPROVED",
              accountStatus: "active",
              active: true,
              accountStatusUpdatedAt: new Date(),
              accountStatusUpdatedBy: identity.uid,
            },
          });

      await tx.systemBootstrap.upsert({
        where: { id: "bootstrap_singleton" },
        update: {
          initialized: true,
          superAdminUid: identity.uid,
          superAdminDoctorId: doctor.id,
          initializedAt: new Date(),
        },
        create: {
          id: "bootstrap_singleton",
          initialized: true,
          superAdminUid: identity.uid,
          superAdminDoctorId: doctor.id,
          initializedAt: new Date(),
        },
      });

      return doctor;
    });

    doctorRecordId = result.id;
  } catch (err: any) {
    if (err?.message === "BOOTSTRAP_ALREADY_INITIALIZED") {
      await recordAuditLog({
        actorUid: identity.uid,
        eventType: "BOOTSTRAP_REJECTED",
        outcome: "DENIED",
        metadata: { reason: "concurrent_or_repeat_attempt" },
        ipAddress,
      });
      return {
        ok: false,
        status: 409,
        code: "ALREADY_INITIALIZED",
        error: "Super Admin bootstrap is permanently disabled. Initial Super Admin already exists.",
      };
    }
    throw err;
  }

  // Assign authoritative Firebase Custom Claims & Firestore lock
  const claimsResult = await setDoctorCustomClaims(identity.uid, {
    role: "SUPER_ADMIN",
    accountStatus: "active",
    tenantId: superAdminTenantId,
  });

  await executeAtomicFirestoreBootstrap({
    uid: identity.uid,
    email: identity.email,
    displayName,
    tenantId: superAdminTenantId,
  }).catch((err) => {
    if (err?.message === "BOOTSTRAP_ALREADY_INITIALIZED") {
      console.warn("[Bootstrap] Firestore bootstrap already initialized.");
    } else {
      console.warn("[Bootstrap] Firestore sync note:", err?.message || err);
    }
  });

  await recordAuditLog({
    actorUid: identity.uid,
    targetUid: identity.uid,
    eventType: "INITIAL_SUPER_ADMIN_CREATED",
    outcome: "SUCCESS",
    metadata: {
      email: identity.email,
      claimsSynced: claimsResult.synced,
      doctorId: doctorRecordId,
    },
    ipAddress,
  });

  await createSession(doctorRecordId);

  return {
    ok: true,
    status: 201,
    code: "SUPER_ADMIN_BOOTSTRAPPED",
    message: "Initial Super Admin initialized successfully. Public bootstrap is now permanently disabled.",
    role: "SUPER_ADMIN",
    isSuperAdmin: true,
    doctorId: doctorRecordId,
    tenantId: superAdminTenantId,
    redirectTo: "/admin",
  };
}

/**
 * Registers a new doctor account from a verified Firebase ID token.
 * Always forces role=DOCTOR, status=PENDING, accountStatus=pending_approval, active=false.
 * Denies workspace session issuance until approved by Super Admin.
 */
export async function registerDoctorFromFirebase(
  input: Record<string, any>,
  ipAddress?: string | null
): Promise<AuthServiceOutcome> {
  await ensureDbSchema();

  const parsed = doctorRegistrationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      error: parsed.error.issues[0]?.message || "Please complete all required registration fields.",
    };
  }

  let identity;
  try {
    identity = await verifyFirebaseIdToken(parsed.data.idToken, true);
  } catch (err: any) {
    return {
      ok: false,
      status: 401,
      code: "INVALID_TOKEN",
      error: err?.message || "Invalid or expired Firebase verification token.",
    };
  }

  const data = parsed.data;
  const authEmail = identity.email.trim().toLowerCase();
  const professionalEmail = data.professionalEmail.trim().toLowerCase();
  const verifiedGoogleEmail = identity.googleEmail?.trim().toLowerCase() || null;

  if (
    authEmail === getAuthorizedSuperAdminEmail() ||
    professionalEmail === getAuthorizedSuperAdminEmail()
  ) {
    return {
      ok: false,
      status: 403,
      code: "RESERVED_EMAIL",
      error: "This email is reserved for platform administration. Please sign in via the login page.",
    };
  }

  // Prevent duplicate accounts across UID or email
  const existing = await db.doctor.findFirst({
    where: {
      OR: [
        { firebaseUid: identity.uid },
        { email: authEmail },
        { email: professionalEmail },
      ],
    },
  });

  if (existing) {
    return {
      ok: false,
      status: 409,
      code: "DUPLICATE_ACCOUNT",
      error:
        existing.status === "PENDING" || existing.accountStatus === "pending_approval"
          ? "A registration request for this account is already submitted and pending Super Admin approval."
          : "An account with this email or Google identity is already registered. Please sign in instead.",
    };
  }

  const created = await db.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        name: data.clinicName,
        clinicName: data.clinicName,
        address: data.clinicAddress,
        country: data.country,
        ownerUid: identity.uid,
        phone: data.phone,
        whatsapp: data.phone,
        email: professionalEmail,
        currency: "PKR",
        prescriptionHeader: `${data.clinicName.toUpperCase()} — HOMEOPATHIC HEALTHCARE`,
        prescriptionFooter: "Classical Homeopathy • ہومیوپیتھک علاج: قدرتی، محفوظ اور مستقل",
        accountStatus: "pending_approval",
      },
    });

    const doctor = await tx.doctor.create({
      data: {
        firebaseUid: identity.uid,
        tenantId: tenant.id,
        name: data.fullName,
        qualification: data.qualification,
        registrationNumber: data.registrationNumber,
        email: authEmail,
        googleEmail: verifiedGoogleEmail,
        emailVerified: identity.emailVerified,
        phone: data.phone,
        clinicAddress: data.clinicAddress,
        country: data.country,
        avatar: identity.picture || null,
        role: "DOCTOR", // Server-enforced role; client input ignored
        status: "PENDING", // Server-enforced status
        accountStatus: "pending_approval",
        active: false, // Workspace access denied until Super Admin approves
      },
    });

    const regReq = await tx.registrationRequest.create({
      data: {
        uid: identity.uid,
        doctorId: doctor.id,
        tenantId: tenant.id,
        fullName: data.fullName,
        email: professionalEmail,
        googleEmail: verifiedGoogleEmail,
        phone: data.phone,
        qualifications: data.qualification,
        registrationNumber: data.registrationNumber,
        clinicName: data.clinicName,
        clinicAddress: data.clinicAddress,
        country: data.country,
        emailVerified: identity.emailVerified,
        status: "PENDING",
      },
    });

    return { tenant, doctor, regReq };
  });

  // Assign non-active DOCTOR custom claim
  await setDoctorCustomClaims(identity.uid, {
    role: "DOCTOR",
    accountStatus: "pending_approval",
    tenantId: created.tenant.id,
  });

  await syncDoctorLifecycleToFirestore({
    uid: identity.uid,
    email: authEmail,
    displayName: data.fullName,
    role: "DOCTOR",
    accountStatus: "pending_approval",
    status: "PENDING",
    emailVerified: identity.emailVerified,
    tenantId: created.tenant.id,
    clinicName: data.clinicName,
    clinicAddress: data.clinicAddress,
    country: data.country,
    phone: data.phone,
    qualifications: data.qualification,
    registrationNumber: data.registrationNumber,
    googleEmail: verifiedGoogleEmail,
    requestId: created.regReq.id,
  }).catch((err) => {
    console.warn("[Register] Firestore sync note:", err?.message || err);
  });

  await recordAuditLog({
    actorUid: identity.uid,
    targetUid: identity.uid,
    eventType: "DOCTOR_REGISTRATION_SUBMITTED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: created.doctor.id,
      tenantId: created.tenant.id,
      clinicName: data.clinicName,
      emailVerified: identity.emailVerified,
      provider: identity.signInProvider || "password",
    },
    ipAddress,
  });

  return {
    ok: true,
    status: 201,
    code: "PENDING_APPROVAL",
    doctorId: created.doctor.id,
    tenantId: created.tenant.id,
    message:
      "Your registration has been submitted successfully. Your account is pending Super Admin approval. You will receive access once your application has been approved.",
  };
}

/**
 * Authenticates an existing approved doctor or Super Admin using a verified Firebase ID token.
 * Enforces email verification, DB approval status, suspension checks, and Custom Claims alignment.
 */
export async function authenticateWithFirebaseToken(
  idToken: string,
  ipAddress?: string | null
): Promise<AuthServiceOutcome> {
  await ensureDbSchema();

  let identity;
  try {
    identity = await verifyFirebaseIdToken(idToken, true);
  } catch (err: any) {
    const isRevoked = String(err?.code || err?.message || "").includes("revoked");
    await recordAuditLog({
      actorUid: "anonymous",
      eventType: "LOGIN_DENIED",
      outcome: "DENIED",
      metadata: { reason: isRevoked ? "token_revoked" : "invalid_id_token" },
      ipAddress,
    });
    return {
      ok: false,
      status: 401,
      code: isRevoked ? "SESSION_REVOKED" : "INVALID_TOKEN",
      error: isRevoked
        ? "Your session has been revoked. Please sign in again or contact the administrator."
        : "Authentication verification failed. Please sign in again.",
    };
  }

  if (!identity.emailVerified) {
    await recordAuditLog({
      actorUid: identity.uid,
      eventType: "LOGIN_DENIED",
      outcome: "DENIED",
      metadata: { reason: "email_not_verified", email: identity.email },
      ipAddress,
    });
    return {
      ok: false,
      status: 403,
      code: "EMAIL_NOT_VERIFIED",
      error: "Please verify your email address using the verification link sent to your inbox before signing in.",
    };
  }

  // Strictly match by authoritative firebaseUid first
  let doctor = await db.doctor.findUnique({
    where: { firebaseUid: identity.uid },
    include: { tenant: true, registrationRequest: true },
  });
  let firstLoginSuperAdminBound = false;

  // Safe migration binding ONLY for an existing verified profile without a firebaseUid yet (never auto-creates accounts or elevates roles)
  if (!doctor) {
    const byEmail = await db.doctor.findUnique({
      where: { email: identity.email },
      include: { tenant: true, registrationRequest: true },
    });

    if (byEmail && !byEmail.firebaseUid && byEmail.email !== "dr.demo@homeorx.health" && byEmail.email !== "admin@homeorx.health") {
      const isApprovedSuperAdmin =
        byEmail.role === "SUPER_ADMIN" &&
        byEmail.status === "APPROVED" &&
        byEmail.accountStatus === "active" &&
        byEmail.active;

      try {
        doctor = await db.$transaction(async (tx) => {
          if (isApprovedSuperAdmin) {
            const [otherBoundSuper, boot] = await Promise.all([
              tx.doctor.count({
                where: {
                  role: "SUPER_ADMIN",
                  active: true,
                  id: { not: byEmail.id },
                  firebaseUid: { not: null },
                },
              }),
              tx.systemBootstrap.findUnique({
                where: { id: "bootstrap_singleton" },
              }),
            ]);

            if (
              otherBoundSuper > 0 ||
              (boot?.initialized && boot.superAdminUid && boot.superAdminUid !== identity.uid)
            ) {
              throw new Error("SUPER_ADMIN_ALREADY_BOUND");
            }
          }

          const claimed = await tx.doctor.updateMany({
            where: { id: byEmail.id, firebaseUid: null },
            data: {
              firebaseUid: identity.uid,
              emailVerified: true,
              googleEmail: identity.googleEmail || byEmail.googleEmail,
            },
          });

          if (claimed.count !== 1) {
            const current = await tx.doctor.findUnique({
              where: { id: byEmail.id },
              include: { tenant: true, registrationRequest: true },
            });
            if (!current || current.firebaseUid !== identity.uid) {
              throw new Error("UID_MISMATCH_CONCURRENT");
            }
            return current;
          }

          if (isApprovedSuperAdmin) {
            await tx.tenant.update({
              where: { id: byEmail.tenantId },
              data: { ownerUid: identity.uid },
            });
            const existingBoot = await tx.systemBootstrap.findUnique({
              where: { id: "bootstrap_singleton" },
            });
            await tx.systemBootstrap.upsert({
              where: { id: "bootstrap_singleton" },
              update: {
                initialized: true,
                superAdminUid: identity.uid,
                superAdminDoctorId: byEmail.id,
                initializedAt: existingBoot?.initializedAt ?? new Date(),
              },
              create: {
                id: "bootstrap_singleton",
                initialized: true,
                superAdminUid: identity.uid,
                superAdminDoctorId: byEmail.id,
                initializedAt: new Date(),
              },
            });
          }

          return await tx.doctor.findUniqueOrThrow({
            where: { id: byEmail.id },
            include: { tenant: true, registrationRequest: true },
          });
        });

        if (isApprovedSuperAdmin) {
          firstLoginSuperAdminBound = true;
        }
      } catch (err: any) {
        if (err?.message === "SUPER_ADMIN_ALREADY_BOUND" || err?.message === "UID_MISMATCH_CONCURRENT") {
          await recordAuditLog({
            actorUid: identity.uid,
            eventType: "LOGIN_DENIED",
            outcome: "DENIED",
            metadata: { reason: "super_admin_conflict", email: identity.email },
            ipAddress,
          });
          return {
            ok: false,
            status: 403,
            code: "UID_MISMATCH",
            error: "Super Admin identity conflict detected. Duplicate Super Admin binding is prohibited.",
          };
        }
        throw err;
      }
    } else if (byEmail && byEmail.firebaseUid && byEmail.firebaseUid !== identity.uid) {
      await recordAuditLog({
        actorUid: identity.uid,
        targetUid: byEmail.firebaseUid,
        eventType: "LOGIN_DENIED",
        outcome: "DENIED",
        metadata: { reason: "uid_mismatch_duplicate_email", email: identity.email },
        ipAddress,
      });
      return {
        ok: false,
        status: 403,
        code: "UID_MISMATCH",
        error: "This email is linked to a different verified authentication provider. Please sign in using your linked method.",
      };
    }
  }

  if (!doctor) {
    await recordAuditLog({
      actorUid: identity.uid,
      eventType: "LOGIN_DENIED",
      outcome: "DENIED",
      metadata: { reason: "no_profile", email: identity.email },
      ipAddress,
    });
    return {
      ok: false,
      status: 403,
      code: "NO_PROFILE",
      error:
        "Access Denied: This Google account is not registered or authorized to access HomeoRx. Please contact the clinic administrator.",
    };
  }

  // Enforce Super Admin Identity Lock before issuing any session or claims
  if (doctor.role === "SUPER_ADMIN") {
    const normalizedIdentityEmail = identity.email.trim().toLowerCase();
    const normalizedDoctorEmail = doctor.email.trim().toLowerCase();
    const normalizedGoogleEmail = (identity.googleEmail || "").trim().toLowerCase();
    const emailMatchesLock =
      isAuthorizedSuperAdminIdentity(normalizedIdentityEmail) &&
      isAuthorizedSuperAdminIdentity(normalizedDoctorEmail) &&
      (!normalizedGoogleEmail || isAuthorizedSuperAdminIdentity(normalizedGoogleEmail));

    if (!emailMatchesLock || doctor.tenantId !== "tenant-superadmin") {
      if (identity.claims.role === "SUPER_ADMIN") {
        await setDoctorCustomClaims(identity.uid, {
          role: "DOCTOR",
          accountStatus: "suspended",
          tenantId: doctor.tenantId,
        }).catch(() => {});
      }
      await recordAuditLog({
        actorUid: identity.uid,
        targetUid: identity.uid,
        eventType: "LOGIN_DENIED",
        outcome: "DENIED",
        metadata: { reason: "super_admin_identity_lock", email: identity.email },
        ipAddress,
      });
      return {
        ok: false,
        status: 403,
        code: "SUPER_ADMIN_IDENTITY_MISMATCH",
        error:
          "Access Denied: This Google account is not authorized for Super Admin access.",
      };
    }
  }

  // Explicitly block legacy seeded demo/default accounts
  if (doctor.email === "dr.demo@homeorx.health" || doctor.email === "admin@homeorx.health") {
    return {
      ok: false,
      status: 403,
      code: "DEMO_DISABLED",
      error: "Demo and default accounts have been permanently disabled for security.",
    };
  }

  if (doctor.status === "PENDING" || doctor.accountStatus === "pending_approval") {
    if (identity.claims.accountStatus === "active" || identity.claims.role === "SUPER_ADMIN") {
      await setDoctorCustomClaims(identity.uid, {
        role: "DOCTOR",
        accountStatus: "pending_approval",
        tenantId: doctor.tenantId,
      }).catch(() => {});
    }
    await recordAuditLog({
      actorUid: identity.uid,
      targetUid: identity.uid,
      eventType: "LOGIN_DENIED",
      outcome: "DENIED",
      metadata: { reason: "pending_approval", email: doctor.email },
      ipAddress,
    });
    return {
      ok: false,
      status: 403,
      code: "PENDING_APPROVAL",
      error:
        "Your registration has been submitted successfully. Your account is pending Super Admin approval. You will receive access once your application has been approved.",
    };
  }

  if (doctor.status === "REJECTED" || doctor.accountStatus === "rejected") {
    if (identity.claims.accountStatus === "active" || identity.claims.role === "SUPER_ADMIN") {
      await setDoctorCustomClaims(identity.uid, {
        role: "DOCTOR",
        accountStatus: "rejected",
        tenantId: doctor.tenantId,
      }).catch(() => {});
    }
    await recordAuditLog({
      actorUid: identity.uid,
      targetUid: identity.uid,
      eventType: "LOGIN_DENIED",
      outcome: "DENIED",
      metadata: { reason: "account_rejected", email: doctor.email },
      ipAddress,
    });
    return {
      ok: false,
      status: 403,
      code: "REJECTED",
      rejectionReason: doctor.rejectionReason,
      error: doctor.rejectionReason
        ? `Your registration request was declined: ${doctor.rejectionReason}`
        : "Your registration request was declined by the platform administrator.",
    };
  }

  if (
    doctor.status === "SUSPENDED" ||
    doctor.accountStatus === "suspended" ||
    !doctor.active ||
    doctor.tenant?.accountStatus !== "active"
  ) {
    if (identity.claims.accountStatus === "active" || identity.claims.role === "SUPER_ADMIN") {
      await setDoctorCustomClaims(identity.uid, {
        role: "DOCTOR",
        accountStatus: "suspended",
        tenantId: doctor.tenantId,
      }).catch(() => {});
    }
    await recordAuditLog({
      actorUid: identity.uid,
      targetUid: identity.uid,
      eventType: "LOGIN_DENIED",
      outcome: "DENIED",
      metadata: {
        reason: doctor.tenant?.accountStatus !== "active" ? "tenant_inactive" : "account_suspended",
        email: doctor.email,
      },
      ipAddress,
    });
    return {
      ok: false,
      status: 403,
      code: "SUSPENDED",
      error:
        doctor.tenant?.accountStatus !== "active"
          ? "This clinic workspace is currently inactive. Please contact the Super Administrator."
          : "This clinical account has been suspended. Please contact the Super Administrator.",
    };
  }

  // Ensure DB verification and lastLogin metadata stay synchronized
  await db.doctor.update({
    where: { id: doctor.id },
    data: {
      emailVerified: true,
      googleEmail: identity.googleEmail || doctor.googleEmail,
      lastLoginAt: new Date(),
    },
  });

  // Synchronize Custom Claims if out of date
  if (
    firstLoginSuperAdminBound ||
    identity.claims.role !== doctor.role ||
    identity.claims.accountStatus !== "active" ||
    identity.claims.tenantId !== doctor.tenantId
  ) {
    await setDoctorCustomClaims(identity.uid, {
      role: doctor.role as "SUPER_ADMIN" | "ADMIN" | "DOCTOR",
      accountStatus: "active",
      tenantId: doctor.tenantId,
    }).catch(() => {});
  }

  // Execute idempotent Firestore bootstrap only if not already initialized in PostgreSQL
  if (
    doctor.role === "SUPER_ADMIN" &&
    doctor.status === "APPROVED" &&
    doctor.accountStatus === "active" &&
    doctor.active &&
    identity.emailVerified
  ) {
    const localBoot = firstLoginSuperAdminBound
      ? null
      : await db.systemBootstrap.findUnique({
          where: { id: "bootstrap_singleton" },
          select: { initialized: true },
        });
    const fsInitialized = firstLoginSuperAdminBound
      ? false
      : localBoot?.initialized
      ? true
      : await isFirestoreBootstrapInitialized().catch(() => true);

    if (firstLoginSuperAdminBound || fsInitialized === false) {
      try {
        await executeAtomicFirestoreBootstrap(
          {
            uid: identity.uid,
            email: doctor.email,
            displayName: doctor.name || identity.name || "HomeoRx Super Administrator",
            tenantId: doctor.tenantId,
            clinicName: doctor.tenant.clinicName || doctor.tenant.name,
          },
          { allowSameUidReconcile: true }
        );
      } catch (err: any) {
        if (err?.message === "BOOTSTRAP_ALREADY_INITIALIZED") {
          await recordAuditLog({
            actorUid: identity.uid,
            eventType: "LOGIN_DENIED",
            outcome: "DENIED",
            metadata: { reason: "firestore_duplicate_super_admin", email: doctor.email },
            ipAddress,
          });
          return {
            ok: false,
            status: 409,
            code: "ALREADY_INITIALIZED",
            error: "A different Super Admin is already bound in Firestore.",
          };
        }
        console.warn("[Auth] Super Admin Firestore bootstrap reconcile note:", err?.message || err);
      }
    }
  }

  // Enforce MFA second-factor gate when Passkey or TOTP is enrolled
  const passkeyCount = await db.webAuthnCredential.count({
    where: { doctorId: doctor.id },
  });
  let hasRecoveryCodes = false;
  if (doctor.recoveryCodesHashed) {
    try {
      const parsed = JSON.parse(doctor.recoveryCodesHashed);
      hasRecoveryCodes = Array.isArray(parsed) && parsed.length > 0;
    } catch {
      hasRecoveryCodes = false;
    }
  }

  if (passkeyCount > 0 || doctor.totpEnabled) {
    await createMfaLoginChallenge({
      id: doctor.id,
      role: doctor.role,
      email: doctor.email,
    });

    await recordAuditLog({
      actorUid: identity.uid,
      targetUid: identity.uid,
      eventType: "MFA_CHALLENGE_ISSUED",
      outcome: "SUCCESS",
      metadata: {
        role: doctor.role,
        passkey: passkeyCount > 0,
        totp: doctor.totpEnabled,
      },
      ipAddress,
    });

    return {
      ok: true,
      status: 200,
      code: "MFA_REQUIRED",
      mfaRequired: true,
      mfaMethods: {
        passkey: passkeyCount > 0,
        totp: doctor.totpEnabled,
        recovery: hasRecoveryCodes,
      },
      role: doctor.role,
      isSuperAdmin: doctor.role === "SUPER_ADMIN",
    };
  }

  await createSession(doctor.id);

  await recordAuditLog({
    actorUid: identity.uid,
    targetUid: identity.uid,
    eventType: "LOGIN_SUCCESS",
    outcome: "SUCCESS",
    metadata: {
      role: doctor.role,
      tenantId: doctor.tenantId,
      provider: identity.signInProvider || "password",
    },
    ipAddress,
  });

  return {
    ok: true,
    status: 200,
    code: "AUTHENTICATED",
    role: doctor.role,
    isSuperAdmin: doctor.role === "SUPER_ADMIN",
    doctorId: doctor.id,
    tenantId: doctor.tenantId,
    redirectTo: "/dashboard",
  };
}
