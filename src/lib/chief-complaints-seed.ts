import type { PrismaClient } from "@prisma/client";
import {
  buildScopeKey,
  INITIAL_CHIEF_COMPLAINTS,
} from "@/data/chief-complaints-library";

let chiefComplaintSeedPromise: Promise<void> | null = null;

/**
 * Idempotently seeds the global Chief Complaints master library if empty.
 * Never overwrites customized records and never touches patient prescriptions.
 */
export async function ensureChiefComplaintsSeeded(prisma: PrismaClient): Promise<void> {
  if (!chiefComplaintSeedPromise) {
    chiefComplaintSeedPromise = (async () => {
      const count = await prisma.chiefComplaint.count({ where: { tenantId: null } });
      if (count === 0) {
        await prisma.chiefComplaint.createMany({
          data: INITIAL_CHIEF_COMPLAINTS.map((item) => ({
            tenantId: null,
            name: item.name,
            urduName: item.urduName,
            category: item.category,
            description: item.description || null,
            synonyms: item.synonyms,
            language: item.language,
            scopeKey: buildScopeKey(null, item.name),
            isActive: true,
            displayOrder: item.displayOrder,
          })),
          skipDuplicates: true,
        });
      }
    })().catch((err) => {
      chiefComplaintSeedPromise = null;
      throw err;
    });
  }

  return chiefComplaintSeedPromise;
}

/**
 * Explicit idempotent upserter for prisma/seed.ts CLI runs.
 */
export async function seedChiefComplaintsLibrary(prisma: PrismaClient): Promise<number> {
  for (const item of INITIAL_CHIEF_COMPLAINTS) {
    const scopeKey = buildScopeKey(null, item.name);
    await prisma.chiefComplaint.upsert({
      where: { scopeKey },
      update: {},
      create: {
        tenantId: null,
        name: item.name,
        urduName: item.urduName,
        category: item.category,
        description: item.description || null,
        synonyms: item.synonyms,
        language: item.language,
        scopeKey,
        isActive: true,
        displayOrder: item.displayOrder,
      },
    });
  }
  return INITIAL_CHIEF_COMPLAINTS.length;
}
