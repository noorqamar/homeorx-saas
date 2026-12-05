"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getTenantContext } from "@/lib/tenant";
import { ensureClinicalMasterLibrariesSeeded } from "@/lib/clinical-library-seed";
import { buildScopeKey } from "@/data/clinical-master-libraries";

export type ClinicalLibraryType = "aggravating" | "relieving" | "investigation";

export interface ClinicalLibraryOption {
  id: string;
  tenantId: string | null;
  name: string;
  category: string;
  active: boolean;
  sortOrder: number;
}

const libraryTypeSchema = z.enum(["aggravating", "relieving", "investigation"]);

const upsertLibraryItemSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(160),
  category: z.string().trim().min(2, "Category is required").max(120),
  isGlobal: z.boolean().optional(),
});

function getDelegate(type: ClinicalLibraryType) {
  if (type === "aggravating") return db.aggravatingFactor as any;
  if (type === "relieving") return db.relievingFactor as any;
  return db.investigation as any;
}

/**
 * Returns active global + caller-tenant options for all three clinical libraries.
 */
export async function getClinicalLibraryOptions(): Promise<{
  aggravatingFactors: ClinicalLibraryOption[];
  relievingFactors: ClinicalLibraryOption[];
  investigations: ClinicalLibraryOption[];
}> {
  const { tenantId } = await getTenantContext();
  await ensureClinicalMasterLibrariesSeeded(db);

  const scopeFilter = {
    active: true,
    OR: [{ tenantId: null }, { tenantId }],
  };

  const [aggravatingFactors, relievingFactors, investigations] = await Promise.all([
    db.aggravatingFactor.findMany({
      where: scopeFilter,
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, tenantId: true, name: true, category: true, active: true, sortOrder: true },
    }),
    db.relievingFactor.findMany({
      where: scopeFilter,
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, tenantId: true, name: true, category: true, active: true, sortOrder: true },
    }),
    db.investigation.findMany({
      where: scopeFilter,
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, tenantId: true, name: true, category: true, active: true, sortOrder: true },
    }),
  ]);

  return { aggravatingFactors, relievingFactors, investigations };
}

/**
 * Lists master-library records for management UI (active & inactive).
 */
export async function getClinicalLibraryItems(
  rawType: ClinicalLibraryType,
  filters?: { search?: string; category?: string; includeInactive?: boolean }
): Promise<ClinicalLibraryOption[]> {
  const type = libraryTypeSchema.parse(rawType);
  const { tenantId, doctorRole } = await getTenantContext();
  await ensureClinicalMasterLibrariesSeeded(db);

  const delegate = getDelegate(type);
  const where: any = {
    OR: [{ tenantId: null }, { tenantId }],
  };

  if (doctorRole === "SUPER_ADMIN") {
    // Super Admin can manage global records + their own tenant records
    where.OR = [{ tenantId: null }, { tenantId }];
  }

  if (!filters?.includeInactive) {
    where.active = true;
  }

  if (filters?.category && filters.category !== "ALL") {
    where.category = filters.category;
  }

  if (filters?.search && filters.search.trim().length > 0) {
    const clean = filters.search.trim();
    where.AND = [
      {
        OR: [
          { name: { contains: clean, mode: "insensitive" } },
          { category: { contains: clean, mode: "insensitive" } },
        ],
      },
    ];
  }

  return delegate.findMany({
    where,
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, tenantId: true, name: true, category: true, active: true, sortOrder: true },
  });
}

/**
 * Creates a new item in one of the three clinical master libraries, preventing duplicates.
 */
export async function createClinicalLibraryItem(
  rawType: ClinicalLibraryType,
  rawData: { name: string; category: string; isGlobal?: boolean }
): Promise<ClinicalLibraryOption> {
  const type = libraryTypeSchema.parse(rawType);
  const validated = upsertLibraryItemSchema.parse(rawData);
  const { tenantId, doctorRole } = await getTenantContext();
  await ensureClinicalMasterLibrariesSeeded(db);

  const targetTenantId =
    doctorRole === "SUPER_ADMIN" && validated.isGlobal ? null : tenantId;
  const scopeKey = buildScopeKey(targetTenantId, validated.name);
  const delegate = getDelegate(type);

  // Prevent duplicates across active global + tenant scope
  const duplicate = await delegate.findFirst({
    where: {
      OR: [
        { scopeKey },
        { scopeKey: buildScopeKey(null, validated.name) },
        { scopeKey: buildScopeKey(tenantId, validated.name) },
      ],
    },
  });

  if (duplicate) {
    throw new Error(`"${validated.name}" already exists in this library.`);
  }

  const created = await delegate.create({
    data: {
      tenantId: targetTenantId,
      name: validated.name,
      category: validated.category,
      scopeKey,
      active: true,
      sortOrder: 999,
    },
    select: { id: true, tenantId: true, name: true, category: true, active: true, sortOrder: true },
  });

  try {
    revalidatePath("/clinical-library");
    revalidatePath("/prescriptions/new");
  } catch {}
  return created;
}

/**
 * Updates an existing clinical library item's name or category.
 * Existing prescription snapshots remain untouched.
 */
export async function updateClinicalLibraryItem(
  rawType: ClinicalLibraryType,
  id: string,
  rawData: { name: string; category: string }
): Promise<ClinicalLibraryOption> {
  const type = libraryTypeSchema.parse(rawType);
  const validated = upsertLibraryItemSchema.parse(rawData);
  const { tenantId, doctorRole } = await getTenantContext();
  const delegate = getDelegate(type);

  const existing = await delegate.findUnique({ where: { id } });
  if (!existing) {
    throw new Error("Library item not found.");
  }

  if (existing.tenantId === null && doctorRole !== "SUPER_ADMIN") {
    throw new Error("Only Super Admin can edit global library items.");
  }
  if (existing.tenantId !== null && existing.tenantId !== tenantId && doctorRole !== "SUPER_ADMIN") {
    throw new Error("Unauthorized to edit another clinic's library item.");
  }

  const nextScopeKey = buildScopeKey(existing.tenantId, validated.name);
  const conflict = await delegate.findFirst({
    where: {
      scopeKey: nextScopeKey,
      id: { not: id },
    },
  });

  if (conflict) {
    throw new Error(`Another entry named "${validated.name}" already exists.`);
  }

  const updated = await delegate.update({
    where: { id },
    data: {
      name: validated.name,
      category: validated.category,
      scopeKey: nextScopeKey,
    },
    select: { id: true, tenantId: true, name: true, category: true, active: true, sortOrder: true },
  });

  try {
    revalidatePath("/clinical-library");
    revalidatePath("/prescriptions/new");
  } catch {}
  return updated;
}

/**
 * Activates or deactivates a clinical library item without altering historical prescriptions.
 */
export async function toggleClinicalLibraryItemActive(
  rawType: ClinicalLibraryType,
  id: string,
  active: boolean
): Promise<ClinicalLibraryOption> {
  const type = libraryTypeSchema.parse(rawType);
  const { tenantId, doctorRole } = await getTenantContext();
  const delegate = getDelegate(type);

  const existing = await delegate.findUnique({ where: { id } });
  if (!existing) {
    throw new Error("Library item not found.");
  }

  if (existing.tenantId === null && doctorRole !== "SUPER_ADMIN") {
    throw new Error("Only Super Admin can change status of global library items.");
  }
  if (existing.tenantId !== null && existing.tenantId !== tenantId && doctorRole !== "SUPER_ADMIN") {
    throw new Error("Unauthorized to modify another clinic's library item.");
  }

  const updated = await delegate.update({
    where: { id },
    data: { active },
    select: { id: true, tenantId: true, name: true, category: true, active: true, sortOrder: true },
  });

  try {
    revalidatePath("/clinical-library");
    revalidatePath("/prescriptions/new");
  } catch {}
  return updated;
}
