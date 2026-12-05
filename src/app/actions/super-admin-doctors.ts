"use server";

import { db, ensureDbSchema } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import { revokeDoctorFirebaseAccess } from "@/lib/firebase-admin";
import {
  PLAN_CATALOG,
  normalizePlanCode,
  reconcileExpiredSubscriptions,
  resolveDoctorSubscriptionState,
  type PlanCode,
} from "@/lib/subscription";
import { revalidatePath } from "next/cache";

function safeRevalidate(paths: string[]) {
  for (const p of paths) {
    try {
      revalidatePath(p);
    } catch {}
  }
}

export async function getDoctorManagementDetail(doctorId: string) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  // Opportunistic idempotent reconciliation before inspecting profile
  await reconcileExpiredSubscriptions().catch(() => {});

  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
    include: {
      tenant: true,
      registrationRequest: true,
      subscriptionHistory: {
        orderBy: { createdAt: "desc" },
        take: 40,
      },
    },
  });

  if (!doctor) {
    throw new Error("Doctor record not found.");
  }

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const ninetyDaysAgo = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);

  const [
    totalPatients,
    newPatientsThisMonth,
    totalPrescriptions,
    prescriptionsThisMonth,
    totalVisits,
    activePatientsCount,
    latestRx,
    latestVisit,
    auditLogs,
  ] = await Promise.all([
    db.patient.count({
      where: { tenantId: doctor.tenantId, ownerDoctorId: doctor.id },
    }),
    db.patient.count({
      where: {
        tenantId: doctor.tenantId,
        ownerDoctorId: doctor.id,
        createdAt: { gte: startOfMonth },
      },
    }),
    db.prescription.count({
      where: { tenantId: doctor.tenantId, doctorId: doctor.id },
    }),
    db.prescription.count({
      where: {
        tenantId: doctor.tenantId,
        doctorId: doctor.id,
        createdAt: { gte: startOfMonth },
      },
    }),
    db.visit.count({
      where: { tenantId: doctor.tenantId, doctorId: doctor.id },
    }),
    db.patient.count({
      where: {
        tenantId: doctor.tenantId,
        ownerDoctorId: doctor.id,
        OR: [
          { prescriptions: { some: { doctorId: doctor.id, createdAt: { gte: ninetyDaysAgo } } } },
          { visits: { some: { doctorId: doctor.id, createdAt: { gte: ninetyDaysAgo } } } },
        ],
      },
    }),
    db.prescription.findFirst({
      where: { tenantId: doctor.tenantId, doctorId: doctor.id },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
    db.visit.findFirst({
      where: { tenantId: doctor.tenantId, doctorId: doctor.id },
      orderBy: { createdAt: "desc" },
      select: { createdAt: true },
    }),
    db.auditLog.findMany({
      where: {
        OR: [
          { targetUid: doctor.firebaseUid || doctor.id },
          { targetUid: doctor.id },
          { metadata: { contains: doctor.id } },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const activityDates = [
    doctor.lastLoginAt,
    latestRx?.createdAt,
    latestVisit?.createdAt,
  ].filter((d): d is Date => Boolean(d));
  const lastActivityAt =
    activityDates.length > 0
      ? new Date(Math.max(...activityDates.map((d) => d.getTime())))
      : null;

  const subscription = resolveDoctorSubscriptionState(doctor, now);

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "ADMIN_DOCTOR_PROFILE_VIEWED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      doctorEmail: doctor.email,
    },
  }).catch(() => {});

  return {
    doctor: {
      id: doctor.id,
      tenantId: doctor.tenantId,
      firebaseUid: doctor.firebaseUid,
      name: doctor.name,
      email: doctor.email,
      googleEmail: doctor.googleEmail || doctor.registrationRequest?.googleEmail || null,
      phone: doctor.phone,
      qualification: doctor.qualification,
      registrationNumber: doctor.registrationNumber,
      avatar: doctor.avatar,
      role: doctor.role,
      status: doctor.status,
      accountStatus: doctor.accountStatus,
      active: doctor.active,
      emailVerified: doctor.emailVerified,
      rejectionReason: doctor.rejectionReason,
      createdAt: doctor.createdAt,
      lastLoginAt: doctor.lastLoginAt,
      lastActivityAt,
      loginDisabledUntil: doctor.loginDisabledUntil,
      paidFeaturesRestricted: doctor.paidFeaturesRestricted,
      clinicName: doctor.tenant?.clinicName || doctor.tenant?.name || "Clinic",
      clinicLogo: doctor.tenant?.logo || null,
      clinicAddress: doctor.clinicAddress || doctor.tenant?.address || null,
      country: doctor.country || doctor.tenant?.country || null,
    },
    statistics: {
      totalPatients,
      newPatientsThisMonth,
      totalPrescriptions,
      prescriptionsThisMonth,
      totalVisits,
      activePatients: activePatientsCount,
    },
    subscription,
    subscriptionHistory: doctor.subscriptionHistory,
    auditLogs,
  };
}

export async function getDoctorScopedPatients(
  doctorId: string,
  query = "",
  page = 1,
  pageSize = 15
) {
  await ensureDbSchema();
  await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
    select: { id: true, tenantId: true },
  });
  if (!doctor) throw new Error("Doctor record not found.");

  const safePage = Math.max(1, page);
  const safeSize = Math.min(50, Math.max(5, pageSize));
  const clean = query.trim();

  const where: any = {
    tenantId: doctor.tenantId,
    ownerDoctorId: doctor.id,
  };
  if (clean) {
    where.OR = [
      { name: { contains: clean, mode: "insensitive" } },
      { patientNumber: { contains: clean, mode: "insensitive" } },
      { phone: { contains: clean, mode: "insensitive" } },
    ];
  }

  const [total, patients] = await Promise.all([
    db.patient.count({ where }),
    db.patient.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (safePage - 1) * safeSize,
      take: safeSize,
      select: {
        id: true,
        patientNumber: true,
        name: true,
        gender: true,
        age: true,
        createdAt: true,
        _count: {
          select: {
            visits: true,
            prescriptions: true,
          },
        },
      },
    }),
  ]);

  return {
    total,
    page: safePage,
    totalPages: Math.max(1, Math.ceil(total / safeSize)),
    patients: patients.map((p) => ({
      id: p.id,
      patientNumber: p.patientNumber,
      name: p.name,
      gender: p.gender,
      age: p.age,
      createdAt: p.createdAt,
      totalVisits: p._count.visits,
      prescriptionCount: p._count.prescriptions,
    })),
  };
}

export async function getDoctorScopedPrescriptions(
  doctorId: string,
  query = "",
  page = 1,
  pageSize = 15
) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({
    where: { id: doctorId },
    select: { id: true, tenantId: true, firebaseUid: true },
  });
  if (!doctor) throw new Error("Doctor record not found.");

  const safePage = Math.max(1, page);
  const safeSize = Math.min(50, Math.max(5, pageSize));
  const clean = query.trim();

  const where: any = {
    tenantId: doctor.tenantId,
    doctorId: doctor.id,
  };
  if (clean) {
    where.OR = [
      { prescriptionNumber: { contains: clean, mode: "insensitive" } },
      { patient: { name: { contains: clean, mode: "insensitive" } } },
      { patient: { patientNumber: { contains: clean, mode: "insensitive" } } },
    ];
  }

  const [total, prescriptions] = await Promise.all([
    db.prescription.count({ where }),
    db.prescription.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (safePage - 1) * safeSize,
      take: safeSize,
      select: {
        id: true,
        prescriptionNumber: true,
        prescriptionDate: true,
        createdAt: true,
        updatedAt: true,
        followUpDate: true,
        patient: {
          select: {
            name: true,
            patientNumber: true,
          },
        },
        _count: {
          select: { items: true },
        },
      },
    }),
  ]);

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "ADMIN_VIEWED_DOCTOR_PRESCRIPTIONS",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      page: safePage,
      returnedCount: prescriptions.length,
    },
  }).catch(() => {});

  return {
    total,
    page: safePage,
    totalPages: Math.max(1, Math.ceil(total / safeSize)),
    prescriptions: prescriptions.map((rx) => ({
      id: rx.id,
      prescriptionNumber: rx.prescriptionNumber,
      patientName: rx.patient?.name || "Patient",
      patientNumber: rx.patient?.patientNumber || "",
      createdAt: rx.createdAt,
      updatedAt: rx.updatedAt,
      itemCount: rx._count.items,
      status: rx.followUpDate && rx.followUpDate > new Date() ? "Follow-up Active" : "Issued",
    })),
  };
}

export async function activateDoctorSubscription(input: {
  doctorId: string;
  planCode: PlanCode;
  durationDays?: number;
  reason?: string;
}) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({ where: { id: input.doctorId } });
  if (!doctor) throw new Error("Doctor record not found.");

  const plan = PLAN_CATALOG[normalizePlanCode(input.planCode)];
  const now = new Date();
  const durationDays =
    plan.planType === "FREE"
      ? null
      : Math.max(1, Math.min(3650, input.durationDays || plan.defaultDurationDays || 30));
  const newExpiry =
    durationDays !== null ? new Date(now.getTime() + durationDays * 86_400_000) : null;
  const newStatus = doctor.accountStatus === "suspended" ? "SUSPENDED" : "ACTIVE";
  const reason = input.reason?.trim() || `Activated ${plan.name}`;

  await db.$transaction(async (tx) => {
    await tx.doctor.update({
      where: { id: doctor.id },
      data: {
        planCode: plan.code,
        planType: plan.planType,
        subscriptionStatus: newStatus,
        subscriptionStartAt: now,
        subscriptionExpiryAt: newExpiry,
        paidFeaturesRestricted: false,
      },
    });
    await tx.subscriptionHistory.create({
      data: {
        doctorId: doctor.id,
        action: "ACTIVATED",
        previousPlan: doctor.planCode,
        newPlan: plan.code,
        previousStatus: doctor.subscriptionStatus,
        newStatus,
        previousExpiryAt: doctor.subscriptionExpiryAt,
        newExpiryAt: newExpiry,
        reason,
        actorAdminId: admin.actorUid,
      },
    });
  });

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "SUBSCRIPTION_ACTIVATED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      previousValue: { plan: doctor.planCode, status: doctor.subscriptionStatus, expiry: doctor.subscriptionExpiryAt },
      newValue: { plan: plan.code, status: newStatus, expiry: newExpiry },
      reason,
    },
  });

  safeRevalidate(["/admin", `/super-admin/doctors/${doctor.id}`]);
  return { success: true, message: `${plan.name} activated for ${doctor.name}.` };
}

export async function extendDoctorSubscription(input: {
  doctorId: string;
  additionalDays: number;
  reason?: string;
}) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({ where: { id: input.doctorId } });
  if (!doctor) throw new Error("Doctor record not found.");

  const days = Math.max(1, Math.min(3650, Math.round(input.additionalDays)));
  const now = new Date();
  const baseDate =
    doctor.subscriptionExpiryAt && doctor.subscriptionExpiryAt > now
      ? doctor.subscriptionExpiryAt
      : now;
  const newExpiry = new Date(baseDate.getTime() + days * 86_400_000);
  const newPlanCode = doctor.planType === "PAID" ? normalizePlanCode(doctor.planCode) : "PRO_MONTHLY";
  const newStatus = doctor.accountStatus === "suspended" ? "SUSPENDED" : "ACTIVE";
  const reason = input.reason?.trim() || `Extended subscription by ${days} days`;

  await db.$transaction(async (tx) => {
    await tx.doctor.update({
      where: { id: doctor.id },
      data: {
        planCode: newPlanCode,
        planType: "PAID",
        subscriptionStatus: newStatus,
        subscriptionStartAt: doctor.subscriptionStartAt || now,
        subscriptionExpiryAt: newExpiry,
      },
    });
    await tx.subscriptionHistory.create({
      data: {
        doctorId: doctor.id,
        action: "EXTENDED",
        previousPlan: doctor.planCode,
        newPlan: newPlanCode,
        previousStatus: doctor.subscriptionStatus,
        newStatus,
        previousExpiryAt: doctor.subscriptionExpiryAt,
        newExpiryAt: newExpiry,
        reason,
        actorAdminId: admin.actorUid,
      },
    });
  });

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "SUBSCRIPTION_EXTENDED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      previousValue: { plan: doctor.planCode, expiry: doctor.subscriptionExpiryAt },
      newValue: { plan: newPlanCode, expiry: newExpiry },
      reason,
    },
  });

  safeRevalidate(["/admin", `/super-admin/doctors/${doctor.id}`]);
  return { success: true, message: `Subscription extended by ${days} days.` };
}

export async function changeDoctorPlan(input: {
  doctorId: string;
  planCode: PlanCode;
  reason?: string;
}) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({ where: { id: input.doctorId } });
  if (!doctor) throw new Error("Doctor record not found.");

  const plan = PLAN_CATALOG[normalizePlanCode(input.planCode)];
  const now = new Date();
  const newExpiry =
    plan.planType === "FREE"
      ? null
      : doctor.subscriptionExpiryAt && doctor.subscriptionExpiryAt > now
      ? doctor.subscriptionExpiryAt
      : new Date(now.getTime() + (plan.defaultDurationDays || 30) * 86_400_000);
  const newStatus = doctor.accountStatus === "suspended" ? "SUSPENDED" : "ACTIVE";
  const reason = input.reason?.trim() || `Plan changed to ${plan.name}`;

  await db.$transaction(async (tx) => {
    await tx.doctor.update({
      where: { id: doctor.id },
      data: {
        planCode: plan.code,
        planType: plan.planType,
        subscriptionStatus: newStatus,
        subscriptionStartAt: plan.planType === "PAID" ? doctor.subscriptionStartAt || now : null,
        subscriptionExpiryAt: newExpiry,
      },
    });
    await tx.subscriptionHistory.create({
      data: {
        doctorId: doctor.id,
        action: "PLAN_CHANGED",
        previousPlan: doctor.planCode,
        newPlan: plan.code,
        previousStatus: doctor.subscriptionStatus,
        newStatus,
        previousExpiryAt: doctor.subscriptionExpiryAt,
        newExpiryAt: newExpiry,
        reason,
        actorAdminId: admin.actorUid,
      },
    });
  });

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "SUBSCRIPTION_PLAN_CHANGED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      previousValue: { plan: doctor.planCode, expiry: doctor.subscriptionExpiryAt },
      newValue: { plan: plan.code, expiry: newExpiry },
      reason,
    },
  });

  safeRevalidate(["/admin", `/super-admin/doctors/${doctor.id}`]);
  return { success: true, message: `Plan updated to ${plan.name}.` };
}

export async function setDoctorSubscriptionExpiry(input: {
  doctorId: string;
  expiryDateIso: string;
  reason?: string;
}) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({ where: { id: input.doctorId } });
  if (!doctor) throw new Error("Doctor record not found.");

  const parsed = new Date(input.expiryDateIso);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid expiry date.");
  }

  const now = new Date();
  const isExpired = parsed <= now;
  const newPlanCode = isExpired
    ? "FREE"
    : doctor.planType === "PAID"
    ? normalizePlanCode(doctor.planCode)
    : "PRO_MONTHLY";
  const newPlanType = isExpired ? "FREE" : "PAID";
  const newStatus =
    doctor.accountStatus === "suspended"
      ? "SUSPENDED"
      : isExpired
      ? "EXPIRED"
      : "ACTIVE";
  const reason = input.reason?.trim() || `Expiry date set to ${parsed.toISOString().slice(0, 10)}`;

  await db.$transaction(async (tx) => {
    await tx.doctor.update({
      where: { id: doctor.id },
      data: {
        planCode: newPlanCode,
        planType: newPlanType,
        subscriptionStatus: newStatus,
        subscriptionStartAt: doctor.subscriptionStartAt || now,
        subscriptionExpiryAt: parsed,
      },
    });
    await tx.subscriptionHistory.create({
      data: {
        doctorId: doctor.id,
        action: "EXPIRY_SET",
        previousPlan: doctor.planCode,
        newPlan: newPlanCode,
        previousStatus: doctor.subscriptionStatus,
        newStatus,
        previousExpiryAt: doctor.subscriptionExpiryAt,
        newExpiryAt: parsed,
        reason,
        actorAdminId: admin.actorUid,
      },
    });
  });

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "SUBSCRIPTION_EXPIRY_UPDATED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      previousValue: { expiry: doctor.subscriptionExpiryAt, plan: doctor.planCode },
      newValue: { expiry: parsed, plan: newPlanCode, status: newStatus },
      reason,
    },
  });

  safeRevalidate(["/admin", `/super-admin/doctors/${doctor.id}`]);
  return { success: true, message: `Subscription expiry set to ${parsed.toISOString().slice(0, 10)}.` };
}

export async function revokeDoctorPaidAccess(input: {
  doctorId: string;
  reason: string;
}) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({ where: { id: input.doctorId } });
  if (!doctor) throw new Error("Doctor record not found.");
  if (!input.reason?.trim()) throw new Error("A reason is required to revoke paid access.");

  const now = new Date();
  const reason = input.reason.trim();

  await db.$transaction(async (tx) => {
    await tx.doctor.update({
      where: { id: doctor.id },
      data: {
        planCode: "FREE",
        planType: "FREE",
        subscriptionStatus: doctor.accountStatus === "suspended" ? "SUSPENDED" : "EXPIRED",
        subscriptionExpiryAt: now,
        paidFeaturesRestricted: true,
      },
    });
    await tx.subscriptionHistory.create({
      data: {
        doctorId: doctor.id,
        action: "REVOKED",
        previousPlan: doctor.planCode,
        newPlan: "FREE",
        previousStatus: doctor.subscriptionStatus,
        newStatus: "EXPIRED",
        previousExpiryAt: doctor.subscriptionExpiryAt,
        newExpiryAt: now,
        reason,
        actorAdminId: admin.actorUid,
      },
    });
  });

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "PAID_ACCESS_REVOKED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      previousValue: { plan: doctor.planCode, status: doctor.subscriptionStatus },
      newValue: { plan: "FREE", status: "EXPIRED", paidFeaturesRestricted: true },
      reason,
    },
  });

  safeRevalidate(["/admin", `/super-admin/doctors/${doctor.id}`]);
  return { success: true, message: `Paid access revoked for ${doctor.name}. Clinical records preserved.` };
}

export async function revokeDoctorSessions(doctorId: string, reason?: string) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor) throw new Error("Doctor record not found.");
  if (doctor.role === "SUPER_ADMIN") throw new Error("Cannot revoke Super Admin sessions from here.");

  const now = new Date();
  const cleanReason = reason?.trim() || "Sessions revoked by Super Admin";

  await db.doctor.update({
    where: { id: doctor.id },
    data: {
      revokedAt: now,
      tokenVersion: { increment: 1 },
    },
  });

  if (doctor.firebaseUid) {
    await revokeDoctorFirebaseAccess(doctor.firebaseUid, false).catch(() => {});
  }

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: "DOCTOR_SESSIONS_REVOKED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      reason: cleanReason,
    },
  });

  safeRevalidate(["/admin", `/super-admin/doctors/${doctor.id}`]);
  return { success: true, message: `All active sessions revoked for ${doctor.name}.` };
}

export async function setDoctorTemporaryLoginLock(input: {
  doctorId: string;
  lockHours: number | null;
  reason?: string;
}) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({ where: { id: input.doctorId } });
  if (!doctor) throw new Error("Doctor record not found.");
  if (doctor.role === "SUPER_ADMIN") throw new Error("Cannot lock Super Admin.");

  const lockUntil =
    input.lockHours && input.lockHours > 0
      ? new Date(Date.now() + input.lockHours * 3600_000)
      : null;
  const reason =
    input.reason?.trim() ||
    (lockUntil ? `Temporary login lock for ${input.lockHours}h` : "Login lock cleared");

  await db.doctor.update({
    where: { id: doctor.id },
    data: {
      loginDisabledUntil: lockUntil,
      ...(lockUntil ? { revokedAt: new Date(), tokenVersion: { increment: 1 } } : {}),
    },
  });

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: lockUntil ? "DOCTOR_LOGIN_TEMP_DISABLED" : "DOCTOR_LOGIN_RESTORED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      previousValue: { loginDisabledUntil: doctor.loginDisabledUntil },
      newValue: { loginDisabledUntil: lockUntil },
      reason,
    },
  });

  safeRevalidate(["/admin", `/super-admin/doctors/${doctor.id}`]);
  return {
    success: true,
    message: lockUntil
      ? `Login temporarily disabled until ${lockUntil.toLocaleString()}.`
      : `Login access restored for ${doctor.name}.`,
  };
}

export async function setDoctorPaidFeatureRestriction(input: {
  doctorId: string;
  restricted: boolean;
  reason?: string;
}) {
  await ensureDbSchema();
  const admin = await requireSuperAdmin();

  const doctor = await db.doctor.findUnique({ where: { id: input.doctorId } });
  if (!doctor) throw new Error("Doctor record not found.");

  const reason =
    input.reason?.trim() ||
    (input.restricted ? "Paid features restricted by Super Admin" : "Paid feature restriction lifted");

  await db.doctor.update({
    where: { id: doctor.id },
    data: {
      paidFeaturesRestricted: input.restricted,
    },
  });

  await recordAuditLog({
    actorUid: admin.actorUid,
    targetUid: doctor.firebaseUid || doctor.id,
    eventType: input.restricted ? "PAID_FEATURES_RESTRICTED" : "PAID_FEATURES_RESTORED",
    outcome: "SUCCESS",
    metadata: {
      doctorId: doctor.id,
      previousValue: { paidFeaturesRestricted: doctor.paidFeaturesRestricted },
      newValue: { paidFeaturesRestricted: input.restricted },
      reason,
    },
  });

  safeRevalidate(["/admin", `/super-admin/doctors/${doctor.id}`]);
  return {
    success: true,
    message: input.restricted
      ? `Paid features restricted for ${doctor.name}.`
      : `Paid features restored according to ${doctor.name}'s subscription.`,
  };
}
