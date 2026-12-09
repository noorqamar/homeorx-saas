"use server";

import { db } from "@/lib/db";
import { requireApprovedDoctor } from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import { normalizeEnglishTerm } from "@/lib/complaint-discovery";
import {
  deduplicateModalityFactors,
  evaluateTextAgainstModalityFactor,
  rankComparativeRemedyEvidence,
  resolveCanonicalRemedyNames,
  type ComparativeAnalysisOutput,
  type RawEvidenceRecord,
  type SelectedModalityFactorInput,
  type SelectedSymptomInput,
} from "@/lib/comparative-remedy-analysis";

function collectModalityEvidenceFromText(params: {
  evidenceRecords: RawEvidenceRecord[];
  remedyName: string;
  potency?: string | null;
  sourceId: string;
  sourceName: string;
  edition?: string | null;
  pageNumber?: number | null;
  rawText: string;
  originalExcerpt: string;
  aggravatingFactors: readonly SelectedModalityFactorInput[];
  relievingFactors: readonly SelectedModalityFactorInput[];
}) {
  for (const agg of params.aggravatingFactors) {
    const res = evaluateTextAgainstModalityFactor(
      params.rawText,
      agg,
      "AGGRAVATION"
    );
    if (res === "MATCH") {
      params.evidenceRecords.push({
        remedyName: params.remedyName,
        potency: params.potency,
        sourceId: params.sourceId,
        sourceName: params.sourceName,
        edition: params.edition,
        pageNumber: params.pageNumber,
        originalExcerpt: params.originalExcerpt,
        symptomMatched: "",
        matchedFactor: agg.name,
        modalityDirection: "AGGRAVATION",
        evidenceStrength: "AGGRAVATION_MATCH",
      });
    } else if (res === "CONTRADICTION") {
      params.evidenceRecords.push({
        remedyName: params.remedyName,
        potency: params.potency,
        sourceId: params.sourceId,
        sourceName: params.sourceName,
        edition: params.edition,
        pageNumber: params.pageNumber,
        originalExcerpt: params.originalExcerpt,
        symptomMatched: "",
        matchedFactor: agg.name,
        modalityDirection: "CONTRADICTION",
        evidenceStrength: "MODALITY_CONTRADICTION",
      });
    }
  }

  for (const rel of params.relievingFactors) {
    const res = evaluateTextAgainstModalityFactor(
      params.rawText,
      rel,
      "AMELIORATION"
    );
    if (res === "MATCH") {
      params.evidenceRecords.push({
        remedyName: params.remedyName,
        potency: params.potency,
        sourceId: params.sourceId,
        sourceName: params.sourceName,
        edition: params.edition,
        pageNumber: params.pageNumber,
        originalExcerpt: params.originalExcerpt,
        symptomMatched: "",
        matchedFactor: rel.name,
        modalityDirection: "AMELIORATION",
        evidenceStrength: "AMELIORATION_MATCH",
      });
    } else if (res === "CONTRADICTION") {
      params.evidenceRecords.push({
        remedyName: params.remedyName,
        potency: params.potency,
        sourceId: params.sourceId,
        sourceName: params.sourceName,
        edition: params.edition,
        pageNumber: params.pageNumber,
        originalExcerpt: params.originalExcerpt,
        symptomMatched: "",
        matchedFactor: rel.name,
        modalityDirection: "CONTRADICTION",
        evidenceStrength: "MODALITY_CONTRADICTION",
      });
    }
  }
}

/**
 * Runs Multi-Book Comparative Remedy Analysis for a doctor's selected symptoms,
 * Aggravating Factors, and Relieving Factors.
 * - Searches ONLY published/approved Knowledge Library sources, Quick Prescriber,
 *   and active Kent Repertory rubrics.
 * - Scopes saved comparison session strictly to tenantId + doctorId.
 * - Never auto-prescribes or auto-selects potencies/dosages.
 */
export async function runComparativeRemedyAnalysisAction(input: {
  patientId?: string | null;
  chiefComplaints: string[];
  selectedSymptoms: SelectedSymptomInput[];
  aggravatingFactors?: SelectedModalityFactorInput[];
  relievingFactors?: SelectedModalityFactorInput[];
}): Promise<{
  sessionId: string;
  analysis: ComparativeAnalysisOutput;
}> {
  const session = await requireApprovedDoctor();

  const cleanSymptoms = (input.selectedSymptoms || []).filter(
    (s) => s.englishName && s.englishName.trim().length > 0
  );
  const uniqueAgg = deduplicateModalityFactors(input.aggravatingFactors);
  const uniqueRel = deduplicateModalityFactors(input.relievingFactors);

  if (
    cleanSymptoms.length === 0 &&
    uniqueAgg.length === 0 &&
    uniqueRel.length === 0
  ) {
    return {
      sessionId: "",
      analysis: {
        algorithmVersion: "v1.2",
        insufficientEvidence: true,
        insufficientReason: "Insufficient source evidence for a reliable ranking.",
        sourcesChecked: [],
        selectedAggravatingFactors: [],
        selectedRelievingFactors: [],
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
        clinicalSymptom: {
          select: {
            englishName: true,
            modalities: true,
            aggravatingFactors: true,
            amelioratingFactors: true,
          },
        },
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

      if (uniqueAgg.length > 0 || uniqueRel.length > 0) {
        const combinedText = [
          ev.originalExcerpt,
          ev.clinicalSymptom.modalities,
          ev.clinicalSymptom.aggravatingFactors
            ? `worse ${ev.clinicalSymptom.aggravatingFactors}`
            : "",
          ev.clinicalSymptom.amelioratingFactors
            ? `better ${ev.clinicalSymptom.amelioratingFactors}`
            : "",
        ]
          .filter(Boolean)
          .join(" ");
        collectModalityEvidenceFromText({
          evidenceRecords,
          remedyName: ev.remedyName,
          potency: ev.potency,
          sourceId: ev.sourceId,
          sourceName: ev.source.name,
          edition: ev.edition || ev.source.edition,
          pageNumber: ev.pageNumber,
          rawText: combinedText,
          originalExcerpt: ev.originalExcerpt,
          aggravatingFactors: uniqueAgg,
          relievingFactors: uniqueRel,
        });
      }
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

  // 3. Quick Prescriber entries & remedies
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

  // Match KnowledgeEntry rows against Symptoms + Aggravating/Relieving Factors
  for (const entry of publishedEntries) {
    const rawEntryText = `${entry.symptom} ${entry.description || ""} ${entry.originalText}`;
    const entryText = normalizeEnglishTerm(rawEntryText);
    const excerpt = entry.originalText || entry.symptom;

    for (const sym of cleanSymptoms) {
      const symNorm = normalizeEnglishTerm(sym.englishName);
      const symTokens = symNorm.split(" ").filter((w) => w.length > 2);
      if (symTokens.length === 0) continue;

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
          originalExcerpt: excerpt,
          symptomMatched: sym.englishName,
          evidenceStrength: strength,
        });
      }
    }

    if (uniqueAgg.length > 0 || uniqueRel.length > 0) {
      for (const kr of entry.remedies) {
        const remName = kr.remedy?.originalName || kr.remedy?.normalizedName;
        if (!remName) continue;
        collectModalityEvidenceFromText({
          evidenceRecords,
          remedyName: remName,
          potency: kr.potency,
          sourceId: entry.sourceId,
          sourceName: entry.source.name,
          edition: entry.source.edition,
          pageNumber: entry.sourcePage,
          rawText: rawEntryText,
          originalExcerpt: excerpt,
          aggravatingFactors: uniqueAgg,
          relievingFactors: uniqueRel,
        });
      }
    }
  }

  // Match Quick Prescriber rows against Symptoms + Aggravating/Relieving Factors
  for (const qp of qpEntries) {
    const rawQpText = `${qp.symptom} ${qp.symptomDescription || ""} ${qp.originalSourceText}`;
    const qpText = normalizeEnglishTerm(rawQpText);
    const srcId = qpKnowledgeSource?.id || qp.sourceId;
    const srcName = qpKnowledgeSource?.name || qp.sourceName;

    for (const sym of cleanSymptoms) {
      const symNorm = normalizeEnglishTerm(sym.englishName);
      const symTokens = symNorm.split(" ").filter((w) => w.length > 2);
      if (symTokens.length === 0) continue;

      const isDirect = qpText.includes(symNorm);
      const tokenOverlap = symTokens.filter((t) => qpText.includes(t)).length;
      if (!isDirect && tokenOverlap < Math.min(2, symTokens.length)) continue;

      for (const rem of qp.remedies) {
        evidenceRecords.push({
          remedyName: rem.remedyName,
          potency: rem.potency,
          sourceId: srcId,
          sourceName: srcName,
          edition: null,
          pageNumber: qp.sourcePage,
          originalExcerpt: qp.originalSourceText,
          symptomMatched: sym.englishName,
          evidenceStrength: isDirect ? "DIRECT" : "BROAD_ASSOCIATION",
        });
      }
    }

    if (uniqueAgg.length > 0 || uniqueRel.length > 0) {
      for (const rem of qp.remedies) {
        collectModalityEvidenceFromText({
          evidenceRecords,
          remedyName: rem.remedyName,
          potency: rem.potency,
          sourceId: srcId,
          sourceName: srcName,
          edition: null,
          pageNumber: qp.sourcePage,
          rawText: rawQpText,
          originalExcerpt: qp.originalSourceText,
          aggravatingFactors: uniqueAgg,
          relievingFactors: uniqueRel,
        });
      }
    }
  }

  // Match Kent Repertory rubrics against Symptoms + Aggravating/Relieving Factors
  for (const rub of repertoryRubrics) {
    const rubRaw = `${rub.section}: ${rub.rubric}`;
    const rubNorm = normalizeEnglishTerm(rub.rubric);
    const remedies = (rub.relatedMedicines || "")
      .split(/[,;]+/)
      .map((r) => r.trim())
      .filter(Boolean);
    if (remedies.length === 0) continue;

    for (const sym of cleanSymptoms) {
      const symNorm = normalizeEnglishTerm(sym.englishName);
      const symTokens = symNorm.split(" ").filter((w) => w.length > 2);
      if (symTokens.length === 0) continue;
      const overlap = symTokens.filter((t) => rubNorm.includes(t)).length;
      if (overlap < Math.min(2, symTokens.length)) continue;

      for (const rName of remedies) {
        evidenceRecords.push({
          remedyName: rName,
          potency: null,
          sourceId: "kent-repertory",
          sourceName: "Kent Repertory",
          edition: "Standard",
          pageNumber: null,
          originalExcerpt: rubRaw,
          symptomMatched: sym.englishName,
          evidenceStrength: rubNorm.includes(symNorm) ? "DIRECT" : "BROAD_ASSOCIATION",
        });
      }
    }

    if (uniqueAgg.length > 0 || uniqueRel.length > 0) {
      for (const rName of remedies) {
        collectModalityEvidenceFromText({
          evidenceRecords,
          remedyName: rName,
          potency: null,
          sourceId: "kent-repertory",
          sourceName: "Kent Repertory",
          edition: "Standard",
          pageNumber: null,
          rawText: rubRaw,
          originalExcerpt: rubRaw,
          aggravatingFactors: uniqueAgg,
          relievingFactors: uniqueRel,
        });
      }
    }
  }

  const rawAnalysis = rankComparativeRemedyEvidence(cleanSymptoms, evidenceRecords, {
    aggravatingFactors: uniqueAgg,
    relievingFactors: uniqueRel,
  });

  const activeMedicines = await db.medicine.findMany({
    where: { active: true },
    select: {
      id: true,
      name: true,
      latinName: true,
      synonyms: true,
      abbreviation: true,
    },
  });

  const analysis = resolveCanonicalRemedyNames(rawAnalysis, activeMedicines);

  const savedSession = await db.remedyComparisonSession.create({
    data: {
      tenantId: session.tenantId,
      doctorId: session.doctor.id,
      patientId: input.patientId || null,
      chiefComplaintsJson: JSON.stringify(input.chiefComplaints || []),
      selectedSymptomsJson: JSON.stringify({
        symptoms: cleanSymptoms,
        aggravatingFactors: uniqueAgg,
        relievingFactors: uniqueRel,
      }),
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
      aggravatingCount: uniqueAgg.length,
      relievingCount: uniqueRel.length,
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
