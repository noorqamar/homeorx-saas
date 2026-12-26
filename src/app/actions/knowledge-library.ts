"use server";

import { revalidatePath as nextRevalidatePath } from "next/cache";

function revalidatePath(path: string) {
  try {
    nextRevalidatePath(path);
  } catch {
    // No-op outside Next.js request context
  }
}
import { processApprovedBook } from "@/lib/approved-book-sync";
import { db } from "@/lib/db";
import {
  assertSameOriginFromHeaders,
  requireApprovedDoctor,
  requireSuperAdmin,
} from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import { isProtectedKnowledgeSource } from "@/lib/knowledge-constants";
import {
  ensureKnowledgeLibraryBaseline,
  slugifyKnowledgeText,
} from "@/lib/knowledge-library-migration";
import {
  compareKnowledgeSourceVersions,
  parseKnowledgePageEntries,
  translateStagedEntry,
  reprocessKnowledgeDocumentStaging,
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
      : entry.verificationStatus === "REVIEW_REQUIRED" ? "EDITED" : entry.verificationStatus;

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

  // Approve REVIEW_REQUIRED entries that are either clean (needsManualReview: false)
  // or have a valid symptom + at least one remedy with potency or dose/frequency.
  const candidates = await db.knowledgeEntry.findMany({
    where: {
      sourceId,
      versionId,
      verificationStatus: "REVIEW_REQUIRED",
    },
    select: {
      id: true,
      symptom: true,
      needsManualReview: true,
      remedies: {
        select: {
          potency: true,
          frequency: true,
          administrationNotes: true,
          remedy: { select: { originalName: true } },
        },
      },
    },
  });

  const approvableIds = candidates
    .filter((entry) => {
      if (!entry.needsManualReview) return true;
      if (!entry.symptom || entry.symptom.trim().length < 5) return false;
      return entry.remedies.some(
        (r) =>
          Boolean(r.remedy?.originalName?.trim()) &&
          (Boolean(r.potency?.trim()) ||
            Boolean(r.frequency?.trim()) ||
            Boolean(r.administrationNotes?.trim()))
      );
    })
    .map((e) => e.id);

  let approvedCount = 0;
  if (approvableIds.length > 0) {
    const result = await db.knowledgeEntry.updateMany({
      where: { id: { in: approvableIds } },
      data: { verificationStatus: "APPROVED" },
    });
    approvedCount = result.count;
  }

  const [alreadyApprovedCount, pendingReviewCount] = await Promise.all([
    db.knowledgeEntry.count({
      where: { sourceId, versionId, verificationStatus: "APPROVED" },
    }),
    db.knowledgeEntry.count({
      where: { sourceId, versionId, verificationStatus: "REVIEW_REQUIRED" },
    }),
  ]);

  await db.knowledgeAuditLog.create({
    data: {
      sourceId,
      userId: session.doctor.id,
      action: "BULK_APPROVE_VERIFIED_ENTRIES",
      newValue: JSON.stringify({
        versionId,
        approvedCount,
        alreadyApprovedCount,
        pendingReviewCount,
      }),
    },
  });

  revalidatePath(`/super-admin/knowledge-library/${sourceId}`);
  return { approvedCount, alreadyApprovedCount, pendingReviewCount };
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
      const prior = await db.knowledgeEntry.findUnique({ where: { entryKey } });
      if (prior && prior.verificationStatus !== "REVIEW_REQUIRED") continue;
      await translateStagedEntry(item);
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
  revalidatePath("/super-admin/knowledge-library");
  revalidatePath("/repertory");
  return { success: true };
}

export async function archiveKnowledgeSource(sourceId: string) {
  let session: Awaited<ReturnType<typeof requireSuperAdmin>>;
  try {
    session = await requireSuperAdmin();
  } catch (err: any) {
    throw new Error(`AUTHORIZATION_FAILED: ${err?.message || "Super Admin access required."}`);
  }
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("AUTHORIZATION_FAILED: Cross-origin request rejected.");
  }

  const source = await db.knowledgeSource.findUnique({ where: { id: sourceId } });
  if (!source) {
    throw new Error("SOURCE_NOT_FOUND: Knowledge source not found.");
  }

  if (source.status === "ARCHIVED") {
    return {
      success: true,
      code: "SOURCE_ALREADY_ARCHIVED" as const,
      status: "ARCHIVED" as const,
      source,
    };
  }

  try {
    const [updated] = await db.$transaction([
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
    revalidatePath("/super-admin/knowledge-library");
    revalidatePath("/repertory");
    return { success: true, status: "ARCHIVED" as const, source: updated };
  } catch (err: any) {
    console.error("[KnowledgeLibrary] archiveKnowledgeSource DB error:", err?.message || err);
    throw new Error("DATABASE_UPDATE_FAILED: Unable to archive knowledge source.");
  }
}

export async function unarchiveKnowledgeSource(sourceId: string) {
  let session: Awaited<ReturnType<typeof requireSuperAdmin>>;
  try {
    session = await requireSuperAdmin();
  } catch (err: any) {
    throw new Error(`AUTHORIZATION_FAILED: ${err?.message || "Super Admin access required."}`);
  }
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("AUTHORIZATION_FAILED: Cross-origin request rejected.");
  }

  const source = await db.knowledgeSource.findUnique({
    where: { id: sourceId },
    include: {
      versions: {
        orderBy: { versionNumber: "desc" },
        take: 1,
        select: { status: true },
      },
    },
  });
  if (!source) {
    throw new Error("SOURCE_NOT_FOUND: Knowledge source not found.");
  }

  if (source.status !== "ARCHIVED") {
    return {
      success: true,
      code: "SOURCE_ALREADY_ACTIVE" as const,
      status: source.status,
      source,
    };
  }

  const latestVersionStatus = source.versions?.[0]?.status;
  const nextStatus = source.activeVersionId
    ? "PUBLISHED"
    : latestVersionStatus === "REVIEW_REQUIRED"
      ? "REVIEW_REQUIRED"
      : "DRAFT";

  try {
    const [updated] = await db.$transaction([
      db.knowledgeSource.update({
        where: { id: sourceId },
        data: { status: nextStatus },
      }),
      db.knowledgeAuditLog.create({
        data: {
          sourceId,
          userId: session.doctor.id,
          action: "UNARCHIVE_SOURCE",
          previousValue: source.status,
          newValue: nextStatus,
        },
      }),
    ]);

    revalidatePath(`/super-admin/knowledge-library/${sourceId}`);
    revalidatePath("/super-admin/knowledge-library");
    revalidatePath("/repertory");
    return { success: true, status: nextStatus, source: updated };
  } catch (err: any) {
    console.error("[KnowledgeLibrary] unarchiveKnowledgeSource DB error:", err?.message || err);
    throw new Error("DATABASE_UPDATE_FAILED: Unable to unarchive knowledge source.");
  }
}

export interface KnowledgeSourceDeletePreview {
  sourceId: string;
  name: string;
  slug: string;
  sourceType: string;
  status: string;
  isProtected: boolean;
  protectionReason: string | null;
  versionsCount: number;
  documentsCount: number;
  entriesCount: number;
  pagesCount: number;
  activeImportJobsCount: number;
  sharedStorageFilesCount: number;
  exclusiveStorageFilesCount: number;
  canDelete: boolean;
  blockReason: string | null;
}

export async function getKnowledgeSourceDeletePreview(
  sourceId: string
): Promise<KnowledgeSourceDeletePreview> {
  await requireSuperAdmin();
  const cleanId = (sourceId || "").trim();
  if (!cleanId) throw new Error("Invalid source ID.");

  const source = await db.knowledgeSource.findUnique({
    where: { id: cleanId },
    include: {
      documents: {
        select: { id: true, storagePath: true, fileHash: true },
      },
      _count: {
        select: {
          versions: true,
          documents: true,
          entries: true,
        },
      },
    },
  });

  if (!source) {
    throw new Error("Knowledge source not found.");
  }

  const [pagesCount, activeImportJobsCount, sharedDocs] = await Promise.all([
    db.knowledgePage.count({
      where: { document: { sourceId: cleanId } },
    }),
    db.knowledgeImportJob.count({
      where: { sourceId: cleanId, status: { in: ["PROCESSING", "QUEUED"] } },
    }),
    source.documents.length > 0
      ? db.knowledgeDocument.findMany({
          where: {
            sourceId: { not: cleanId },
            OR: [
              { storagePath: { in: source.documents.map((d) => d.storagePath) } },
              { fileHash: { in: source.documents.map((d) => d.fileHash) } },
            ],
          },
          select: { storagePath: true, fileHash: true },
        })
      : Promise.resolve([]),
  ]);

  const sharedPaths = new Set(sharedDocs.map((d) => d.storagePath));
  const sharedHashes = new Set(sharedDocs.map((d) => d.fileHash));
  let sharedStorageFilesCount = 0;
  let exclusiveStorageFilesCount = 0;
  for (const doc of source.documents) {
    if (sharedPaths.has(doc.storagePath) || sharedHashes.has(doc.fileHash)) {
      sharedStorageFilesCount++;
    } else {
      exclusiveStorageFilesCount++;
    }
  }

  const protectedFlag = isProtectedKnowledgeSource(source);
  const protectionReason = protectedFlag
    ? `"${source.name}" is a protected core clinical reference source and cannot be permanently deleted. You may archive or unpublish it if needed.`
    : null;

  let blockReason: string | null = protectionReason;
  if (!blockReason && activeImportJobsCount > 0) {
    blockReason =
      "Cannot delete this source while an import job is actively queued or processing. Please wait for the job to finish.";
  }

  return {
    sourceId: source.id,
    name: source.name,
    slug: source.slug,
    sourceType: source.sourceType,
    status: source.status,
    isProtected: protectedFlag,
    protectionReason,
    versionsCount: source._count.versions,
    documentsCount: source._count.documents,
    entriesCount: source._count.entries,
    pagesCount,
    activeImportJobsCount,
    sharedStorageFilesCount,
    exclusiveStorageFilesCount,
    canDelete: !blockReason,
    blockReason,
  };
}

/**
 * Safely deletes exclusive external storage objects for a deleted KnowledgeSource.
 * Never deletes storage objects shared with any other source or version.
 */
async function cleanupExclusiveStoragePaths(
  exclusivePaths: string[]
): Promise<{ cleaned: string[]; warnings: string[] }> {
  const cleaned: string[] = [];
  const warnings: string[] = [];
  if (exclusivePaths.length === 0) {
    return { cleaned, warnings };
  }

  // KnowledgeDocument files are primarily stored inline in PostgreSQL (fileDataBase64).
  // If Firebase Storage is configured and holds a copy at storagePath, remove only exclusive objects.
  if (
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
    process.env.FIREBASE_ADMIN_PRIVATE_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
  ) {
    try {
      const { getApps } = await import("firebase-admin/app");
      if (getApps().length > 0) {
        const { getStorage } = await import("firebase-admin/storage");
        const bucket = getStorage().bucket(
          process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
        );
        for (const storagePath of exclusivePaths) {
          try {
            const file = bucket.file(storagePath);
            const [exists] = await file.exists();
            if (exists) {
              await file.delete();
              cleaned.push(storagePath);
            }
          } catch (err: any) {
            warnings.push(
              `Storage cleanup note for ${storagePath}: ${err?.message || "skipped"}`
            );
          }
        }
      }
    } catch (err: any) {
      warnings.push(`Storage cleanup note: ${err?.message || "skipped"}`);
    }
  }

  return { cleaned, warnings };
}

export async function deleteKnowledgeSource(input: {
  sourceId: string;
  confirmSourceName: string;
}) {
  const session = await requireSuperAdmin();

  if (!(await assertSameOriginFromHeaders())) {
    await recordAuditLog({
      actorUid: session.actorUid,
      eventType: "DELETE_KNOWLEDGE_SOURCE",
      outcome: "DENIED",
      metadata: {
        reason: "CROSS_ORIGIN_REJECTED",
        sourceId: input?.sourceId || null,
      },
    });
    throw new Error("FORBIDDEN: Cross-origin delete request rejected.");
  }

  const sourceId = typeof input?.sourceId === "string" ? input.sourceId.trim() : "";
  const confirmSourceName =
    typeof input?.confirmSourceName === "string" ? input.confirmSourceName.trim() : "";

  if (!sourceId) {
    throw new Error("Invalid source ID.");
  }
  if (!confirmSourceName) {
    throw new Error("Please type the exact source name to confirm permanent deletion.");
  }

  // Execute dependency checks and source-owned deletion inside a single atomic transaction
  const txResult = await db.$transaction(async (tx) => {
    const source = await tx.knowledgeSource.findUnique({
      where: { id: sourceId },
      include: {
        documents: {
          select: { id: true, storagePath: true, fileHash: true },
        },
        _count: {
          select: {
            versions: true,
            documents: true,
            entries: true,
            categories: true,
            importJobs: true,
          },
        },
      },
    });

    if (!source) {
      throw new Error("Knowledge source not found.");
    }

    if (isProtectedKnowledgeSource(source)) {
      throw new Error(
        `FORBIDDEN: "${source.name}" is a protected clinical reference source and cannot be permanently deleted.`
      );
    }

    if (confirmSourceName !== source.name.trim()) {
      throw new Error(
        `Confirmation name mismatch. Please type "${source.name}" exactly to confirm deletion.`
      );
    }

    const activeJobs = await tx.knowledgeImportJob.count({
      where: { sourceId, status: { in: ["PROCESSING", "QUEUED"] } },
    });
    if (activeJobs > 0) {
      throw new Error(
        "Cannot delete this source while an import job is actively queued or processing."
      );
    }

    // Identify storage paths owned exclusively by this source (never delete shared objects)
    const docPaths = source.documents.map((d) => d.storagePath);
    const docHashes = source.documents.map((d) => d.fileHash);
    const sharedDocs =
      docPaths.length > 0
        ? await tx.knowledgeDocument.findMany({
            where: {
              sourceId: { not: sourceId },
              OR: [
                { storagePath: { in: docPaths } },
                { fileHash: { in: docHashes } },
              ],
            },
            select: { storagePath: true, fileHash: true },
          })
        : [];
    const sharedPathSet = new Set(sharedDocs.map((d) => d.storagePath));
    const sharedHashSet = new Set(sharedDocs.map((d) => d.fileHash));
    const exclusiveStoragePaths = source.documents
      .filter(
        (d) => !sharedPathSet.has(d.storagePath) && !sharedHashSet.has(d.fileHash)
      )
      .map((d) => d.storagePath);

    // Clear any cross-source duplicateOfEntryId pointers referencing entries of this source
    const sourceEntryIds = await tx.knowledgeEntry.findMany({
      where: { sourceId },
      select: { id: true },
    });
    if (sourceEntryIds.length > 0) {
      await tx.knowledgeEntry.updateMany({
        where: {
          sourceId: { not: sourceId },
          duplicateOfEntryId: { in: sourceEntryIds.map((e) => e.id) },
        },
        data: { duplicateOfEntryId: null },
      });
    }

    // Delete strictly source-owned records in explicit dependency order
    const deletedRemedies = await tx.knowledgeEntryRemedy.deleteMany({
      where: { entry: { sourceId } },
    });
    const deletedEntries = await tx.knowledgeEntry.deleteMany({
      where: { sourceId },
    });
    const deletedPages = await tx.knowledgePage.deleteMany({
      where: { document: { sourceId } },
    });
    const deletedJobs = await tx.knowledgeImportJob.deleteMany({
      where: { sourceId },
    });
    const deletedDocs = await tx.knowledgeDocument.deleteMany({
      where: { sourceId },
    });
    const deletedCategories = await tx.knowledgeCategory.deleteMany({
      where: { sourceId },
    });
    await tx.chiefComplaintCandidate.deleteMany({
      where: { sourceId },
    });
    await tx.chiefComplaintOrigin.deleteMany({
      where: { sourceId },
    });
    await tx.symptomDiscoveryCandidate.deleteMany({
      where: { sourceId },
    });
    await tx.symptomSourceReference.deleteMany({
      where: { sourceId },
    });
    await tx.remedySymptomEvidence.deleteMany({
      where: { sourceId },
    });
    await tx.knowledgeAuditLog.deleteMany({
      where: { sourceId },
    });
    const deletedVersions = await tx.knowledgeSourceVersion.deleteMany({
      where: { sourceId },
    });
    await tx.knowledgeSource.delete({
      where: { id: sourceId },
    });

    return {
      sourceName: source.name,
      sourceSlug: source.slug,
      sourceType: source.sourceType,
      exclusiveStoragePaths,
      sharedStorageSkippedCount:
        source.documents.length - exclusiveStoragePaths.length,
      deletedCounts: {
        versions: deletedVersions.count,
        documents: deletedDocs.count,
        pages: deletedPages.count,
        entries: deletedEntries.count,
        entryRemedies: deletedRemedies.count,
        categories: deletedCategories.count,
        importJobs: deletedJobs.count,
      },
    };
  });

  // Clean up exclusive external storage files safely after DB commit
  const storageResult = await cleanupExclusiveStoragePaths(
    txResult.exclusiveStoragePaths
  );

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "DELETE_KNOWLEDGE_SOURCE",
    outcome: "SUCCESS",
    metadata: {
      sourceId,
      sourceName: txResult.sourceName,
      sourceSlug: txResult.sourceSlug,
      sourceType: txResult.sourceType,
      adminId: session.doctor.id,
      adminEmail: session.doctor.email,
      deletedCounts: txResult.deletedCounts,
      cleanedStoragePaths: storageResult.cleaned,
      sharedStorageSkippedCount: txResult.sharedStorageSkippedCount,
      storageWarnings: storageResult.warnings,
      timestamp: new Date().toISOString(),
    },
  });

  revalidatePath("/super-admin/knowledge-library");
  revalidatePath(`/super-admin/knowledge-library/${sourceId}`);
  revalidatePath("/admin");
  revalidatePath("/repertory");

  return {
    success: true,
    deletedSourceId: sourceId,
    deletedSourceName: txResult.sourceName,
    deletedCounts: txResult.deletedCounts,
    cleanedStoragePaths: storageResult.cleaned,
    storageWarnings: storageResult.warnings,
  };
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
  revalidatePath("/super-admin/knowledge-library");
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

export async function reprocessKnowledgeDocumentStagingAction(
  sourceId: string,
  versionId: string
) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) {
    throw new Error("AUTHORIZATION_FAILED: Cross-origin request rejected.");
  }

  const res = await reprocessKnowledgeDocumentStaging({
    sourceId,
    versionId,
    actorUserId: session.doctor.id,
  });

  revalidatePath(`/super-admin/knowledge-library/${sourceId}`);
  revalidatePath("/super-admin/knowledge-library");
  return res;
}

export async function syncApprovedClinicalEntries(sourceId: string, versionId: string, apply = false) {
  const session = await requireSuperAdmin();
  if (!(await assertSameOriginFromHeaders())) throw new Error("Invalid request origin.");
  const result = await processApprovedBook(sourceId, versionId, apply ? session.doctor.id : undefined);
  if (apply) revalidatePath("/prescriptions/new");
  return result;
}
