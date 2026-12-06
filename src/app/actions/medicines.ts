"use server";

import { db } from "@/lib/db";
import { requireApprovedDoctor, requireSuperAdmin } from "@/lib/rbac";
import { getClinicalLibraryOptions } from "@/app/actions/clinical-libraries";
import { getChiefComplaintOptions } from "@/app/actions/chief-complaints";
import { getClinicalSymptomOptions } from "@/app/actions/clinical-symptoms";
import { normalizeAbbreviationPunctuation } from "@/lib/medicine-abbreviation";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { z } from "zod";

const createMedicineSchema = z.object({
  name: z.string().trim().min(2, "Medicine name must be at least 2 characters").max(120),
  latinName: z.string().trim().max(120).optional(),
  commonName: z.string().trim().max(120).optional(),
  abbreviation: z.string().trim().max(30).optional(),
  category: z.string().trim().max(50).optional(),
  description: z.string().trim().max(500).optional(),
});

export async function searchMedicines(term: string) {
  await requireApprovedDoctor();

  if (!term || term.trim().length === 0) {
    return db.medicine.findMany({
      where: { active: true },
      take: 30,
      orderBy: { name: "asc" },
    });
  }

  const clean = term.trim();
  const results = await db.medicine.findMany({
    where: {
      active: true,
      OR: [
        { name: { contains: clean, mode: "insensitive" } },
        { abbreviation: { contains: clean, mode: "insensitive" } },
        { commonName: { contains: clean, mode: "insensitive" } },
        { latinName: { contains: clean, mode: "insensitive" } },
      ],
    },
    take: 50,
    orderBy: { name: "asc" },
  });

  const query = clean.toLowerCase();
  return results.sort((a, b) => {
    const aNameStart = a.name.toLowerCase().startsWith(query);
    const bNameStart = b.name.toLowerCase().startsWith(query);
    if (aNameStart && !bNameStart) return -1;
    if (!aNameStart && bNameStart) return 1;

    const aAbbrStart = a.abbreviation?.toLowerCase().startsWith(query) ?? false;
    const bAbbrStart = b.abbreviation?.toLowerCase().startsWith(query) ?? false;
    if (aAbbrStart && !bAbbrStart) return -1;
    if (!aAbbrStart && bAbbrStart) return 1;

    return a.name.localeCompare(b.name);
  });
}

export async function getMedicines(query?: string, page = 1, pageSize = 40) {
  await requireSuperAdmin();

  const where: any = {};
  if (query && query.trim().length > 0) {
    const clean = query.trim();
    where.OR = [
      { name: { contains: clean, mode: "insensitive" } },
      { abbreviation: { contains: clean, mode: "insensitive" } },
      { commonName: { contains: clean, mode: "insensitive" } },
      { category: { contains: clean, mode: "insensitive" } },
    ];
  }

  const [total, medicines] = await Promise.all([
    db.medicine.count({ where }),
    db.medicine.findMany({
      where,
      orderBy: { name: "asc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return { total, medicines, totalPages: Math.ceil(total / pageSize) };
}

export async function createMedicine(data: {
  name: string;
  latinName?: string;
  commonName?: string;
  abbreviation?: string;
  category?: string;
  description?: string;
}) {
  await requireSuperAdmin();
  const validated = createMedicineSchema.parse(data);

  const med = await db.medicine.create({
    data: {
      name: validated.name,
      latinName: validated.latinName || null,
      commonName: validated.commonName || null,
      abbreviation: validated.abbreviation || null,
      category: validated.category || null,
      description: validated.description || null,
    },
  });

  revalidatePath("/medicines");
  revalidateTag("prescription-catalog");
  return med;
}

/**
 * Allows Super Admin to manually configure or correct a medicine's bottle-label abbreviation
 * without altering historical prescription text or automatic fallback rules.
 */
export async function updateMedicineAbbreviation(
  medicineId: string,
  abbreviation: string
) {
  await requireSuperAdmin();
  const clean = abbreviation.trim();
  const normalized = clean ? normalizeAbbreviationPunctuation(clean) : null;

  const updated = await db.medicine.update({
    where: { id: medicineId },
    data: { abbreviation: normalized },
  });

  try {
    revalidatePath("/medicines");
    revalidatePath("/prescriptions/new");
    revalidateTag("prescription-catalog");
  } catch {}

  return updated;
}

const getCachedGlobalCatalog = unstable_cache(
  async () => {
    const [potencies, forms, doses, frequencies, instructions, medicines] = await Promise.all([
      db.potency.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
      db.medicineForm.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
      db.dose.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
      db.frequency.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
      db.instruction.findMany({ where: { active: true }, orderBy: { id: "asc" } }),
      db.medicine.findMany({
        where: { active: true },
        select: {
          id: true,
          name: true,
          abbreviation: true,
          commonName: true,
          latinName: true,
          category: true,
        },
        orderBy: { name: "asc" },
      }),
    ]);

    return {
      potencies: potencies.map((p) => p.name),
      forms: forms.map((f) => f.name),
      doses: doses.map((d) => d.name),
      frequencies: frequencies.map((freq) => freq.name),
      instructions: instructions.map((i) => i.name),
      medicines,
    };
  },
  ["prescription-global-catalog-v1"],
  { revalidate: 300, tags: ["prescription-catalog"] }
);

export async function getPrescriptionOptions() {
  await requireApprovedDoctor();

  const [catalog, clinical, chiefComplaints, clinicalSymptoms] = await Promise.all([
    getCachedGlobalCatalog(),
    getClinicalLibraryOptions(),
    getChiefComplaintOptions(),
    getClinicalSymptomOptions(),
  ]);

  return {
    ...catalog,
    aggravatingFactors: clinical.aggravatingFactors,
    relievingFactors: clinical.relievingFactors,
    investigations: clinical.investigations,
    chiefComplaints,
    clinicalSymptoms,
  };
}

export async function searchRepertoryRubrics(term?: string, section?: string) {
  await requireApprovedDoctor();

  const where: any = { active: true };
  if (section && section !== "ALL") {
    where.section = section;
  }
  if (term && term.trim().length > 0) {
    const clean = term.trim();
    where.OR = [
      { rubric: { contains: clean, mode: "insensitive" } },
      { relatedMedicines: { contains: clean, mode: "insensitive" } },
      { section: { contains: clean, mode: "insensitive" } },
    ];
  }

  return db.repertoryRubric.findMany({
    where,
    take: 50,
    orderBy: [{ section: "asc" }, { rubric: "asc" }],
  });
}
