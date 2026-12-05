import type { PrismaClient } from "@prisma/client";
import {
  buildScopeKey,
  INITIAL_AGGRAVATING_FACTORS,
  INITIAL_INVESTIGATIONS,
  INITIAL_RELIEVING_FACTORS,
} from "@/data/clinical-master-libraries";

let seedPromise: Promise<void> | null = null;

/**
 * Idempotently seeds the three global clinical master-data libraries if they are empty.
 * Never overwrites existing customized/deactivated records and never touches patient data.
 */
export async function ensureClinicalMasterLibrariesSeeded(prisma: PrismaClient): Promise<void> {
  if (!seedPromise) {
    seedPromise = (async () => {
      const [aggCount, relCount, invCount] = await Promise.all([
        prisma.aggravatingFactor.count({ where: { tenantId: null } }),
        prisma.relievingFactor.count({ where: { tenantId: null } }),
        prisma.investigation.count({ where: { tenantId: null } }),
      ]);

      const ops: Promise<unknown>[] = [];

      if (aggCount === 0) {
        ops.push(
          prisma.aggravatingFactor.createMany({
            data: INITIAL_AGGRAVATING_FACTORS.map((item) => ({
              tenantId: null,
              name: item.name,
              category: item.category,
              scopeKey: buildScopeKey(null, item.name),
              sortOrder: item.sortOrder,
              active: true,
            })),
            skipDuplicates: true,
          })
        );
      }

      if (relCount === 0) {
        ops.push(
          prisma.relievingFactor.createMany({
            data: INITIAL_RELIEVING_FACTORS.map((item) => ({
              tenantId: null,
              name: item.name,
              category: item.category,
              scopeKey: buildScopeKey(null, item.name),
              sortOrder: item.sortOrder,
              active: true,
            })),
            skipDuplicates: true,
          })
        );
      }

      if (invCount === 0) {
        ops.push(
          prisma.investigation.createMany({
            data: INITIAL_INVESTIGATIONS.map((item) => ({
              tenantId: null,
              name: item.name,
              category: item.category,
              scopeKey: buildScopeKey(null, item.name),
              sortOrder: item.sortOrder,
              active: true,
            })),
            skipDuplicates: true,
          })
        );
      }

      if (ops.length > 0) {
        await Promise.all(ops);
      }
    })().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }

  return seedPromise;
}

/**
 * Explicit idempotent upserter for prisma/seed.ts CLI runs.
 */
export async function seedClinicalMasterLibraries(prisma: PrismaClient): Promise<{
  aggravatingFactors: number;
  relievingFactors: number;
  investigations: number;
}> {
  for (const item of INITIAL_AGGRAVATING_FACTORS) {
    const scopeKey = buildScopeKey(null, item.name);
    await prisma.aggravatingFactor.upsert({
      where: { scopeKey },
      update: {},
      create: {
        tenantId: null,
        name: item.name,
        category: item.category,
        scopeKey,
        sortOrder: item.sortOrder,
        active: true,
      },
    });
  }

  for (const item of INITIAL_RELIEVING_FACTORS) {
    const scopeKey = buildScopeKey(null, item.name);
    await prisma.relievingFactor.upsert({
      where: { scopeKey },
      update: {},
      create: {
        tenantId: null,
        name: item.name,
        category: item.category,
        scopeKey,
        sortOrder: item.sortOrder,
        active: true,
      },
    });
  }

  for (const item of INITIAL_INVESTIGATIONS) {
    const scopeKey = buildScopeKey(null, item.name);
    await prisma.investigation.upsert({
      where: { scopeKey },
      update: {},
      create: {
        tenantId: null,
        name: item.name,
        category: item.category,
        scopeKey,
        sortOrder: item.sortOrder,
        active: true,
      },
    });
  }

  return {
    aggravatingFactors: INITIAL_AGGRAVATING_FACTORS.length,
    relievingFactors: INITIAL_RELIEVING_FACTORS.length,
    investigations: INITIAL_INVESTIGATIONS.length,
  };
}
