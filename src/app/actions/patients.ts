"use server";

import { db } from "@/lib/db";
import {
  getTenantContext,
  getClinicalPatientScope,
  assertClinicalWritesEnabled,
} from "@/lib/tenant";
import { recordAuditLog } from "@/lib/audit";
import { generatePatientNumber } from "@/lib/utils";
import { patientSchema, type PatientFormData } from "@/lib/validations";
import { revalidatePath } from "next/cache";

export async function getPatients(query?: string) {
  const ctx = await getTenantContext();
  const whereClause: any = {
    ...getClinicalPatientScope(ctx),
  };

  if (query && query.trim().length > 0) {
    const term = query.trim();
    whereClause.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { patientNumber: { contains: term, mode: "insensitive" } },
      { phone: { contains: term, mode: "insensitive" } },
      { whatsapp: { contains: term, mode: "insensitive" } },
      { city: { contains: term, mode: "insensitive" } },
    ];
  }

  const patients = await db.patient.findMany({
    where: whereClause,
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: {
          prescriptions: true,
          visits: true,
        },
      },
    },
  });

  return patients;
}

export async function getPatientsPaginated(query?: string, page = 1, pageSize = 50) {
  const ctx = await getTenantContext();
  const safePage = Math.max(1, Math.floor(page));
  const safeSize = Math.min(100, Math.max(1, Math.floor(pageSize)));

  const whereClause: any = {
    ...getClinicalPatientScope(ctx),
  };

  if (query && query.trim().length > 0) {
    const term = query.trim();
    whereClause.OR = [
      { name: { contains: term, mode: "insensitive" } },
      { patientNumber: { contains: term, mode: "insensitive" } },
      { phone: { contains: term, mode: "insensitive" } },
      { whatsapp: { contains: term, mode: "insensitive" } },
      { city: { contains: term, mode: "insensitive" } },
    ];
  }

  const [total, patients] = await Promise.all([
    db.patient.count({ where: whereClause }),
    db.patient.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      skip: (safePage - 1) * safeSize,
      take: safeSize,
      include: {
        _count: {
          select: {
            prescriptions: true,
            visits: true,
          },
        },
      },
    }),
  ]);

  return {
    patients,
    total,
    page: safePage,
    pageSize: safeSize,
    totalPages: Math.max(1, Math.ceil(total / safeSize)),
  };
}

export async function searchPatients(term: string) {
  const ctx = await getTenantContext();
  if (!term || term.trim().length === 0) return [];

  const clean = term.trim();
  const whereClause: any = {
    ...getClinicalPatientScope(ctx),
    OR: [
      { name: { contains: clean, mode: "insensitive" } },
      { patientNumber: { contains: clean, mode: "insensitive" } },
      { phone: { contains: clean, mode: "insensitive" } },
      { whatsapp: { contains: clean, mode: "insensitive" } },
    ],
  };

  return db.patient.findMany({
    where: whereClause,
    take: 10,
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      patientNumber: true,
      gender: true,
      age: true,
      phone: true,
      whatsapp: true,
      chiefComplaint: true,
    },
  });
}

export async function getPatientById(id: string) {
  const ctx = await getTenantContext();

  const patient = await db.patient.findFirst({
    where: {
      id,
      ...getClinicalPatientScope(ctx),
    },
    include: {
      prescriptions: {
        where: {
          tenantId: ctx.tenantId,
          doctorId: ctx.doctorId,
        },
        orderBy: { prescriptionDate: "desc" },
        include: {
          items: {
            orderBy: { sortOrder: "asc" },
          },
          doctor: {
            select: {
              name: true,
              qualification: true,
              registrationNumber: true,
            },
          },
        },
      },
      visits: {
        where: {
          tenantId: ctx.tenantId,
          doctorId: ctx.doctorId,
        },
        orderBy: { visitDate: "desc" },
      },
    },
  });

  if (!patient) {
    const existsElsewhere = await db.patient.findUnique({
      where: { id },
      select: { id: true, tenantId: true, ownerDoctorId: true },
    });
    if (existsElsewhere) {
      await recordAuditLog({
        actorUid: ctx.actorUid,
        eventType: "UNAUTHORIZED_ACCESS_ATTEMPT",
        outcome: "DENIED",
        metadata: {
          resource: "Patient",
          resourceId: id,
          actorDoctorId: ctx.doctorId,
          actorTenantId: ctx.tenantId,
        },
      }).catch(() => {});
    }
  }

  return patient;
}

export async function createPatient(rawData: PatientFormData) {
  assertClinicalWritesEnabled();
  const { tenantId, doctorId } = await getTenantContext();
  const validated = patientSchema.parse(rawData);

  // Auto-generate next patient sequence scoped to this clinic tenant
  const count = await db.patient.count({
    where: { tenantId },
  });
  let seq = count + 1;
  let patientNumber = generatePatientNumber(seq);
  while (
    await db.patient.findFirst({
      where: { tenantId, patientNumber },
      select: { id: true },
    })
  ) {
    seq++;
    patientNumber = generatePatientNumber(seq);
  }

  const patient = await db.patient.create({
    data: {
      tenantId,
      ownerDoctorId: doctorId,
      patientNumber,
      name: validated.name,
      fatherName: validated.fatherName || null,
      gender: validated.gender,
      dateOfBirth: validated.dateOfBirth ? new Date(validated.dateOfBirth) : null,
      age: validated.age || null,
      phone: validated.phone || null,
      whatsapp: validated.whatsapp || null,
      email: validated.email || null,
      address: validated.address || null,
      city: validated.city || null,
      occupation: validated.occupation || null,
      chiefComplaint: validated.chiefComplaint || null,
      medicalHistory: validated.medicalHistory || null,
      familyHistory: validated.familyHistory || null,
      allergies: validated.allergies || null,
      currentMedicines: validated.currentMedicines || null,
      previousTreatment: validated.previousTreatment || null,
      notes: validated.notes || null,
    },
  });

  try {
    revalidatePath("/patients");
    revalidatePath("/dashboard");
    revalidatePath("/");
  } catch {}
  return patient;
}

export async function updatePatient(id: string, rawData: PatientFormData) {
  assertClinicalWritesEnabled();
  const ctx = await getTenantContext();
  const validated = patientSchema.parse(rawData);

  const existing = await db.patient.findFirst({
    where: {
      id,
      ...getClinicalPatientScope(ctx),
    },
  });

  if (!existing) {
    await recordAuditLog({
      actorUid: ctx.actorUid,
      eventType: "UNAUTHORIZED_ACCESS_ATTEMPT",
      outcome: "DENIED",
      metadata: {
        resource: "Patient",
        action: "update",
        resourceId: id,
        actorDoctorId: ctx.doctorId,
      },
    }).catch(() => {});
    throw new Error("Patient record not found or unauthorized.");
  }

  const updated = await db.patient.update({
    where: { id },
    data: {
      name: validated.name,
      fatherName: validated.fatherName || null,
      gender: validated.gender,
      dateOfBirth: validated.dateOfBirth ? new Date(validated.dateOfBirth) : null,
      age: validated.age || null,
      phone: validated.phone || null,
      whatsapp: validated.whatsapp || null,
      email: validated.email || null,
      address: validated.address || null,
      city: validated.city || null,
      occupation: validated.occupation || null,
      chiefComplaint: validated.chiefComplaint || null,
      medicalHistory: validated.medicalHistory || null,
      familyHistory: validated.familyHistory || null,
      allergies: validated.allergies || null,
      currentMedicines: validated.currentMedicines || null,
      previousTreatment: validated.previousTreatment || null,
      notes: validated.notes || null,
    },
  });

  try {
    revalidatePath(`/patients/${id}`);
    revalidatePath("/patients");
    revalidatePath("/");
  } catch {}
  return updated;
}

export async function deletePatient(id: string) {
  assertClinicalWritesEnabled();
  const ctx = await getTenantContext();

  const existing = await db.patient.findFirst({
    where: {
      id,
      ...getClinicalPatientScope(ctx),
    },
  });

  if (!existing) {
    await recordAuditLog({
      actorUid: ctx.actorUid,
      eventType: "UNAUTHORIZED_ACCESS_ATTEMPT",
      outcome: "DENIED",
      metadata: {
        resource: "Patient",
        action: "delete",
        resourceId: id,
        actorDoctorId: ctx.doctorId,
      },
    }).catch(() => {});
    throw new Error("Patient not found or unauthorized");
  }

  await db.patient.delete({
    where: { id },
  });

  try {
    revalidatePath("/patients");
    revalidatePath("/dashboard");
    revalidatePath("/");
  } catch {}
  return { success: true };
}
