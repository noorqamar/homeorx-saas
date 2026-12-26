import { db } from "./db";
import { buildMasterScopeKey, normalizeEnglishTerm, mapSourceCategoryToMasterCategory } from "./complaint-discovery";
import { buildSymptomScopeKey } from "./clinical-symptom-discovery";
import { extractClinicalModalities } from "./knowledge-ingestion";
import { translateClinicalTermToUrdu, validateUrduTranslation } from "./urdu-medical-translator";

function aliases(value: string | null) {
  return (value || "").split(/[,;|]/).map(normalizeEnglishTerm);
}

function approvedUrdu(value: unknown, english: string) {
  if (typeof value === "string" && validateUrduTranslation(value, english).valid) return value.trim();
  const translation = translateClinicalTermToUrdu({ englishName: english });
  if (translation.needsUrduReview) throw new Error("Verify the Urdu translation for " + english);
  return translation.urduName;
}

async function transactApprovedBook(sourceId: string, versionId: string, actor?: string) {
  return db.$transaction(async tx => {
    const version = await tx.knowledgeSourceVersion.findFirstOrThrow({
      where: { id: versionId, sourceId }, include: { source: true },
    });
    const entries = await tx.knowledgeEntry.findMany({
      where: { sourceId, versionId, verificationStatus: "APPROVED" }, orderBy: { id: "asc" },
    });
    const complaints = await tx.chiefComplaint.findMany({ where: { tenantId: null } });
    const symptoms = await tx.clinicalSymptom.findMany({ where: { tenantId: null } });
    const origins = await tx.chiefComplaintOrigin.findMany({ where: { sourceId, sourceVersionId: versionId } });
    const references = await tx.symptomSourceReference.findMany({ where: { sourceId, sourceVersionId: versionId } });
    const newComplaints = new Map<string,string>();
    const newSymptoms = new Map<string,string>();
    const matched = new Set<string>();
    const summary = { complaints: 0, symptoms: 0, matched: 0, skipped: 0, references: 0 };
    for (const entry of entries) {
      let meta;
      try { meta = JSON.parse((entry.reviewNotes || "{}").replace(/^Potential duplicate of existing entry [^\n]*?\)\.\s*(?=\{)/, "")) || {}; } catch { meta = {}; }
      const name = entry.categoryName.trim();
      const englishName = entry.symptom.trim();
      const ccKey = buildMasterScopeKey(name);
      const symKey = buildSymptomScopeKey(englishName);
      const ccMatches = complaints.filter(c => c.scopeKey === ccKey || normalizeEnglishTerm(c.name) === normalizeEnglishTerm(name) || aliases(c.synonyms).includes(normalizeEnglishTerm(name)));
      const symMatches = symptoms.filter(s => s.scopeKey === symKey || normalizeEnglishTerm(s.englishName) === normalizeEnglishTerm(englishName) || aliases(s.englishAliases).includes(normalizeEnglishTerm(englishName)));
      const cc = ccMatches[0], sym = symMatches[0];
      if (!name || !englishName || ccMatches.length > 1 || symMatches.length > 1 || cc?.isActive === false || sym?.isActive === false) {
        summary.skipped++;
        continue;
      }
      const fallback = extractClinicalModalities(englishName);
      const field = (key: keyof typeof fallback) => {
        const values: unknown = meta[key] ?? fallback[key];
        if (!Array.isArray(values) || !values.every(v => typeof v === "string")) throw new Error("Invalid modalities on page " + entry.sourcePage);
        return [...new Set(values.map(v => v.trim()).filter(Boolean))].join("; ") || null;
      };
      const attrs = { aggravatingFactors: field("aggravatingFactors"), amelioratingFactors: field("relievingFactors"), timeConditions: field("timeModalities"), concomitantSymptoms: field("concomitants") };
      const signature = JSON.stringify(attrs);
      const previous = newSymptoms.get(symKey);
      if ((previous && previous !== signature) || (sym && Object.entries(attrs).some(([k,v]) => v && normalizeEnglishTerm(sym[k as keyof typeof attrs]) !== normalizeEnglishTerm(v)))) {
        summary.skipped++;
        continue;
      }
      const category = mapSourceCategoryToMasterCategory(name);
      let complaintId = cc?.id || newComplaints.get(ccKey);
      let symptomId = sym?.id;
      if (!complaintId) {
        const data = { name, category, scopeKey: ccKey, urduName: approvedUrdu(meta.urduCategory, name) };
        complaintId = actor ? (await tx.chiefComplaint.create({ data })).id : ccKey;
        newComplaints.set(ccKey, complaintId);
      }
      if (!symptomId && !previous) {
        const data = { englishName, category, scopeKey: symKey, urduName: approvedUrdu(meta.urduSymptom, englishName), ...attrs };
        if (actor) symptomId = (await tx.clinicalSymptom.create({ data })).id;
        newSymptoms.set(symKey, signature);
      } else if (!symptomId && actor) {
        symptomId = (await tx.clinicalSymptom.findUniqueOrThrow({ where: { scopeKey: symKey } })).id;
      }
      const originMissing = !origins.some(o => o.knowledgeEntryId === entry.id && o.chiefComplaintId === complaintId);
      const referenceMissing = !references.some(r => r.knowledgeEntryId === entry.id && r.clinicalSymptomId === symptomId);
      if (cc && originMissing) matched.add("cc:" + cc.id);
      if (sym && referenceMissing) matched.add("sym:" + sym.id);
      summary.references += Number(originMissing) + Number(referenceMissing);
      if (actor && symptomId) {
        const provenance = { sourceId, sourceVersionId: versionId, knowledgeEntryId: entry.id, originalText: entry.originalText, pageNumber: entry.sourcePage, approvedBy: actor, sourceName: version.source.name };
        if (originMissing) await tx.chiefComplaintOrigin.create({ data: { ...provenance, chiefComplaintId: complaintId, originKey: complaintId + ":" + entry.id } });
        if (referenceMissing) await tx.symptomSourceReference.create({ data: { ...provenance, clinicalSymptomId: symptomId, referenceKey: symptomId + ":" + entry.id } });
        if (!sym) await tx.chiefComplaintSymptom.createMany({ data: [{ chiefComplaintId: complaintId, clinicalSymptomId: symptomId }], skipDuplicates: true });
      }
    }
    summary.complaints = newComplaints.size;
    summary.symptoms = newSymptoms.size;
    summary.matched = matched.size;
    if (actor) await tx.knowledgeAuditLog.create({ data: { sourceId, userId: actor, action: "SYNC_APPROVED_CLINICAL", newValue: JSON.stringify({ versionId, ...summary }) } });
    return summary;
  }, { isolationLevel: "Serializable", timeout: 120000 });
}


export async function processApprovedBook(sourceId: string, versionId: string, actor?: string) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await transactApprovedBook(sourceId, versionId, actor);
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (attempt >= 3 || (code !== "P2034" && code !== "P2002")) throw error;
    }
  }
}
