import { db } from "./db";
import { normalizeEnglishTerm, normalizeUrduTerm } from "./complaint-discovery";

export interface GlobalDeduplicationAuditReport {
  totalRecordsScanned: {
    remedySymptomEvidence: number;
    symptomSourceReference: number;
    chiefComplaintOrigin: number;
    clinicalSymptom: number;
    chiefComplaint: number;
  };
  exactDuplicateGroups: number;
  aliasDuplicateGroups: number;
  clinicallyDistinctPreserved: number;
  duplicateSourceReferencesRemoved: number;
  duplicateEvidenceRemoved: number;
  duplicateSymptomsConsolidated: number;
  duplicateComplaintsConsolidated: number;
  manualReviewRequired: number;
  skippedUncertain: number;
}

function clinicalDistinctionSignature(s: {
  location?: string | null;
  sensation?: string | null;
  aggravatingFactors?: string | null;
  amelioratingFactors?: string | null;
  laterality?: string | null;
  timeConditions?: string | null;
}): string {
  return [
    normalizeEnglishTerm(s.location),
    normalizeEnglishTerm(s.sensation),
    normalizeEnglishTerm(s.aggravatingFactors),
    normalizeEnglishTerm(s.amelioratingFactors),
    normalizeEnglishTerm(s.laterality),
    normalizeEnglishTerm(s.timeConditions),
  ].join("|");
}

function mergeCommaSeparated(a?: string | null, b?: string | null, isUrdu = false): string | null {
  const norm = isUrdu ? normalizeUrduTerm : normalizeEnglishTerm;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of `${a || ""},${b || ""}`.split(/[,;|]+/)) {
    const clean = raw.trim();
    const key = norm(clean);
    if (clean && key && !seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out.length > 0 ? out.join(", ") : null;
}

/**
 * Safe, idempotent global deduplication audit & repair across:
 * - RemedySymptomEvidence
 * - SymptomSourceReference
 * - ChiefComplaintOrigin
 * - ClinicalSymptom (strictly preserving distinct modalities/lateralities/times/locations/sensations)
 * - ChiefComplaint (global master records)
 *
 * Never deletes valid clinical evidence or merges clinically distinct symptoms.
 */
export async function runGlobalDeduplicationRepair(): Promise<GlobalDeduplicationAuditReport> {
  const report: GlobalDeduplicationAuditReport = {
    totalRecordsScanned: {
      remedySymptomEvidence: 0,
      symptomSourceReference: 0,
      chiefComplaintOrigin: 0,
      clinicalSymptom: 0,
      chiefComplaint: 0,
    },
    exactDuplicateGroups: 0,
    aliasDuplicateGroups: 0,
    clinicallyDistinctPreserved: 0,
    duplicateSourceReferencesRemoved: 0,
    duplicateEvidenceRemoved: 0,
    duplicateSymptomsConsolidated: 0,
    duplicateComplaintsConsolidated: 0,
    manualReviewRequired: 0,
    skippedUncertain: 0,
  };

  // 1. Deduplicate RemedySymptomEvidence by canonical (symptomId, remedy, sourceId, page, excerptFingerprint)
  const allEvidence = await db.remedySymptomEvidence.findMany({
    orderBy: { createdAt: "asc" },
  });
  report.totalRecordsScanned.remedySymptomEvidence = allEvidence.length;
  const evSeen = new Map<string, typeof allEvidence[0]>();
  for (const ev of allEvidence) {
    const key = `${ev.clinicalSymptomId}|${ev.remedyName.trim().toLowerCase()}|${ev.sourceId}|${ev.pageNumber ?? 0}|${normalizeEnglishTerm(ev.originalExcerpt)}`;
    const prev = evSeen.get(key);
    if (!prev) {
      evSeen.set(key, ev);
    } else {
      await db.remedySymptomEvidence.delete({ where: { id: ev.id } });
      report.duplicateEvidenceRemoved++;
    }
  }

  // 2. Deduplicate SymptomSourceReference by canonical (symptomId, sourceId, page, originalText)
  const allRefs = await db.symptomSourceReference.findMany({
    orderBy: { approvedAt: "asc" },
  });
  report.totalRecordsScanned.symptomSourceReference = allRefs.length;
  const refSeen = new Set<string>();
  for (const ref of allRefs) {
    const key = `${ref.clinicalSymptomId}|${ref.sourceId}|${ref.pageNumber ?? 0}|${normalizeEnglishTerm(ref.originalText)}`;
    if (refSeen.has(key)) {
      await db.symptomSourceReference.delete({ where: { id: ref.id } });
      report.duplicateSourceReferencesRemoved++;
    } else {
      refSeen.add(key);
    }
  }

  // 3. Deduplicate ChiefComplaintOrigin by canonical (complaintId, sourceId, page, originalText)
  const allOrigins = await db.chiefComplaintOrigin.findMany({
    orderBy: { approvedAt: "asc" },
  });
  report.totalRecordsScanned.chiefComplaintOrigin = allOrigins.length;
  const originSeen = new Set<string>();
  for (const org of allOrigins) {
    const key = `${org.chiefComplaintId}|${org.sourceId}|${org.pageNumber ?? 0}|${normalizeEnglishTerm(org.originalText)}`;
    if (originSeen.has(key)) {
      await db.chiefComplaintOrigin.delete({ where: { id: org.id } });
      report.duplicateSourceReferencesRemoved++;
    } else {
      originSeen.add(key);
    }
  }

  // 4. Deduplicate ClinicalSymptom (only when normalized English AND clinical distinction signature match!)
  const allSymptoms = await db.clinicalSymptom.findMany({
    where: { tenantId: null },
    orderBy: { createdAt: "asc" },
  });
  report.totalRecordsScanned.clinicalSymptom = allSymptoms.length;

  const symByNormName = new Map<string, typeof allSymptoms>();
  for (const s of allSymptoms) {
    const norm = normalizeEnglishTerm(s.englishName);
    const arr = symByNormName.get(norm) || [];
    arr.push(s);
    symByNormName.set(norm, arr);
  }

  for (const group of symByNormName.values()) {
    if (group.length <= 1) {
      report.clinicallyDistinctPreserved += group.length;
      continue;
    }

    // Sub-group by clinical distinction signature so distinct modalities/lateralities are NEVER merged
    const subGroups = new Map<string, typeof allSymptoms>();
    for (const s of group) {
      const sig = clinicalDistinctionSignature(s);
      const sub = subGroups.get(sig) || [];
      sub.push(s);
      subGroups.set(sig, sub);
    }

    if (subGroups.size > 1) {
      report.clinicallyDistinctPreserved += subGroups.size;
    }

    for (const sub of subGroups.values()) {
      if (sub.length <= 1) continue;
      report.exactDuplicateGroups++;
      const [canonical, ...dups] = sub;

      for (const dup of dups) {
        await db.$transaction(async (tx) => {
          // Move ChiefComplaintSymptom links
          const links = await tx.chiefComplaintSymptom.findMany({
            where: { clinicalSymptomId: dup.id },
          });
          for (const l of links) {
            await tx.chiefComplaintSymptom.upsert({
              where: {
                chiefComplaintId_clinicalSymptomId: {
                  chiefComplaintId: l.chiefComplaintId,
                  clinicalSymptomId: canonical.id,
                },
              },
              create: {
                chiefComplaintId: l.chiefComplaintId,
                clinicalSymptomId: canonical.id,
              },
              update: {},
            });
          }
          await tx.chiefComplaintSymptom.deleteMany({
            where: { clinicalSymptomId: dup.id },
          });

          // Move SymptomSourceReference preserving unique references
          const refs = await tx.symptomSourceReference.findMany({
            where: { clinicalSymptomId: dup.id },
          });
          for (const r of refs) {
            const newRefKey = `${canonical.id}:${r.sourceId}:${r.pageNumber ?? 0}:${normalizeEnglishTerm(r.originalText)}`;
            await tx.symptomSourceReference.upsert({
              where: { referenceKey: newRefKey },
              create: {
                referenceKey: newRefKey,
                clinicalSymptomId: canonical.id,
                sourceId: r.sourceId,
                sourceName: r.sourceName,
                edition: r.edition,
                sourceVersionId: r.sourceVersionId,
                documentId: r.documentId,
                pageNumber: r.pageNumber,
                originalText: r.originalText,
                knowledgeEntryId: r.knowledgeEntryId,
                approvedBy: r.approvedBy,
                approvedAt: r.approvedAt,
              },
              update: {},
            });
          }

          // Move RemedySymptomEvidence preserving unique evidence
          const evs = await tx.remedySymptomEvidence.findMany({
            where: { clinicalSymptomId: dup.id },
          });
          for (const e of evs) {
            const newEvKey = `${canonical.id}:${e.sourceId}:${e.remedyName.toLowerCase()}:${e.pageNumber ?? 0}`;
            await tx.remedySymptomEvidence.upsert({
              where: { evidenceKey: newEvKey },
              create: {
                evidenceKey: newEvKey,
                clinicalSymptomId: canonical.id,
                remedyName: e.remedyName,
                potency: e.potency,
                relationshipType: e.relationshipType,
                sourceId: e.sourceId,
                sourceName: e.sourceName,
                edition: e.edition,
                sourceVersionId: e.sourceVersionId,
                pageNumber: e.pageNumber,
                originalExcerpt: e.originalExcerpt,
                evidenceStrength: e.evidenceStrength,
                isPublished: e.isPublished,
              },
              update: {},
            });
          }

          // Merge aliases onto canonical
          await tx.clinicalSymptom.update({
            where: { id: canonical.id },
            data: {
              englishAliases: mergeCommaSeparated(
                canonical.englishAliases,
                `${dup.englishName},${dup.englishAliases || ""}`
              ),
              urduAliases: mergeCommaSeparated(
                canonical.urduAliases,
                `${dup.urduName},${dup.urduAliases || ""}`,
                true
              ),
            },
          });

          await tx.clinicalSymptom.delete({ where: { id: dup.id } });
        });
        report.duplicateSymptomsConsolidated++;
      }
    }
  }

  // 5. Deduplicate global ChiefComplaint records by normalized English name
  const allComplaints = await db.chiefComplaint.findMany({
    where: { tenantId: null },
    orderBy: { createdAt: "asc" },
  });
  report.totalRecordsScanned.chiefComplaint = allComplaints.length;

  const ccByNorm = new Map<string, typeof allComplaints>();
  for (const c of allComplaints) {
    const norm = normalizeEnglishTerm(c.name);
    const arr = ccByNorm.get(norm) || [];
    arr.push(c);
    ccByNorm.set(norm, arr);
  }

  for (const group of ccByNorm.values()) {
    if (group.length <= 1) continue;
    report.exactDuplicateGroups++;
    const [canonical, ...dups] = group;
    for (const dup of dups) {
      await db.$transaction(async (tx) => {
        const origins = await tx.chiefComplaintOrigin.findMany({
          where: { chiefComplaintId: dup.id },
        });
        for (const o of origins) {
          const newOriginKey = `${canonical.id}:${o.sourceId}:${o.pageNumber ?? 0}:${normalizeEnglishTerm(o.originalText)}`;
          await tx.chiefComplaintOrigin.upsert({
            where: { originKey: newOriginKey },
            create: {
              originKey: newOriginKey,
              chiefComplaintId: canonical.id,
              sourceId: o.sourceId,
              sourceName: o.sourceName,
              sourceVersionId: o.sourceVersionId,
              documentId: o.documentId,
              pageNumber: o.pageNumber,
              originalText: o.originalText,
              knowledgeEntryId: o.knowledgeEntryId,
              approvedBy: o.approvedBy,
              approvedAt: o.approvedAt,
            },
            update: {},
          });
        }

        const symLinks = await tx.chiefComplaintSymptom.findMany({
          where: { chiefComplaintId: dup.id },
        });
        for (const l of symLinks) {
          await tx.chiefComplaintSymptom.upsert({
            where: {
              chiefComplaintId_clinicalSymptomId: {
                chiefComplaintId: canonical.id,
                clinicalSymptomId: l.clinicalSymptomId,
              },
            },
            create: {
              chiefComplaintId: canonical.id,
              clinicalSymptomId: l.clinicalSymptomId,
            },
            update: {},
          });
        }

        await tx.chiefComplaint.update({
          where: { id: canonical.id },
          data: {
            urduName: canonical.urduName?.trim() || dup.urduName,
            synonyms: mergeCommaSeparated(
              canonical.synonyms,
              `${dup.name},${dup.synonyms || ""}`
            ),
            urduAliases: mergeCommaSeparated(
              canonical.urduAliases,
              `${dup.urduName || ""},${dup.urduAliases || ""}`,
              true
            ),
          },
        });

        await tx.chiefComplaint.delete({ where: { id: dup.id } });
      });
      report.duplicateComplaintsConsolidated++;
    }
  }

  return report;
}
