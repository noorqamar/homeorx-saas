"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getTenantContext } from "@/lib/tenant";
import { ensureChiefComplaintsSeeded } from "@/lib/chief-complaints-seed";
import { buildScopeKey } from "@/data/chief-complaints-library";
import type { ChiefComplaintOption } from "@/lib/complaint-search";

const complaintSchema = z.object({
  name: z.string().trim().min(2, "Complaint name must be at least 2 characters").max(160),
  urduName: z.string().trim().max(160).optional().nullable(),
  category: z.string().trim().min(2, "Category is required").max(120),
  synonyms: z.string().trim().max(400).optional().nullable(),
  description: z.string().trim().max(500).optional().nullable(),
  language: z.enum(["bilingual", "en", "ur"]).optional().default("bilingual"),
  isGlobal: z.boolean().optional(),
});

const SELECT_FIELDS = {
  id: true,
  tenantId: true,
  name: true,
  urduName: true,
  category: true,
  subcategory: true,
  description: true,
  synonyms: true,
  urduAliases: true,
  transliteration: true,
  normalizedSearchTerms: true,
  language: true,
  isActive: true,
  displayOrder: true,
} as const;

export async function getChiefComplaintOptions(): Promise<ChiefComplaintOption[]> {
  const { tenantId } = await getTenantContext();
  await ensureChiefComplaintsSeeded(db);

  return db.chiefComplaint.findMany({
    where: {
      isActive: true,
      OR: [{ tenantId: null }, { tenantId }],
    },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    select: SELECT_FIELDS,
  });
}

export async function searchChiefComplaints(term: string): Promise<ChiefComplaintOption[]> {
  const { tenantId } = await getTenantContext();
  await ensureChiefComplaintsSeeded(db);

  const clean = term.trim();
  if (!clean) return [];

  return db.chiefComplaint.findMany({
    where: {
      isActive: true,
      AND: [
        { OR: [{ tenantId: null }, { tenantId }] },
        {
          OR: [
            { name: { contains: clean, mode: "insensitive" } },
            { urduName: { contains: clean, mode: "insensitive" } },
            { synonyms: { contains: clean, mode: "insensitive" } },
            { urduAliases: { contains: clean, mode: "insensitive" } },
            { transliteration: { contains: clean, mode: "insensitive" } },
            { normalizedSearchTerms: { contains: clean, mode: "insensitive" } },
            { category: { contains: clean, mode: "insensitive" } },
            { subcategory: { contains: clean, mode: "insensitive" } },
          ],
        },
      ],
    },
    take: 25,
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
    select: SELECT_FIELDS,
  });
}

export async function getChiefComplaintManagementItems(filters?: {
  includeInactive?: boolean;
}): Promise<ChiefComplaintOption[]> {
  const { tenantId } = await getTenantContext();
  await ensureChiefComplaintsSeeded(db);

  return db.chiefComplaint.findMany({
    where: {
      OR: [{ tenantId: null }, { tenantId }],
      ...(filters?.includeInactive ? {} : { isActive: true }),
    },
    orderBy: [{ category: "asc" }, { displayOrder: "asc" }, { name: "asc" }],
    select: SELECT_FIELDS,
  });
}

export async function createChiefComplaint(
  rawData: z.input<typeof complaintSchema>
): Promise<ChiefComplaintOption> {
  const validated = complaintSchema.parse(rawData);
  const { tenantId, doctorRole } = await getTenantContext();
  await ensureChiefComplaintsSeeded(db);

  const targetTenantId =
    doctorRole === "SUPER_ADMIN" && validated.isGlobal ? null : tenantId;
  const scopeKey = buildScopeKey(targetTenantId, validated.name);

  const duplicate = await db.chiefComplaint.findFirst({
    where: {
      OR: [
        { scopeKey },
        { scopeKey: buildScopeKey(null, validated.name) },
        { scopeKey: buildScopeKey(tenantId, validated.name) },
      ],
    },
  });

  if (duplicate) {
    throw new Error(`"${validated.name}" already exists in the Chief Complaints library.`);
  }

  const created = await db.chiefComplaint.create({
    data: {
      tenantId: targetTenantId,
      name: validated.name,
      urduName: validated.urduName?.trim() || null,
      category: validated.category,
      synonyms: validated.synonyms?.trim() || null,
      description: validated.description?.trim() || null,
      language: validated.language,
      scopeKey,
      isActive: true,
      displayOrder: 999,
    },
    select: SELECT_FIELDS,
  });

  try {
    revalidatePath("/clinical-library");
    revalidatePath("/prescriptions/new");
  } catch {}

  return created;
}

export async function updateChiefComplaint(
  id: string,
  rawData: z.input<typeof complaintSchema>
): Promise<ChiefComplaintOption> {
  const validated = complaintSchema.parse(rawData);
  const { tenantId, doctorRole } = await getTenantContext();

  const existing = await db.chiefComplaint.findUnique({ where: { id } });
  if (!existing) {
    throw new Error("Chief complaint not found.");
  }

  if (existing.tenantId === null && doctorRole !== "SUPER_ADMIN") {
    throw new Error("Only Super Admin can edit global chief complaints.");
  }
  if (existing.tenantId !== null && existing.tenantId !== tenantId && doctorRole !== "SUPER_ADMIN") {
    throw new Error("Unauthorized to edit another clinic's chief complaint.");
  }

  const nextScopeKey = buildScopeKey(existing.tenantId, validated.name);
  const conflict = await db.chiefComplaint.findFirst({
    where: {
      scopeKey: nextScopeKey,
      id: { not: id },
    },
  });

  if (conflict) {
    throw new Error(`Another chief complaint named "${validated.name}" already exists.`);
  }

  const updated = await db.chiefComplaint.update({
    where: { id },
    data: {
      name: validated.name,
      urduName: validated.urduName?.trim() || null,
      category: validated.category,
      synonyms: validated.synonyms?.trim() || null,
      description: validated.description?.trim() || null,
      language: validated.language,
      scopeKey: nextScopeKey,
    },
    select: SELECT_FIELDS,
  });

  try {
    revalidatePath("/clinical-library");
    revalidatePath("/prescriptions/new");
  } catch {}

  return updated;
}

export async function toggleChiefComplaintActive(
  id: string,
  isActive: boolean
): Promise<ChiefComplaintOption> {
  const { tenantId, doctorRole } = await getTenantContext();

  const existing = await db.chiefComplaint.findUnique({ where: { id } });
  if (!existing) {
    throw new Error("Chief complaint not found.");
  }

  if (existing.tenantId === null && doctorRole !== "SUPER_ADMIN") {
    throw new Error("Only Super Admin can change status of global chief complaints.");
  }
  if (existing.tenantId !== null && existing.tenantId !== tenantId && doctorRole !== "SUPER_ADMIN") {
    throw new Error("Unauthorized to modify another clinic's chief complaint.");
  }

  const updated = await db.chiefComplaint.update({
    where: { id },
    data: { isActive },
    select: SELECT_FIELDS,
  });

  try {
    revalidatePath("/clinical-library");
    revalidatePath("/prescriptions/new");
  } catch {}

  return updated;
}
