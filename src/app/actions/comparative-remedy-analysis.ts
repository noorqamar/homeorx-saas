"use server";

import { db } from "@/lib/db";
import { requireApprovedDoctor } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import { normalizeEnglishTerm } from "@/lib/complaint-discovery";
import {
  rankComparativeRemedyEvidence,
  type ComparativeAnalysisOutput,
  type RawEvidenceRecord,
  type SelectedSymptomInput,
} from "@/lib/comparative-remedy-analysis";

/**
 * Runs Multi-Book Comparative Remedy Analysis for a doctor's selected symptoms.
 * - Searches ONLY published/approved Knowledge Library sources, Quick Prescriber,
 *   and active Kent Repertory rubrics.
 * - Scopes saved comparison session strictly to tenantId + doctorId.
 * - Never auto-prescribes or auto-selects potencies/dosages.
 */
export async function runComparativeRemedyAnalysisAction(input: {
  patientId?: string | null;
  chiefComplaints: string[];
  selectedSymptoms: SelectedSymptomInput[];
}): Promise<{
  sessionId: string;
  analysis: ComparativeAnalysisOutput;
}> {
  const session = await requireApprovedDoctor();

  const cleanSymptoms = (input.selectedSymptoms || []).filter(
    (s) => s.englishName && s.englishName.trim().length > 0
  );

  if (cleanSymptoms.length === 0) {
    return {
      sessionId: "",
      analysis: {
        algorithmVersion: "v1.1",
        insufficientEvidence: true,
        insufficientReason: "Insufficient source evidence for a reliable ranking.",
        sourcesChecked: [],
        deduplicationStats: {
          rawEvidenceCount: 0,
          canonicalEvidenceCount: 0,
          duplicatesRemoved: 0,
        },
        rankedRemedies: [],
      },
    };
  }

  // Verify patient ownership if patientId is supplied
  if (input.patientId) {
    const patient = await db.patient.findFirst({
      where: {
        id: input.patientId,
        tenantId: session.tenantId,
      },
      select: { id: true },
    });
    if (!patient) {
      throw new Error("FORBIDDEN: Patient not found in current clinic scope.");
    }
  }

  const evidenceRecords: RawEvidenceRecord[] = [];
  const symptomIds = cleanSymptoms
    .map((s) => s.id)
    .filter((id): id is string => Boolean(id));

  // 1. Direct RemedySymptomEvidence from published Knowledge Sources
  if (symptomIds.length > 0) {
    const directEvidence = await db.remedySymptomEvidence.findMany({
      where: {
        clinicalSymptomId: { in: symptomIds },
        isPublished: true,
        source: {
          status: { in: ["PUBLISHED", "APPROVED"] },
        },
      },
      include: {
        clinicalSymptom: { select: { englishName: true } },
        source: { select: { id: true, name: true, edition: true } },
      },
    });

    for (const ev of directEvidence) {
      evidenceRecords.push({
        remedyName: ev.remedyName,
        potency: ev.potency,
        sourceId: ev.sourceId,
        sourceName: ev.source.name,
        edition: ev.edition || ev.source.edition,
        pageNumber: ev.pageNumber,
        originalExcerpt: ev.originalExcerpt,
        symptomMatched: ev.clinicalSymptom.englishName,
        evidenceStrength: ev.evidenceStrength as RawEvidenceRecord["evidenceStrength"],
      });
    }
  }

  // 2. Published KnowledgeEntry records across approved books (Materia Medica, Clinical Books, etc.)
  const publishedEntries = await db.knowledgeEntry.findMany({
    where: {
      source: {
        status: { in: ["PUBLISHED", "APPROVED"] },
      },
      verificationStatus: { not: "REJECTED" },
    },
    include: {
      source: { select: { id: true, name: true, edition: true } },
      remedies: {
        include: {
          remedy: { select: { originalName: true, normalizedName: true } },
        },
      },
    },
    take: 500,
  });

  // 3. Quick Prescriber entries & remedies (canonicalized to quick-prescriber KnowledgeSource if present)
  const qpKnowledgeSource = await db.knowledgeSource.findFirst({
    where: { slug: "quick-prescriber" },
    select: { id: true, name: true },
  });
  const qpEntries = await db.quickPrescriberEntry.findMany({
    where: { active: true },
    include: { remedies: true },
  });

  // 4. Kent Repertory rubrics
  const repertoryRubrics = await db.repertoryRubric.findMany({
    where: { active: true },
    take: 400,
  });

  for (const sym of cleanSymptoms) {
    const symNorm = normalizeEnglishTerm(sym.englishName);
    const symTokens = symNorm.split(" ").filter((w) => w.length > 2);
    if (symTokens.length === 0) continue;

    // Match KnowledgeEntry rows
    for (const entry of publishedEntries) {
      const entryText = normalizeEnglishTerm(
        `${entry.symptom} ${entry.description || ""} ${entry.originalText}`
      );
      const isDirect = entryText.includes(symNorm);
      const tokenOverlap = symTokens.filter((t) => entryText.includes(t)).length;
      if (!isDirect && tokenOverlap < Math.min(2, symTokens.length)) continue;

      const hasModality =
        Boolean(sym.aggravatingFactors) &&
        entryText.includes(normalizeEnglishTerm(sym.aggravatingFactors));

      const strength: RawEvidenceRecord["evidenceStrength"] = isDirect
        ? hasModality
          ? "MODALITY_MATCH"
          : "DIRECT"
        : "BROAD_ASSOCIATION";

      for (const kr of entry.remedies) {
        const remName = kr.remedy?.originalName || kr.remedy?.normalizedName;
        if (!remName) continue;
        evidenceRecords.push({
          remedyName: remName,
          potency: kr.potency,
          sourceId: entry.sourceId,
          sourceName: entry.source.name,
          edition: entry.source.edition,
          pageNumber: entry.sourcePage,
          originalExcerpt: entry.originalText || entry.symptom,
          symptomMatched: sym.englishName,
          evidenceStrength: strength,
        });
      }
    }

    // Match Quick Prescriber rows
    for (const qp of qpEntries) {
      const qpText = normalizeEnglishTerm(
        `${qp.symptom} ${qp.symptomDescription || ""} ${qp.originalSourceText}`
      );
      const isDirect = qpText.includes(symNorm);
      const tokenOverlap = symTokens.filter((t) => qpText.includes(t)).length;
      if (!isDirect && tokenOverlap < Math.min(2, symTokens.length)) continue;

      for (const rem of qp.remedies) {
        evidenceRecords.push({
          remedyName: rem.remedyName,
          potency: rem.potency,
          sourceId: qpKnowledgeSource?.id || qp.sourceId,
          sourceName: qpKnowledgeSource?.name || qp.sourceName,
          edition: null,
          pageNumber: qp.sourcePage,
          originalExcerpt: qp.originalSourceText,
          symptomMatched: sym.englishName,
          evidenceStrength: isDirect ? "DIRECT" : "BROAD_ASSOCIATION",
        });
      }
    }

    // Match Kent Repertory rubrics
    for (const rub of repertoryRubrics) {
      const rubNorm = normalizeEnglishTerm(rub.rubric);
      const overlap = symTokens.filter((t) => rubNorm.includes(t)).length;
      if (overlap < Math.min(2, symTokens.length)) continue;

      const remedies = (rub.relatedMedicines || "")
        .split(/[,;]+/)
        .map((r) => r.trim())
        .filter(Boolean);
      for (const rName of remedies) {
        evidenceRecords.push({
          remedyName: rName,
          potency: null,
          sourceId: "kent-repertory",
          sourceName: "Kent Repertory",
          edition: "Standard",
          pageNumber: null,
          originalExcerpt: `${rub.section}: ${rub.rubric}`,
          symptomMatched: sym.englishName,
          evidenceStrength: rubNorm.includes(symNorm) ? "DIRECT" : "BROAD_ASSOCIATION",
        });
      }
    }
  }

  const analysis = rankComparativeRemedyEvidence(cleanSymptoms, evidenceRecords);

  const savedSession = await db.remedyComparisonSession.create({
    data: {
      tenantId: session.tenantId,
      doctorId: session.doctor.id,
      patientId: input.patientId || null,
      chiefComplaintsJson: JSON.stringify(input.chiefComplaints || []),
      selectedSymptomsJson: JSON.stringify(cleanSymptoms),
      algorithmVersion: analysis.algorithmVersion,
      sourcesCheckedJson: JSON.stringify(analysis.sourcesChecked),
      insufficientEvidence: analysis.insufficientEvidence,
      results: {
        create: analysis.rankedRemedies.map((r) => ({
          rank: r.rank,
          remedyName: r.remedyName,
          correspondenceScore: r.correspondenceScore,
          matchedSymptomsJson: JSON.stringify(r.matchedSymptoms),
          unmatchedSymptomsJson: JSON.stringify(r.unmatchedSymptoms),
          contradictoryEvidenceJson:
            r.contradictoryEvidence.length > 0
              ? JSON.stringify(r.contradictoryEvidence)
              : null,
          supportingSourcesJson: JSON.stringify(r.supportingSources),
          potencySummary: r.potencySummary,
          selectedByDoctor: false,
        })),
      },
    },
  });

  await recordAuditLog({
    actorUid: session.actorUid,
    eventType: "RUN_COMPARATIVE_REMEDY_ANALYSIS",
    outcome: "SUCCESS",
    metadata: {
      sessionId: savedSession.id,
      tenantId: session.tenantId,
      symptomCount: cleanSymptoms.length,
      rankedCount: analysis.rankedRemedies.length,
    },
  });

  return {
    sessionId: savedSession.id,
    analysis,
  };
}

export async function confirmComparisonRemedySelectionAction(input: {
  sessionId: string;
  remedyName: string;
}) {
  const session = await requireApprovedDoctor();
  if (!input.sessionId) return { success: true };

  const comparison = await db.remedyComparisonSession.findFirst({
    where: {
      id: input.sessionId,
      tenantId: session.tenantId,
      doctorId: session.doctor.id,
    },
  });
  if (!comparison) {
    throw new Error("FORBIDDEN: Comparison session not found in current clinic scope.");
  }

  await db.remedyComparisonResult.updateMany({
    where: {
      sessionId: comparison.id,
      remedyName: input.remedyName,
    },
    data: { selectedByDoctor: true },
  });

  return { success: true };
}
