"use server";

import { db } from "@/lib/db";
import {
  getTenantContext,
  getClinicalDoctorScope,
  getClinicalPatientScope,
  assertClinicalWritesEnabled,
} from "@/lib/tenant";
import { recordAuditLog } from "@/lib/audit";
import { generatePrescriptionNumber } from "@/lib/utils";
import { prescriptionSchema, type PrescriptionFormData } from "@/lib/validations";
import { verifyPrescriptionCreationQuota } from "@/lib/feature-gate";
import {
  isValidPrescriptionLayout,
  resolveDoctorDefaultLayout,
} from "@/components/prescription-templates/template-presets";
import { revalidatePath } from "next/cache";

export async function getPrescriptionQuotaStatus() {
  const { tenantId, doctorId } = await getTenantContext();
  return await verifyPrescriptionCreationQuota(tenantId, doctorId);
}

export async function getNextPrescriptionNumber(): Promise<string> {
  const ctx = await getTenantContext();
  const activeTenantId = ctx.tenantId;
  const currentYear = new Date().getFullYear();
  const prefix = `RX-${currentYear}-`;

  const latestRx = await db.prescription.findFirst({
    where: {
      tenantId: activeTenantId,
      prescriptionNumber: { startsWith: prefix },
    },
    orderBy: { prescriptionNumber: "desc" },
    select: { prescriptionNumber: true },
  });

  let seq = 1;
  if (latestRx?.prescriptionNumber) {
    const match = latestRx.prescriptionNumber.match(/RX-\d{4}-(\d+)/);
    if (match) {
      const lastSeq = parseInt(match[1], 10);
      if (!isNaN(lastSeq) && lastSeq >= 1) {
        seq = lastSeq + 1;
      }
    }
  }

  return generatePrescriptionNumber(seq, currentYear);
}

export async function getPrescriptions(filters?: {
  patientId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
}) {
  const ctx = await getTenantContext();

  const whereClause: any = {
    ...getClinicalDoctorScope(ctx),
  };

  if (filters?.patientId) {
    whereClause.patientId = filters.patientId;
  }

  if (filters?.search && filters.search.trim().length > 0) {
    const term = filters.search.trim();
    whereClause.OR = [
      { prescriptionNumber: { contains: term, mode: "insensitive" } },
      { patient: { name: { contains: term, mode: "insensitive" } } },
      { patient: { patientNumber: { contains: term, mode: "insensitive" } } },
      { items: { some: { medicineName: { contains: term, mode: "insensitive" } } } },
    ];
  }

  if (filters?.startDate || filters?.endDate) {
    whereClause.prescriptionDate = {};
    if (filters.startDate) {
      whereClause.prescriptionDate.gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      const end = new Date(filters.endDate);
      end.setHours(23, 59, 59, 999);
      whereClause.prescriptionDate.lte = end;
    }
  }

  const prescriptions = await db.prescription.findMany({
    where: whereClause,
    orderBy: { prescriptionDate: "desc" },
    include: {
      patient: {
        select: {
          id: true,
          name: true,
          patientNumber: true,
          gender: true,
          age: true,
          phone: true,
        },
      },
      doctor: {
        select: {
          name: true,
          qualification: true,
          registrationNumber: true,
        },
      },
      items: {
        orderBy: { sortOrder: "asc" },
        include: {
          medicine: {
            select: { abbreviation: true },
          },
        },
      },
    },
  });

  return prescriptions;
}

export async function getPrescriptionById(id: string) {
  const ctx = await getTenantContext();

  const prescription = await db.prescription.findFirst({
    where: {
      id,
      ...getClinicalDoctorScope(ctx),
    },
    include: {
      patient: true,
      doctor: true,
      tenant: true,
      items: {
        orderBy: { sortOrder: "asc" },
        include: {
          medicine: {
            select: { abbreviation: true },
          },
        },
      },
      aggravatingFactors: {
        orderBy: { sortOrder: "asc" },
      },
      relievingFactors: {
        orderBy: { sortOrder: "asc" },
      },
      investigations: {
        orderBy: { sortOrder: "asc" },
      },
      visit: true,
    },
  });

  if (!prescription) {
    const existsElsewhere = await db.prescription.findUnique({
      where: { id },
      select: { id: true },
    });
    if (existsElsewhere) {
      await recordAuditLog({
        actorUid: ctx.actorUid,
        eventType: "UNAUTHORIZED_ACCESS_ATTEMPT",
        outcome: "DENIED",
        metadata: {
          resource: "Prescription",
          resourceId: id,
          actorDoctorId: ctx.doctorId,
          actorTenantId: ctx.tenantId,
        },
      }).catch(() => {});
    }
  }

  return prescription;
}

export async function createPrescription(rawData: PrescriptionFormData) {
  assertClinicalWritesEnabled();
  const ctx = await getTenantContext();
  const { tenantId, doctorId, doctorRole, doctorName, doctorEmail } = ctx;

  // Enforce subscription / demo account limits for non-superadmin
  if (doctorRole !== "SUPER_ADMIN") {
    const quota = await verifyPrescriptionCreationQuota(tenantId, doctorId);
    if (!quota.allowed) {
      throw new Error(quota.error || "ڈیمو اکاؤنٹ کی یومیہ حد مکمل ہو چکی ہے۔");
    }
  }

  const validated = prescriptionSchema.parse(rawData);

  // Validate patient strictly belongs to the authenticated doctor's own workspace
  const patient = await db.patient.findFirst({
    where: {
      id: validated.patientId,
      ...getClinicalPatientScope(ctx),
    },
  });

  if (!patient) {
    await recordAuditLog({
      actorUid: ctx.actorUid,
      eventType: "UNAUTHORIZED_ACCESS_ATTEMPT",
      outcome: "DENIED",
      metadata: {
        resource: "Patient",
        action: "createPrescription",
        resourceId: validated.patientId,
        actorDoctorId: doctorId,
      },
    }).catch(() => {});
    throw new Error("Patient not found in active clinic workspace.");
  }

  const targetTenantId = tenantId;

  // 1. Validate doctor and tenant strictly without cross-tenant fallbacks
  const docInDb = await db.doctor.findUnique({ where: { id: doctorId } });
  if (!docInDb) {
    throw new Error("UNAUTHORIZED: Authoritative doctor record not found.");
  }

  const tenantInDb = await db.tenant.findUnique({ where: { id: targetTenantId } });
  if (!tenantInDb) {
    throw new Error("UNAUTHORIZED: Authoritative clinic workspace not found.");
  }

  const safeDoctorId = docInDb.id;
  const safeTenantId = tenantInDb.id;

  // 3. Guarantee strictly unique prescription sequence number
  const nextPrescriptionNumber = await getNextPrescriptionNumber();

  // 4. Create a visit record to track this consultation
  const totalVisits = await db.visit.count({
    where: { patientId: patient.id },
  });

  const visit = await db.visit.create({
    data: {
      tenantId: safeTenantId,
      patientId: patient.id,
      doctorId: safeDoctorId,
      visitNumber: totalVisits + 1,
      visitDate: new Date(validated.prescriptionDate),
      chiefComplaint: validated.chiefComplaint || patient.chiefComplaint || null,
      symptoms: validated.symptoms || null,
      diagnosis: validated.clinicalNotes || null,
    },
  });

  // Calculate follow up date if days provided
  let followUpDate: Date | null = null;
  if (validated.followUpDays && validated.followUpDays > 0) {
    followUpDate = new Date(validated.prescriptionDate);
    followUpDate.setDate(followUpDate.getDate() + validated.followUpDays);
  }

  // 5. Batch-sanitize item medicines against foreign key (eliminates N+1 queries)
  const requestedMedIds = Array.from(
    new Set(validated.items.map((i) => i.medicineId).filter((id): id is string => Boolean(id)))
  );
  const validMedSet = new Set(
    requestedMedIds.length > 0
      ? (
          await db.medicine.findMany({
            where: { id: { in: requestedMedIds } },
            select: { id: true },
          })
        ).map((m) => m.id)
      : []
  );

  const sanitizedItems = validated.items.map((item, index) => ({
    medicineName: item.medicineName,
    medicineId: item.medicineId && validMedSet.has(item.medicineId) ? item.medicineId : null,
    potency: item.potency,
    form: item.form || null,
    dose: item.dose || null,
    frequency: item.frequency || null,
    duration: item.duration || null,
    instructions: item.instructions || null,
    notes: item.notes || null,
    sortOrder: index + 1,
  }));

  // 6. Batch-sanitize & deduplicate clinical selections (tenant-isolated FK check + display snapshot)
  const sanitizeFactors = async (
    entries: Array<{ factorId?: string | null; name: string; category?: string | null; isCustom?: boolean }> = [],
    delegate: any
  ) => {
    const factorIds = Array.from(
      new Set(entries.map((e) => e.factorId).filter((id): id is string => Boolean(id)))
    );
    const validIds = new Set(
      factorIds.length > 0
        ? (
            await delegate.findMany({
              where: {
                id: { in: factorIds },
                OR: [{ tenantId: null }, { tenantId: safeTenantId }],
              },
              select: { id: true },
            })
          ).map((f: { id: string }) => f.id)
        : []
    );

    const seen = new Set<string>();
    const out: Array<{
      factorId: string | null;
      name: string;
      category: string | null;
      isCustom: boolean;
      sortOrder: number;
    }> = [];

    for (const entry of entries) {
      const cleanName = entry.name.trim();
      const key = cleanName.toLowerCase();
      if (!cleanName || seen.has(key)) continue;
      seen.add(key);

      const safeFactorId = entry.factorId && validIds.has(entry.factorId) ? entry.factorId : null;
      out.push({
        factorId: safeFactorId,
        name: cleanName,
        category: entry.category?.trim() || null,
        isCustom: Boolean(entry.isCustom || !safeFactorId),
        sortOrder: out.length + 1,
      });
    }
    return out;
  };

  const sanitizeInvestigations = async (
    entries: Array<{
      investigationId?: string | null;
      name: string;
      category?: string | null;
      notes?: string | null;
      isCustom?: boolean;
    }> = []
  ) => {
    const invIds = Array.from(
      new Set(entries.map((e) => e.investigationId).filter((id): id is string => Boolean(id)))
    );
    const validIds = new Set(
      invIds.length > 0
        ? (
            await db.investigation.findMany({
              where: {
                id: { in: invIds },
                OR: [{ tenantId: null }, { tenantId: safeTenantId }],
              },
              select: { id: true },
            })
          ).map((f) => f.id)
        : []
    );

    const seen = new Set<string>();
    const out: Array<{
      investigationId: string | null;
      name: string;
      category: string | null;
      notes: string | null;
      isCustom: boolean;
      sortOrder: number;
    }> = [];

    for (const entry of entries) {
      const cleanName = entry.name.trim();
      const key = cleanName.toLowerCase();
      if (!cleanName || seen.has(key)) continue;
      seen.add(key);

      const safeInvId =
        entry.investigationId && validIds.has(entry.investigationId)
          ? entry.investigationId
          : null;
      out.push({
        investigationId: safeInvId,
        name: cleanName,
        category: entry.category?.trim() || null,
        notes: entry.notes?.trim() || null,
        isCustom: Boolean(entry.isCustom || !safeInvId),
        sortOrder: out.length + 1,
      });
    }
    return out;
  };

  const [sanitizedAgg, sanitizedRel, sanitizedInv, doctorPref, tenantPref] = await Promise.all([
    sanitizeFactors(validated.aggravatingFactors, db.aggravatingFactor),
    sanitizeFactors(validated.relievingFactors, db.relievingFactor),
    sanitizeInvestigations(validated.investigations),
    db.doctor.findUnique({
      where: { id: safeDoctorId },
      select: { prescriptionLayout: true },
    }),
    db.tenant.findUnique({
      where: { id: safeTenantId },
      select: { templatePreset: true },
    }),
  ]);

  const resolvedLayoutId = isValidPrescriptionLayout(validated.layoutId)
    ? validated.layoutId
    : resolveDoctorDefaultLayout({
        doctorLayout: doctorPref?.prescriptionLayout,
        clinicLayout: tenantPref?.templatePreset,
      });

  // 7. Create prescription with concurrent-safe unique sequence retry
  let rxNumberToUse = nextPrescriptionNumber;
  let prescription: any = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      prescription = await db.prescription.create({
        data: {
          tenantId: safeTenantId,
          patientId: patient.id,
          doctorId: safeDoctorId,
          visitId: visit.id,
          prescriptionNumber: rxNumberToUse,
          prescriptionDate: new Date(validated.prescriptionDate),
          chiefComplaint: validated.chiefComplaint || null,
          symptoms: validated.symptoms || null,
          clinicalNotes: validated.clinicalNotes || null,
          generalInstructions: validated.generalInstructions || null,
          followUpDays: validated.followUpDays || null,
          followUpDate,
          layoutId: resolvedLayoutId,
          items: {
            create: sanitizedItems,
          },
          aggravatingFactors: {
            create: sanitizedAgg,
          },
          relievingFactors: {
            create: sanitizedRel,
          },
          investigations: {
            create: sanitizedInv,
          },
        },
        include: {
          items: true,
          aggravatingFactors: { orderBy: { sortOrder: "asc" } },
          relievingFactors: { orderBy: { sortOrder: "asc" } },
          investigations: { orderBy: { sortOrder: "asc" } },
        },
      });
      break;
    } catch (err: any) {
      if (err?.code === "P2002" && attempt < 2) {
        rxNumberToUse = await getNextPrescriptionNumber();
        continue;
      }
      throw err;
    }
  }

  try {
    revalidatePath("/prescriptions");
    revalidatePath(`/patients/${patient.id}`);
    revalidatePath("/");
  } catch (err) {
    console.error("Revalidation note:", err);
  }

  return prescription;
}

export async function updatePrescription(
  id: string,
  rawData: PrescriptionFormData
) {
  assertClinicalWritesEnabled();
  const ctx = await getTenantContext();
  const { tenantId } = ctx;
  const validated = prescriptionSchema.parse(rawData);

  // Ensure prescription belongs to the authenticated doctor's workspace
  const existing = await db.prescription.findFirst({
    where: {
      id,
      ...getClinicalDoctorScope(ctx),
    },
    include: { items: true },
  });

  if (!existing) {
    await recordAuditLog({
      actorUid: ctx.actorUid,
      eventType: "UNAUTHORIZED_ACCESS_ATTEMPT",
      outcome: "DENIED",
      metadata: {
        resource: "Prescription",
        action: "update",
        resourceId: id,
        actorDoctorId: ctx.doctorId,
      },
    }).catch(() => {});
    throw new Error("Prescription not found or unauthorized.");
  }

  // Calculate follow up date
  let followUpDate: Date | null = null;
  if (validated.followUpDays && validated.followUpDays > 0) {
    followUpDate = new Date(validated.prescriptionDate);
    followUpDate.setDate(followUpDate.getDate() + validated.followUpDays);
  }

  // Sanitize item medicines against foreign key
  const sanitizedItems = await Promise.all(
    validated.items.map(async (item, index) => {
      let safeMedId: string | null = null;
      if (item.medicineId) {
        const medExists = await db.medicine.findUnique({ where: { id: item.medicineId } });
        if (medExists) safeMedId = item.medicineId;
      }
      return {
        medicineName: item.medicineName,
        medicineId: safeMedId,
        potency: item.potency,
        form: item.form || null,
        dose: item.dose || null,
        frequency: item.frequency || null,
        duration: item.duration || null,
        instructions: item.instructions || null,
        notes: item.notes || null,
        sortOrder: index + 1,
      };
    })
  );

  // Sanitize & deduplicate clinical selections against prescription's tenant + global scope
  const targetTenantId = existing.tenantId;
  const dedupeFactors = async (
    entries: Array<{ factorId?: string | null; name: string; category?: string | null; isCustom?: boolean }> = [],
    delegate: any
  ) => {
    const seen = new Set<string>();
    const out: Array<{
      factorId: string | null;
      name: string;
      category: string | null;
      isCustom: boolean;
      sortOrder: number;
    }> = [];
    for (const entry of entries) {
      const cleanName = entry.name.trim();
      const key = cleanName.toLowerCase();
      if (!cleanName || seen.has(key)) continue;
      seen.add(key);

      let safeFactorId: string | null = null;
      if (entry.factorId) {
        const found = await delegate.findFirst({
          where: { id: entry.factorId, OR: [{ tenantId: null }, { tenantId: targetTenantId }] },
          select: { id: true },
        });
        if (found) safeFactorId = found.id;
      }
      out.push({
        factorId: safeFactorId,
        name: cleanName,
        category: entry.category?.trim() || null,
        isCustom: Boolean(entry.isCustom || !safeFactorId),
        sortOrder: out.length + 1,
      });
    }
    return out;
  };

  const dedupeInvestigations = async (
    entries: Array<{
      investigationId?: string | null;
      name: string;
      category?: string | null;
      notes?: string | null;
      isCustom?: boolean;
    }> = []
  ) => {
    const seen = new Set<string>();
    const out: Array<{
      investigationId: string | null;
      name: string;
      category: string | null;
      notes: string | null;
      isCustom: boolean;
      sortOrder: number;
    }> = [];
    for (const entry of entries) {
      const cleanName = entry.name.trim();
      const key = cleanName.toLowerCase();
      if (!cleanName || seen.has(key)) continue;
      seen.add(key);

      let safeInvId: string | null = null;
      if (entry.investigationId) {
        const found = await db.investigation.findFirst({
          where: { id: entry.investigationId, OR: [{ tenantId: null }, { tenantId: targetTenantId }] },
          select: { id: true },
        });
        if (found) safeInvId = found.id;
      }
      out.push({
        investigationId: safeInvId,
        name: cleanName,
        category: entry.category?.trim() || null,
        notes: entry.notes?.trim() || null,
        isCustom: Boolean(entry.isCustom || !safeInvId),
        sortOrder: out.length + 1,
      });
    }
    return out;
  };

  const [sanitizedAgg, sanitizedRel, sanitizedInv] = await Promise.all([
    dedupeFactors(validated.aggravatingFactors, db.aggravatingFactor),
    dedupeFactors(validated.relievingFactors, db.relievingFactor),
    dedupeInvestigations(validated.investigations),
  ]);

  // Atomically update prescription metadata and replace items + clinical selections
  const updated = await db.$transaction(async (tx) => {
    // 1. Delete existing items and clinical selections
    await Promise.all([
      tx.prescriptionItem.deleteMany({ where: { prescriptionId: id } }),
      tx.prescriptionAggravatingFactor.deleteMany({ where: { prescriptionId: id } }),
      tx.prescriptionRelievingFactor.deleteMany({ where: { prescriptionId: id } }),
      tx.prescriptionInvestigation.deleteMany({ where: { prescriptionId: id } }),
    ]);

    // 2. Update prescription header details
    const rx = await tx.prescription.update({
      where: { id },
      data: {
        prescriptionDate: new Date(validated.prescriptionDate),
        chiefComplaint: validated.chiefComplaint || null,
        symptoms: validated.symptoms || null,
        clinicalNotes: validated.clinicalNotes || null,
        generalInstructions: validated.generalInstructions || null,
        followUpDays: validated.followUpDays || null,
        followUpDate,
        items: {
          create: sanitizedItems,
        },
        aggravatingFactors: {
          create: sanitizedAgg,
        },
        relievingFactors: {
          create: sanitizedRel,
        },
        investigations: {
          create: sanitizedInv,
        },
      },
      include: {
        items: true,
        aggravatingFactors: { orderBy: { sortOrder: "asc" } },
        relievingFactors: { orderBy: { sortOrder: "asc" } },
        investigations: { orderBy: { sortOrder: "asc" } },
      },
    });

    // 3. Update visit record if linked
    if (existing.visitId) {
      await tx.visit.update({
        where: { id: existing.visitId },
        data: {
          visitDate: new Date(validated.prescriptionDate),
          chiefComplaint: validated.chiefComplaint || null,
          symptoms: validated.symptoms || null,
          diagnosis: validated.clinicalNotes || null,
        },
      }).catch(() => {});
    }

    return rx;
  });

  try {
    revalidatePath("/prescriptions");
    revalidatePath(`/prescriptions/${id}`);
    revalidatePath(`/prescriptions/${id}/print`);
    revalidatePath(`/patients/${existing.patientId}`);
    revalidatePath("/");
  } catch (err) {
    console.error("Revalidation note:", err);
  }

  return updated;
}

export async function duplicatePrescription(sourcePrescriptionId: string) {
  const ctx = await getTenantContext();

  const source = await db.prescription.findFirst({
    where: {
      id: sourcePrescriptionId,
      ...getClinicalDoctorScope(ctx),
    },
    include: {
      items: true,
      aggravatingFactors: { orderBy: { sortOrder: "asc" } },
      relievingFactors: { orderBy: { sortOrder: "asc" } },
      investigations: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!source) {
    await recordAuditLog({
      actorUid: ctx.actorUid,
      eventType: "UNAUTHORIZED_ACCESS_ATTEMPT",
      outcome: "DENIED",
      metadata: {
        resource: "Prescription",
        action: "duplicate",
        resourceId: sourcePrescriptionId,
        actorDoctorId: ctx.doctorId,
      },
    }).catch(() => {});
    throw new Error("Source prescription not found");
  }

  // Returns pre-filled data structure for the prescription form
  return {
    patientId: source.patientId,
    chiefComplaint: source.chiefComplaint,
    symptoms: source.symptoms,
    clinicalNotes: source.clinicalNotes,
    generalInstructions: source.generalInstructions,
    followUpDays: source.followUpDays,
    items: source.items.map((it) => ({
      medicineName: it.medicineName,
      medicineId: it.medicineId,
      potency: it.potency,
      form: it.form,
      dose: it.dose,
      frequency: it.frequency,
      duration: it.duration,
      instructions: it.instructions,
      notes: it.notes,
      sortOrder: it.sortOrder,
    })),
    aggravatingFactors: source.aggravatingFactors.map((f) => ({
      factorId: f.factorId,
      name: f.name,
      category: f.category,
      isCustom: f.isCustom,
    })),
    relievingFactors: source.relievingFactors.map((f) => ({
      factorId: f.factorId,
      name: f.name,
      category: f.category,
      isCustom: f.isCustom,
    })),
    investigations: source.investigations.map((inv) => ({
      investigationId: inv.investigationId,
      name: inv.name,
      category: inv.category,
      notes: inv.notes,
      isCustom: inv.isCustom,
    })),
  };
}

export async function deletePrescription(id: string) {
  assertClinicalWritesEnabled();
  const ctx = await getTenantContext();

  const existing = await db.prescription.findFirst({
    where: {
      id,
      ...getClinicalDoctorScope(ctx),
    },
  });

  if (!existing) {
    await recordAuditLog({
      actorUid: ctx.actorUid,
      eventType: "UNAUTHORIZED_ACCESS_ATTEMPT",
      outcome: "DENIED",
      metadata: {
        resource: "Prescription",
        action: "delete",
        resourceId: id,
        actorDoctorId: ctx.doctorId,
      },
    }).catch(() => {});
    throw new Error("Prescription not found or unauthorized");
  }

  await db.prescription.delete({
    where: { id },
  });

  try {
    revalidatePath("/prescriptions");
    revalidatePath("/");
  } catch {}
  return { success: true };
}
