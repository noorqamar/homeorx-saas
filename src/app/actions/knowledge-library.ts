"use server";

import { revalidatePath as nextRevalidatePath } from "next/cache";

function revalidatePath(path: string) {
  try {
    nextRevalidatePath(path);
  } catch {
    // No-op outside Next.js request context
  }
}
import { db } from "@/lib/db";
import { requireApprovedDoctor, requireSuperAdmin } from "@/lib/rbac";
import {
  ensureKnowledgeLibraryBaseline,
  slugifyKnowledgeText,
} from "@/lib/knowledge-library-migration";
import {
  compareKnowledgeSourceVersions,
  parseKnowledgePageEntries,
} from "@/lib/knowledge-ingestion";

export async function getKnowledgeLibraryOverview() {
  await requireSuperAdmin();
  await ensureKnowledgeLibraryBaseline();

  const [sources, jobs, auditLogs] = await Promise.all([
    db.knowledgeSource.findMany({
      include: {
        versions: { orderBy: { versionNumber: "desc" } },
        _count: {
          select: { entries: true, documents: true, importJobs: true },
        },
      },
      orderBy: [{ updatedAt: "desc" }],
    }),
    db.knowledgeImportJob.findMany({
      include: {
        source: { select: { name: true, slug: true } },
        version: { select: { versionNumber: true, edition: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    db.knowledgeAuditLog.findMany({
      include: { source: { select: { name: true } } },
      orderBy: { timestamp: "desc" },
      take: 40,
    }),
  ]);

  const pendingReviewCounts = await db.knowledgeEntry.groupBy({
    by: ["sourceId"],
    where: { verificationStatus: "REVIEW_REQUIRED" },
    _count: { _all: true },
  });
  const pendingMap = new Map(
    pendingReviewCounts.map((r) => [r.sourceId, r._count._all])
  );

  return {
    sources: sources.map((s) => ({
      ...s,
      pendingReviewCount: pendingMap.get(s.id) ?? 0,
    })),
    jobs,
    auditLogs,
  };
}

export async function getKnowledgeSourceDetail(sourceId: string) {
  await requireSuperAdmin();
  await ensureKnowledgeLibraryBaseline();

  const source = await db.knowledgeSource.findUnique({
    where: { id: sourceId },
    include: {
      versions: {
        orderBy: { versionNumber: "desc" },
        include: {
          _count: { select: { entries: true, documents: true } },
        },
      },
      documents: {
        select: {
          id: true,
          versionId: true,
          originalFileName: true,
          mimeType: true,
          fileSize: true,
          totalPages: true,
          fileHash: true,
          extractionStatus: true,
          createdAt: true,
          pages: { orderBy: { pageNumber: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      },
      entries: {
        include: {
          remedies: {
            include: { remedy: true },
            orderBy: [{ combinationGroup: "asc" }, { sequence: "asc" }],
          },
        },
        orderBy: [{ sourcePage: "asc" }, { symptom: "asc" }],
        take: 300,
      },
      importJobs: { orderBy: { createdAt: "desc" }, take: 20 },
      auditLogs: { orderBy: { timestamp: "desc" }, take: 30 },
    },
  });

  if (!source) throw new Error("Knowledge source not found.");
  return source;
}

export async function createKnowledgeSource(input: {
  name: string;
  sourceType: string;
  title: string;
  author?: string;
  publisher?: string;
  edition?: string;
  publicationYear?: number | null;
  language?: string;
  description?: string;
  category?: string;
  copyrightStatus?: string;
  copyrightDeclared?: boolean;
  internalNotes?: string;
}) {
  const session = await requireSuperAdmin();
  const cleanName = input.name.trim();
  const cleanTitle = input.title.trim();
  if (!cleanName || !cleanTitle) {
    throw new Error("Source Display Name and Book Title are required.");
  }

  const slug = slugifyKnowledgeText(cleanName);
  if (!slug) throw new Error("Invalid Source Display Name.");

  const existing = await db.knowledgeSource.findFirst({
    where: {
      OR: [
        { slug },
        {
          title: { equals: cleanTitle, mode: "insensitive" },
          edition: input.edition?.trim() || null,
        },
      ],
    },
  });

  if (existing) {
    throw new Error(
      `A knowledge source with slug '${slug}' or identical title & edition already exists. Upload a new version on the existing source instead.`
    );
  }

  const created = await db.knowledgeSource.create({
    data: {
      slug,
      name: cleanName,
      sourceType: input.sourceType.trim() || "BOOK",
      title: cleanTitle,
      author: input.author?.trim() || null,
      publisher: input.publisher?.trim() || null,
      edition: input.edition?.trim() || null,
      publicationYear: input.publicationYear || null,
      language: input.language?.trim() || "English",
      description: input.description?.trim() || null,
      category: input.category?.trim() || null,
      status: "DRAFT",
      copyrightStatus: input.copyrightStatus?.trim() || "UNVERIFIED",
      copyrightDeclared: Boolean(input.copyrightDeclared),
      internalNotes: input.internalNotes?.trim() || null,
      createdBy: session.doctor.id,
    },
  });

  await db.knowledgeAuditLog.create({
    data: {
      sourceId: created.id,
      userId: session.doctor.id,
      action: "CREATE_SOURCE",
      newValue: JSON.stringify({ name: created.name, slug: created.slug, sourceType: created.sourceType }),
    },
  });

  revalidatePath("/admin");
  revalidatePath("/super-admin/knowledge-library");
  return created;
}

export async function updateKnowledgeSourceCopyright(
  sourceId: string,
  copyrightStatus: string,
  copyrightDeclared: boolean
) {
  const session = await requireSuperAdmin();
  const prev = await db.knowledgeSource.findUnique({ where: { id: sourceId } });
  if (!prev) throw new Error("Source not found.");

  const updated = await db.knowledgeSource.update({
    where: { id: sourceId },
    data: { copyrightStatus, copyrightDeclared },
  });

  await db.knowledgeAuditLog.create({
    data: {
      sourceId,
      userId: session.doctor.id,
      action: "UPDATE_COPYRIGHT_DECLARATION",
      previousValue: JSON.stringify({
        copyrightStatus: prev.copyrightStatus,
        copyrightDeclared: prev.copyrightDeclared,
      }),
      newValue: JSON.stringify({ copyrightStatus, copyrightDeclared }),
    },
  });

  revalidatePath(`/super-admin/knowledge-library/${sourceId}`);
  return updated;
}

export async function reviewKnowledgeEntry(
  entryId: string,
  action: "APPROVE" | "REJECT" | "EDIT",
  updates?: {
    symptom?: string;
    categoryName?: string;
    originalText?: string;
    reviewNotes?: string;
    remedyUpdates?: Array<{
      entryRemedyId: string;
      remedyName: string;
      potency: string | null;
      relationshipType: string;
      administrationNotes: string | null;
    }>;
  }
) {
  const session = await requireSuperAdmin();
  const entry = await db.knowledgeEntry.findUnique({
    where: { id: entryId },
    include: { remedies: { include: { remedy: true } } },
  });
  if (!entry) throw new Error("Knowledge entry not found.");

  if (updates?.remedyUpdates) {
    for (const ru of updates.remedyUpdates) {
      const normName = ru.remedyName.trim().toLowerCase();
      if (!normName) continue;
      const kr = await db.knowledgeRemedy.upsert({
        where: { normalizedName: normName },
        update: {},
        create: { normalizedName: normName, originalName: ru.remedyName.trim() },
      });
      await db.knowledgeEntryRemedy.update({
        where: { id: ru.entryRemedyId },
        data: {
          remedyId: kr.id,
          potency: ru.potency?.trim() || null,
          relationshipType: ru.relationshipType,
          administrationNotes: ru.administrationNotes?.trim() || null,
          needsManualReview: false,
        },
      });
    }
  }

  const nextStatus =
    action === "APPROVE"
      ? "APPROVED"
      : action === "REJECT"
      ? "REJECTED"
      : entry.verificationStatus;

  const updated = await db.knowledgeEntry.update({
    where: { id: entryId },
    data: {
      symptom: updates?.symptom?.trim() || entry.symptom,
      title: updates?.symptom?.trim() || entry.title,
      categoryName: updates?.categoryName?.trim() || entry.categoryName,
      originalText: updates?.originalText?.trim() || entry.originalText,
      reviewNotes:
        updates?.reviewNotes !== undefined ? updates.reviewNotes : entry.reviewNotes,
      verificationStatus: nextStatus,
      needsManualReview: action === "APPROVE" ? false : entry.needsManualReview,
    },
  });

  await db.knowledgeAuditLog.create({
    data: {
      sourceId: entry.sourceId,
      userId: session.doctor.id,
      action: `ENTRY_${action}`,
      previousValue: JSON.stringify({
        symptom: entry.symptom,
        status: entry.verificationStatus,
      }),
      newValue: JSON.stringify({
        symptom: updated.symptom,
        status: updated.verificationStatus,
      }),
    },
  });

  revalidatePath(`/super-admin/knowledge-library/${entry.sourceId}`);
  return updated;
}

export async function bulkApproveCleanEntries(sourceId: string, versionId: string) {
  const session = await requireSuperAdmin();

  // Never auto-approve uncertain entries (needsManualReview === true)
  const result = await db.knowledgeEntry.updateMany({
    where: {
      sourceId,
      versionId,
      verificationStatus: "REVIEW_REQUIRED",
      needsManualReview: false,
    },
    data: { verificationStatus: "APPROVED" },
  });

  await db.knowledgeAuditLog.create({
    data: {
      sourceId,
      userId: session.doctor.id,
      action: "BULK_APPROVE_VERIFIED_ENTRIES",
      newValue: JSON.stringify({ versionId, approvedCount: result.count }),
    },
  });

  revalidatePath(`/super-admin/knowledge-library/${sourceId}`);
  return { approvedCount: result.count };
}

export async function reprocessKnowledgePage(pageId: string, overrideText?: string) {
  const session = await requireSuperAdmin();
  const page = await db.knowledgePage.findUnique({
    where: { id: pageId },
    include: { document: true },
  });
  if (!page) throw new Error("Document page not found.");

  const textToProcess =
    overrideText !== undefined ? overrideText.trim() : page.extractedText;

  await db.knowledgePage.update({
    where: { id: pageId },
    data: {
      extractedText: textToProcess,
      ocrStatus: overrideText !== undefined ? "OCR_COMPLETED" : page.ocrStatus,
      verificationStatus: textToProcess.length > 0 ? "EXTRACTED" : "FAILED",
      errorMessage:
        textToProcess.length > 0
          ? null
          : "No text available on page. Provide OCR text or check source scan.",
    },
  });

  if (textToProcess.length > 0) {
    const parsed = parseKnowledgePageEntries(textToProcess, page.pageNumber);
    for (let idx = 0; idx < parsed.entries.length; idx++) {
      const item = parsed.entries[idx];
      const catSlug = slugifyKnowledgeText(item.categoryName) || "general";
      const cat = await db.knowledgeCategory.upsert({
        where: { sourceId_slug: { sourceId: page.document.sourceId, slug: catSlug } },
        update: { name: item.categoryName },
        create: {
          sourceId: page.document.sourceId,
          name: item.categoryName,
          slug: catSlug,
        },
      });
      const entryKey = `kl-${page.document.sourceId.slice(-6)}-${page.document.versionId.slice(-6)}-p${page.pageNumber}-i${idx}-${slugifyKnowledgeText(item.symptom).slice(0, 32)}`;
      const entry = await db.knowledgeEntry.upsert({
        where: { entryKey },
        update: {
          categoryId: cat.id,
          categoryName: item.categoryName,
          symptom: item.symptom,
          title: item.symptom,
          originalText: item.originalText,
          verificationStatus: "REVIEW_REQUIRED",
          needsManualReview: item.needsManualReview,
          reviewNotes: item.reviewNotes,
        },
        create: {
          entryKey,
          sourceId: page.document.sourceId,
          versionId: page.document.versionId,
          categoryId: cat.id,
          categoryName: item.categoryName,
          symptom: item.symptom,
          title: item.symptom,
          originalText: item.originalText,
          sourcePage: page.pageNumber,
          verificationStatus: "REVIEW_REQUIRED",
          needsManualReview: item.needsManualReview,
          reviewNotes: item.reviewNotes,
        },
      });

      await db.knowledgeEntryRemedy.deleteMany({ where: { entryId: entry.id } });
      for (const rem of item.remedies) {
        const normName = rem.remedyName.trim().toLowerCase();
        const kr = await db.knowledgeRemedy.upsert({
          where: { normalizedName: normName },
          update: {},
          create: { normalizedName: normName, originalName: rem.remedyName.trim() },
        });
        await db.knowledgeEntryRemedy.create({
          data: {
            entryId: entry.id,
            remedyId: kr.id,
            potency: rem.potency,
            combinationGroup: rem.combinationGroup,
            relationshipType: rem.relationshipType,
            sequence: rem.sequence,
            administrationNotes: rem.administrationNotes,
            frequency: rem.frequency,
            duration: rem.duration,
            needsManualReview: rem.needsManualReview,
            reviewNotes: rem.reviewNotes,
          },
        });
      }
    }
  }

  await db.knowledgeAuditLog.create({
    data: {
      sourceId: page.document.sourceId,
      userId: session.doctor.id,
      action: "REPROCESS_PAGE",
      newValue: JSON.stringify({ pageNumber: page.pageNumber, pageId }),
    },
  });

  revalidatePath(`/super-admin/knowledge-library/${page.document.sourceId}`);
  return { success: true };
}

export async function publishKnowledgeSource(sourceId: string, versionId: string) {
  const session = await requireSuperAdmin();
  const source = await db.knowledgeSource.findUnique({ where: { id: sourceId } });
  if (!source) throw new Error("Knowledge source not found.");

  if (!source.copyrightDeclared) {
    throw new Error(
      "Copyright / usage permission declaration is required before publishing a source."
    );
  }

  const approvedCount = await db.knowledgeEntry.count({
    where: { sourceId, versionId, verificationStatus: "APPROVED" },
  });
  if (approvedCount === 0) {
    throw new Error(
      "At least one extracted entry must be reviewed and approved before publishing."
    );
  }

  await db.$transaction([
    db.knowledgeSourceVersion.update({
      where: { id: versionId },
      data: { status: "PUBLISHED", publishedAt: new Date() },
    }),
    db.knowledgeSource.update({
      where: { id: sourceId },
      data: { status: "PUBLISHED", activeVersionId: versionId },
    }),
    db.knowledgeAuditLog.create({
      data: {
        sourceId,
        userId: session.doctor.id,
        action: "PUBLISH_SOURCE",
        previousValue: JSON.stringify({
          status: source.status,
          activeVersionId: source.activeVersionId,
        }),
        newValue: JSON.stringify({ status: "PUBLISHED", activeVersionId: versionId }),
      },
    }),
  ]);

  revalidatePath("/admin");
  revalidatePath(`/super-admin/knowledge-library/${sourceId}`);
  revalidatePath("/repertory");
  return { success: true, approvedCount };
}

export async function unpublishKnowledgeSource(sourceId: string) {
  const session = await requireSuperAdmin();
  const source = await db.knowledgeSource.findUnique({ where: { id: sourceId } });
  if (!source) throw new Error("Source not found.");

  await db.$transaction([
    db.knowledgeSource.update({
      where: { id: sourceId },
      data: { status: "APPROVED" },
    }),
    db.knowledgeAuditLog.create({
      data: {
        sourceId,
        userId: session.doctor.id,
        action: "UNPUBLISH_SOURCE",
        previousValue: source.status,
        newValue: "APPROVED",
      },
    }),
  ]);

  revalidatePath(`/super-admin/knowledge-library/${sourceId}`);
  revalidatePath("/repertory");
  return { success: true };
}

export async function archiveKnowledgeSource(sourceId: string) {
  const session = await requireSuperAdmin();
  const source = await db.knowledgeSource.findUnique({ where: { id: sourceId } });
  if (!source) throw new Error("Source not found.");

  await db.$transaction([
    db.knowledgeSource.update({
      where: { id: sourceId },
      data: { status: "ARCHIVED" },
    }),
    db.knowledgeAuditLog.create({
      data: {
        sourceId,
        userId: session.doctor.id,
        action: "ARCHIVE_SOURCE",
        previousValue: source.status,
        newValue: "ARCHIVED",
      },
    }),
  ]);

  revalidatePath(`/super-admin/knowledge-library/${sourceId}`);
  revalidatePath("/repertory");
  return { success: true };
}

export async function rollbackKnowledgeSourceVersion(
  sourceId: string,
  targetVersionId: string
) {
  const session = await requireSuperAdmin();
  const source = await db.knowledgeSource.findUnique({ where: { id: sourceId } });
  const target = await db.knowledgeSourceVersion.findUnique({
    where: { id: targetVersionId },
  });
  if (!source || !target || target.sourceId !== sourceId) {
    throw new Error("Target version not found for this source.");
  }

  await db.$transaction([
    db.knowledgeSourceVersion.update({
      where: { id: targetVersionId },
      data: { status: "PUBLISHED", publishedAt: new Date() },
    }),
    db.knowledgeSource.update({
      where: { id: sourceId },
      data: { status: "PUBLISHED", activeVersionId: targetVersionId },
    }),
    db.knowledgeAuditLog.create({
      data: {
        sourceId,
        userId: session.doctor.id,
        action: "ROLLBACK_VERSION",
        previousValue: source.activeVersionId || undefined,
        newValue: JSON.stringify({
          activeVersionId: targetVersionId,
          versionNumber: target.versionNumber,
        }),
      },
    }),
  ]);

  revalidatePath(`/super-admin/knowledge-library/${sourceId}`);
  revalidatePath("/repertory");
  return { success: true };
}

export async function compareKnowledgeVersionsAction(
  versionAId: string,
  versionBId: string
) {
  await requireSuperAdmin();
  return compareKnowledgeSourceVersions(versionAId, versionBId);
}

// ================= DOCTOR READ-ONLY QUERIES =================

export async function getPublishedKnowledgeSources() {
  await requireApprovedDoctor();
  await ensureKnowledgeLibraryBaseline();

  return db.knowledgeSource.findMany({
    where: { status: "PUBLISHED", activeVersionId: { not: null } },
    select: {
      id: true,
      slug: true,
      name: true,
      sourceType: true,
      activeVersionId: true,
    },
    orderBy: { name: "asc" },
  });
}

export async function searchPublishedKnowledgeEntries(params?: {
  query?: string;
  category?: string;
  sourceSlug?: string;
  excludeQuickPrescriber?: boolean;
  limit?: number;
}) {
  await requireApprovedDoctor();
  await ensureKnowledgeLibraryBaseline();

  const published = await db.knowledgeSource.findMany({
    where: {
      status: "PUBLISHED",
      activeVersionId: { not: null },
      ...(params?.excludeQuickPrescriber ? { slug: { not: "quick-prescriber" } } : {}),
      ...(params?.sourceSlug && params.sourceSlug !== "ALL"
        ? { slug: params.sourceSlug }
        : {}),
    },
    select: { activeVersionId: true },
  });

  const versionIds = published.map((s) => s.activeVersionId!).filter(Boolean);
  if (versionIds.length === 0) return [];

  const clean = params?.query?.trim() || "";
  const category = params?.category?.trim() || "ALL";
  const take = Math.min(Math.max(params?.limit ?? 100, 1), 200);

  return db.knowledgeEntry.findMany({
    where: {
      versionId: { in: versionIds },
      verificationStatus: "APPROVED",
      source: { status: "PUBLISHED" },
      ...(category !== "ALL" ? { categoryName: category } : {}),
      ...(clean.length > 0
        ? {
            OR: [
              { symptom: { contains: clean, mode: "insensitive" } },
              { categoryName: { contains: clean, mode: "insensitive" } },
              { originalText: { contains: clean, mode: "insensitive" } },
              {
                remedies: {
                  some: {
                    remedy: {
                      originalName: { contains: clean, mode: "insensitive" },
                    },
                  },
                },
              },
            ],
          }
        : {}),
    },
    include: {
      source: { select: { name: true, slug: true } },
      version: { select: { versionNumber: true } },
      remedies: {
        include: { remedy: true },
        orderBy: [{ combinationGroup: "asc" }, { sequence: "asc" }],
      },
    },
    orderBy: [{ sourcePage: "asc" }, { symptom: "asc" }],
    take,
  });
}
