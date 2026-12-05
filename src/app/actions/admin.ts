"use server";

import { db, ensureDbSchema } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import {
  setDoctorCustomClaims,
  revokeDoctorFirebaseAccess,
  syncDoctorLifecycleToFirestore,
} from "@/lib/firebase-admin";
import { AccountStatus } from "@/lib/account-lifecycle";
import {
  reconcileExpiredSubscriptions,
  resolveDoctorSubscriptionState,
} from "@/lib/subscription";
import { revalidatePath } from "next/cache";

export async function getAllDoctorsAndClinics() {
  await ensureDbSchema();
  await requireSuperAdmin();

  await reconcileExpiredSubscriptions().catch(() => {});

  const [doctors, patientCounts, rxCounts, latestRxByDoctor] = await Promise.all([
    db.doctor.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        registrationRequest: true,
        tenant: true,
      },
    }),
    db.patient.groupBy({
      by: ["ownerDoctorId"],
      where: { ownerDoctorId: { not: null } },
      _count: { _all: true },
    }),
    db.prescription.groupBy({
      by: ["doctorId"],
      _count: { _all: true },
    }),
    db.prescription.groupBy({
      by: ["doctorId"],
      _max: { createdAt: true },
    }),
  ]);

  const patientCountByDoctor = new Map(
    patientCounts.map((row) => [row.ownerDoctorId as string, row._count._all])
  );
  const rxCountByDoctor = new Map(
    rxCounts.map((row) => [row.doctorId, row._count._all])
  );
  const latestRxDateByDoctor = new Map(
    latestRxByDoctor.map((row) => [row.doctorId, row._max.createdAt || null])
  );

  const now = new Date();

  return doctors.map((doc) => {
    const sub = resolveDoctorSubscriptionState(doc, now);
    const rxLast = latestRxDateByDoctor.get(doc.id);
    const lastActivityAt =
      rxLast && (!doc.lastLoginAt || rxLast > doc.lastLoginAt)
        ? rxLast
        : doc.lastLoginAt;

    return {
      id: doc.id,
      firebaseUid: doc.firebaseUid,
      name: doc.name,
      email: doc.email,
      googleEmail: doc.googleEmail || doc.registrationRequest?.googleEmail || null,
      emailVerified: doc.emailVerified,
      phone: doc.phone,
      qualification: doc.qualification,
      registrationNumber: doc.registrationNumber,
      clinicAddress: doc.clinicAddress || doc.tenant?.address || "",
      country: doc.country || doc.tenant?.country || "",
      role: doc.role,
      status: doc.status,
      accountStatus: doc.accountStatus as AccountStatus,
      rejectionReason: doc.rejectionReason || doc.registrationRequest?.rejectionReason,
      reviewedBy: doc.registrationRequest?.reviewedBy || doc.accountStatusUpdatedBy,
      reviewedAt: doc.registrationRequest?.reviewedAt || doc.accountStatusUpdatedAt,
      submittedAt: doc.registrationRequest?.submittedAt || doc.createdAt,
      active: doc.active,
      createdAt: doc.createdAt,
      lastLoginAt: doc.lastLoginAt,
      lastActivityAt,
      clinicId: doc.tenant?.id || doc.tenantId,
      clinicName: doc.tenant?.clinicName || doc.tenant?.name || "Clinic",
      totalPatients: patientCountByDoctor.get(doc.id) || 0,
      totalPrescriptions: rxCountByDoctor.get(doc.id) || 0,
      planCode: sub.planCode,
      planName: sub.planName,
      planType: sub.planType,
      subscriptionStatus: sub.effectiveStatus,
      subscriptionExpiryAt: sub.expiryAt,
      daysRemaining: sub.daysRemaining,
      isExpiringSoon: sub.isExpiringSoon,
      paidFeaturesRestricted: sub.paidFeaturesRestricted,
      loginDisabledUntil: doc.loginDisabledUntil,
    };
  });
}

/**
 * Super Admin Administrative Context Only:
 * Returns aggregate statistics for a single selected doctor without exposing
 * any patient records, prescription details, or clinical notes.
 */
export async function getDoctorAdministrativeOverview(doctorId: string) {
  await ensureDbSchema();
  await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
    include: { tenant: true },
  });

  if (!doctor) {
    throw new Error("Doctor record not found.");
  }

  const [totalPatients, totalPrescriptions, latestPrescription] = await Promise.all([
    db.patient.count({
      where: {
        tenantId: doctor.tenantId,
        ownerDoctorId: doctor.id,
      },
    }),
    db.prescription.count({
      where: {
        tenantId: doctor.tenantId,
        doctorId: doctor.id,
      },
    }),
    db.prescription.findFirst({
      where: {
        tenantId: doctor.tenantId,
        doctorId: doctor.id,
      },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
  ]);

  const lastActivityAt =
    latestPrescription?.createdAt &&
    (!doctor.lastLoginAt || latestPrescription.createdAt > doctor.lastLoginAt)
      ? latestPrescription.createdAt
      : doctor.lastLoginAt;

  return {
    doctorId: doctor.id,
    doctorName: doctor.name,
    email: doctor.email,
    clinicName: doctor.tenant?.clinicName || doctor.tenant?.name || "Clinic",
    role: doctor.role,
    status: doctor.status,
    accountStatus: doctor.accountStatus as AccountStatus,
    totalPatients,
    totalPrescriptions,
    registrationDate: doctor.createdAt,
    lastActivityAt: lastActivityAt || null,
  };
}

export async function getDoctorRegistrationRequests() {
  await ensureDbSchema();
  await requireSuperAdmin();

  const requests = await db.registrationRequest.findMany({
    orderBy: { submittedAt: "desc" },
    include: {
      doctor: true,
      tenant: {
        include: {
          _count: {
            select: {
              patients: true,
              prescriptions: true,
            },
          },
        },
      },
    },
  });

  return requests.map((req) => ({
    id: req.id,
    uid: req.uid,
    doctorId: req.doctorId,
    tenantId: req.tenantId,
    fullName: req.fullName,
    email: req.email,
    googleEmail: req.googleEmail,
    phone: req.phone,
    qualifications: req.qualifications,
    registrationNumber: req.registrationNumber,
    clinicName: req.clinicName,
    clinicAddress: req.clinicAddress,
    country: req.country,
    emailVerified: req.emailVerified,
    status: req.status,
    submittedAt: req.submittedAt,
    reviewedBy: req.reviewedBy,
    reviewedAt: req.reviewedAt,
    rejectionReason: req.rejectionReason,
    doctorActive: req.doctor.active,
    accountStatus: req.doctor.accountStatus,
    totalPatients: req.tenant._count.patients,
    totalPrescriptions: req.tenant._count.prescriptions,
  }));
}

/**
 * Super Admin approves a pending doctor registration atomically.
 * Assigns DOCTOR Custom Claim, activates clinic/tenant, syncs Firestore, and logs event.
 */
export async function approveDoctorUpgrade(doctorId: string, approvalNote?: string) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  if (admin.doctor.id === doctorId) {
    throw new Error("Self-approval operation is prohibited.");
  }

  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
    include: { tenant: true, registrationRequest: true },
  });

  if (!doctor) throw new Error("Doctor record not found.");
  if (doctor.role === "SUPER_ADMIN") throw new Error("Cannot modify Super Admin via doctor approval.");

  const now = new Date();
  const ref = approvalNote?.trim() || "SUPER_ADMIN_APPROVED";

  await db.$transaction(async (tx) => {
    await tx.doctor.update({
      where: { id: doctor.id },
      data: {
        role: "DOCTOR",
        status: "APPROVED",
        active: true,
        accountStatus: "active",
        accountStatusUpdatedAt: now,
        accountStatusUpdatedBy: admin.actorUid,
        rejectionReason: null,
        paymentReference: ref,
      },
    });

    await tx.tenant.update({
      where: { id: doctor.tenantId },
      data: {
        accountStatus: "active",
        accountStatusUpdatedAt: now,
        accountStatusUpdatedBy: admin.actorUid,
        rejectionReason: null,
        paymentReference: ref,
      },
    });

    if (doctor.registrationRequest) {
      await tx.registrationRequest.update({
        where: { id: doctor.registrationRequest.id },
        data: {
          status: "APPROVED",
          reviewedBy: admin.actorUid,
          reviewedAt: now,
          rejectionReason: null,
        },
      });
    }
  });

  if (doctor.firebaseUid) {
    await setDoctorCustomClaims(doctor.firebaseUid, {
      role: "DOCTOR",
      accountStatus: "active",
      tenantId: doctor.tenantId,
    }).catch((err) => console.warn("[Admin] Custom claims sync note:", err?.message));

    await revokeDoctorFirebaseAccess(doctor.firebaseUid, false).catch(() => {});

    await syncDoctorLifecycleToFirestore({
      uid: doctor.firebaseUid,
      email: doctor.email,
      displayName: doctor.name,
      role: "DOCTOR",
      accountStatus: "active",
      status: "APPROVED",
      emailVerified: doctor.emailVerified,
      tenantId: doctor.tenantId,
      clinicName: doctor.tenant.clinicName || doctor.tenant.name,
      clinicAddress: doctor.clinicAddress || doctor.tenant.address,
      country: doctor.country || doctor.tenant.country,
      phone: doctor.phone,
      qualifications: doctor.qualification,
      registrationNumber: doctor.registrationNumber,
      googleEmail: doctor.googleEmail,
      requestId: doctor.registrationRequest?.id,
      reviewedBy: admin.actorUid,
      rejectionReason: null,
    }).catch(() => {});
  }

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "DOCTOR_APPROVED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      email: doctor.email,
      tenantId: doctor.tenantId,
      note: ref,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/dashboard");
  return { success: true, message: `Doctor ${doctor.name} approved and granted workspace access.` };
}

/**
 * Super Admin rejects a doctor registration atomically with mandatory reason,
 * revoking active tokens and denying workspace access.
 */
export async function rejectDoctorUpgrade(doctorId: string, rejectionReason: string) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const reason = rejectionReason?.trim();
  if (!reason || reason.length < 3) {
    throw new Error("A rejection reason is required.");
  }

  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
    include: { tenant: true, registrationRequest: true },
  });

  if (!doctor) throw new Error("Doctor record not found.");
  if (doctor.role === "SUPER_ADMIN") throw new Error("Cannot reject Super Admin account.");

  const now = new Date();

  await db.$transaction(async (tx) => {
    await tx.doctor.update({
      where: { id: doctor.id },
      data: {
        status: "REJECTED",
        active: false,
        accountStatus: "rejected",
        rejectionReason: reason,
        accountStatusUpdatedAt: now,
        accountStatusUpdatedBy: admin.actorUid,
        revokedAt: now,
        tokenVersion: { increment: 1 },
      },
    });

    await tx.tenant.update({
      where: { id: doctor.tenantId },
      data: {
        accountStatus: "rejected",
        rejectionReason: reason,
        accountStatusUpdatedAt: now,
        accountStatusUpdatedBy: admin.actorUid,
      },
    });

    if (doctor.registrationRequest) {
      await tx.registrationRequest.update({
        where: { id: doctor.registrationRequest.id },
        data: {
          status: "REJECTED",
          reviewedBy: admin.actorUid,
          reviewedAt: now,
          rejectionReason: reason,
        },
      });
    }
  });

  if (doctor.firebaseUid) {
    await setDoctorCustomClaims(doctor.firebaseUid, {
      role: "DOCTOR",
      accountStatus: "rejected",
      tenantId: doctor.tenantId,
    }).catch(() => {});
    await revokeDoctorFirebaseAccess(doctor.firebaseUid, false).catch(() => {});
  }

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "DOCTOR_REJECTED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      email: doctor.email,
      reason,
    },
  });

  revalidatePath("/admin");
  return { success: true, message: `Application for ${doctor.name} has been rejected.` };
}

/**
 * Super Admin suspends a doctor account, immediately invalidating active session cookies
 * and revoking Firebase refresh tokens.
 */
export async function suspendDoctorAccount(doctorId: string, reason?: string) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
    include: { tenant: true, registrationRequest: true },
  });

  if (!doctor) throw new Error("Doctor record not found.");
  if (doctor.role === "SUPER_ADMIN") throw new Error("Cannot suspend Super Admin.");

  const now = new Date();
  const suspensionReason = reason?.trim() || "Suspended by Super Administrator";

  await db.$transaction(async (tx) => {
    await tx.doctor.update({
      where: { id: doctor.id },
      data: {
        status: "SUSPENDED",
        active: false,
        accountStatus: "suspended",
        rejectionReason: suspensionReason,
        accountStatusUpdatedAt: now,
        accountStatusUpdatedBy: admin.actorUid,
        revokedAt: now,
        tokenVersion: { increment: 1 },
      },
    });

    await tx.tenant.update({
      where: { id: doctor.tenantId },
      data: {
        accountStatus: "suspended",
        rejectionReason: suspensionReason,
        accountStatusUpdatedAt: now,
        accountStatusUpdatedBy: admin.actorUid,
      },
    });

    if (doctor.registrationRequest) {
      await tx.registrationRequest.update({
        where: { id: doctor.registrationRequest.id },
        data: {
          status: "SUSPENDED",
          reviewedBy: admin.actorUid,
          reviewedAt: now,
        },
      });
    }
  });

  if (doctor.firebaseUid) {
    await setDoctorCustomClaims(doctor.firebaseUid, {
      role: "DOCTOR",
      accountStatus: "suspended",
      tenantId: doctor.tenantId,
    }).catch(() => {});
    await revokeDoctorFirebaseAccess(doctor.firebaseUid, true).catch(() => {});
  }

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "DOCTOR_SUSPENDED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      email: doctor.email,
      reason: suspensionReason,
    },
  });

  revalidatePath("/admin");
  return { success: true, message: `Account for ${doctor.name} suspended and active sessions revoked.` };
}

/**
 * Super Admin reactivates a previously suspended/rejected doctor account.
 */
export async function reinstateDoctorAccount(doctorId: string) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
    include: { tenant: true, registrationRequest: true },
  });

  if (!doctor) throw new Error("Doctor record not found.");
  if (doctor.role === "SUPER_ADMIN") throw new Error("Super Admin account does not need reactivation.");

  const now = new Date();

  await db.$transaction(async (tx) => {
    await tx.doctor.update({
      where: { id: doctor.id },
      data: {
        status: "APPROVED",
        active: true,
        accountStatus: "active",
        rejectionReason: null,
        accountStatusUpdatedAt: now,
        accountStatusUpdatedBy: admin.actorUid,
      },
    });

    await tx.tenant.update({
      where: { id: doctor.tenantId },
      data: {
        accountStatus: "active",
        rejectionReason: null,
        accountStatusUpdatedAt: now,
        accountStatusUpdatedBy: admin.actorUid,
      },
    });

    if (doctor.registrationRequest) {
      await tx.registrationRequest.update({
        where: { id: doctor.registrationRequest.id },
        data: {
          status: "APPROVED",
          reviewedBy: admin.actorUid,
          reviewedAt: now,
          rejectionReason: null,
        },
      });
    }
  });

  if (doctor.firebaseUid) {
    await revokeDoctorFirebaseAccess(doctor.firebaseUid, false).catch(() => {});
    await setDoctorCustomClaims(doctor.firebaseUid, {
      role: "DOCTOR",
      accountStatus: "active",
      tenantId: doctor.tenantId,
    }).catch(() => {});
  }

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "DOCTOR_REACTIVATED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      email: doctor.email,
    },
  });

  revalidatePath("/admin");
  return { success: true, message: `Account for ${doctor.name} reactivated.` };
}

export async function deleteDoctorAccount(doctorId: string) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
  });

  if (!doctor) throw new Error("Doctor not found");
  if (doctor.role === "SUPER_ADMIN") {
    throw new Error("Cannot delete primary Super Admin account.");
  }

  await db.tenant.delete({
    where: { id: doctor.tenantId },
  });

  if (doctor.firebaseUid) {
    await revokeDoctorFirebaseAccess(doctor.firebaseUid, true).catch(() => {});
  }

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "DOCTOR_DELETED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      email: doctor.email,
      tenantId: doctor.tenantId,
    },
  });

  revalidatePath("/admin");
  return { success: true };
}

export async function getAuditLogs(limit = 50) {
  await ensureDbSchema();
  await requireSuperAdmin();

  const logs = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: Math.min(200, Math.max(10, limit)),
  });

  return logs.map((l) => ({
    id: l.id,
    actorUid: l.actorUid,
    targetUid: l.targetUid,
    eventType: l.eventType,
    outcome: l.outcome,
    metadata: l.metadata,
    ipAddress: l.ipAddress,
    createdAt: l.createdAt,
  }));
}

export async function getAdminMetrics() {
  await ensureDbSchema();
  await requireSuperAdmin();

  await reconcileExpiredSubscriptions().catch(() => {});

  const [
    allDoctors,
    pendingRequests,
    rejectedDoctors,
    suspendedDoctors,
    activeDoctors,
    totalClinics,
    totalPrescriptions,
    totalPatients,
  ] = await Promise.all([
    db.doctor.findMany({
      select: {
        accountStatus: true,
        active: true,
        planCode: true,
        planType: true,
        subscriptionStatus: true,
        subscriptionStartAt: true,
        subscriptionExpiryAt: true,
        paidFeaturesRestricted: true,
      },
    }),
    db.doctor.count({
      where: {
        role: { not: "SUPER_ADMIN" },
        OR: [{ accountStatus: "pending_approval" }, { status: "PENDING" }],
      },
    }),
    db.doctor.count({ where: { accountStatus: "rejected" } }),
    db.doctor.count({ where: { accountStatus: "suspended" } }),
    db.doctor.count({ where: { accountStatus: "active", active: true } }),
    db.tenant.count(),
    db.prescription.count(),
    db.patient.count(),
  ]);

  const now = new Date();
  let freePlanDoctors = 0;
  let paidPlanDoctors = 0;
  let expiringSoonSubscriptions = 0;
  let expiredSubscriptions = 0;

  for (const d of allDoctors) {
    const sub = resolveDoctorSubscriptionState(d, now);
    if (sub.planType === "PAID") paidPlanDoctors++;
    else freePlanDoctors++;
    if (sub.isExpiringSoon) expiringSoonSubscriptions++;
    if (sub.isExpired) expiredSubscriptions++;
  }

  return {
    totalDoctors: allDoctors.length,
    pendingUpgrades: pendingRequests,
    rejectedDoctors,
    suspendedDoctors,
    activeDoctors,
    freePlanDoctors,
    paidPlanDoctors,
    expiringSoonSubscriptions,
    expiredSubscriptions,
    totalClinics,
    totalPrescriptions,
    totalPatients,
  };
}
