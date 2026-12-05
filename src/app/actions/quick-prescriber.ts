"use server";

import { db } from "@/lib/db";
import { requireApprovedDoctor, requireSuperAdmin } from "@/lib/rbac";
import {
  ensureQuickPrescriberSeeded,
  importQuickPrescriberDataset,
} from "@/lib/quick-prescriber-import";

export interface QuickPrescriberSearchInput {
  query?: string;
  category?: string;
  limit?: number;
}

export async function searchQuickPrescriber(input?: QuickPrescriberSearchInput) {
  await requireApprovedDoctor();
  await ensureQuickPrescriberSeeded();

  const clean = input?.query?.trim() || "";
  const category = input?.category?.trim() || "ALL";
  const take = Math.min(Math.max(input?.limit ?? 150, 1), 200);

  const where: any = { active: true };

  if (category && category !== "ALL") {
    where.category = category;
  }

  if (clean.length > 0) {
    where.OR = [
      { symptom: { contains: clean, mode: "insensitive" } },
      { symptomDescription: { contains: clean, mode: "insensitive" } },
      { category: { contains: clean, mode: "insensitive" } },
      { subcategory: { contains: clean, mode: "insensitive" } },
      { originalSourceText: { contains: clean, mode: "insensitive" } },
      {
        remedies: {
          some: {
            OR: [
              { remedyName: { contains: clean, mode: "insensitive" } },
              { potency: { contains: clean, mode: "insensitive" } },
              { administrationNotes: { contains: clean, mode: "insensitive" } },
            ],
          },
        },
      },
    ];
  }

  return db.quickPrescriberEntry.findMany({
    where,
    include: {
      remedies: {
        orderBy: [{ combinationGroup: "asc" }, { sequence: "asc" }],
      },
    },
    orderBy: [{ sourcePage: "asc" }, { category: "asc" }, { symptom: "asc" }],
    take,
  });
}

export async function getQuickPrescriberCategories(): Promise<string[]> {
  await requireApprovedDoctor();
  await ensureQuickPrescriberSeeded();

  const rows = await db.quickPrescriberEntry.findMany({
    where: { active: true },
    select: { category: true },
    distinct: ["category"],
    orderBy: { category: "asc" },
  });

  return rows.map((r) => r.category);
}

export async function adminReimportQuickPrescriber() {
  await requireSuperAdmin();
  return importQuickPrescriberDataset({ force: true });
}
