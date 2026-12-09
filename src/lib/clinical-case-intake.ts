import crypto from "node:crypto";

export type IntakeSourceType =
  | "VOICE"
  | "DOCTOR_NOTES"
  | "DOCUMENT"
  | "PATIENT_HISTORY"
  | "MANUAL";

export type IntakeConfidence = "HIGH" | "MEDIUM" | "LOW";

export type IntakeCategoryKey =
  | "chiefComplaints"
  | "clinicalSymptoms"
  | "aggravatingFactors"
  | "relievingFactors"
  | "concomitantSymptoms"
  | "mentalEmotionalSymptoms"
  | "generalSymptoms"
  | "medicalHistory";

export interface ExtractedClinicalItem {
  id: string;
  text: string;
  urduText?: string | null;
  matchedId?: string | null;
  matchedName?: string | null;
  isNewCandidate?: boolean;
  historicalTag?: string | null;
  sourceType: IntakeSourceType;
  sourceLabel: string;
  confidence: IntakeConfidence;
  approved: boolean;
  aiClassified: boolean;
}

export interface IntakeConflictNotice {
  id: string;
  description: string;
  sources: string[];
}

export interface ClinicalCaseSourceInput {
  voiceTranscript?: string;
  manualNotes?: string;
  documents?: Array<{
    fileName: string;
    extractedText: string;
    ocrRequired?: boolean;
  }>;
  patientContext?: {
    patientId: string;
    name?: string;
    age?: number | null;
    gender?: string | null;
    allergies?: string | null;
    medicalHistory?: string | null;
  } | null;
}

export interface ClinicalLibrarySnapshot {
  chiefComplaints: Array<{
    id: string;
    name: string;
    urduName?: string | null;
    synonyms?: string | null;
    urduAliases?: string | null;
    transliteration?: string | null;
    normalizedSearchTerms?: string | null;
  }>;
  clinicalSymptoms: Array<{
    id: string;
    englishName: string;
    urduName?: string | null;
    category?: string | null;
    englishAliases?: string | null;
    urduAliases?: string | null;
    transliteration?: string | null;
    normalizedSearchTerms?: string | null;
  }>;
  aggravatingFactors: Array<{
    id: string;
    name: string;
    urduName?: string | null;
  }>;
  relievingFactors: Array<{
    id: string;
    name: string;
    urduName?: string | null;
  }>;
}

export interface StructuredCaseExtraction {
  engine: "HOMEORX_BILINGUAL_NLP" | "AI_ENHANCED";
  consolidatedSummary: string;
  categories: Record<IntakeCategoryKey, ExtractedClinicalItem[]>;
  conflicts: IntakeConflictNotice[];
  missingOrUnclear: string[];
}

function makeItemId(category: string, text: string, sourceLabel: string): string {
  return (
    "ext_" +
    crypto
      .createHash("sha1")
      .update(`${category}|${text.toLowerCase().trim()}|${sourceLabel}`)
      .digest("hex")
      .slice(0, 14)
  );
}

function splitClauses(raw: string): string[] {
  return raw
    .replace(/\r\n/g, "\n")
    .split(/(?:\n+|(?<=[.!?۔])\s+|;\s*|\s+(?=(?:worse|better|aggravated|relieved|accompanied|associated|history of|allerg|taking|diagnosed|ke\s+sa?ath)\b))/i)
    .map((s) => s.replace(/^[-•*\d.)\s]+/, "").trim())
    .filter((s) => s.length >= 3);
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(s: string): string[] {
  return norm(s)
    .split(" ")
    .filter((w) => w.length >= 3);
}

function matchBestChiefComplaint(
  clause: string,
  library: ClinicalLibrarySnapshot["chiefComplaints"]
): { item: ClinicalLibrarySnapshot["chiefComplaints"][number]; confidence: IntakeConfidence } | null {
  const cNorm = norm(clause);
  if (!cNorm) return null;

  let best: ClinicalLibrarySnapshot["chiefComplaints"][number] | null = null;
  let bestScore = 0;

  for (const cc of library) {
    const candidates = [
      cc.name,
      cc.urduName || "",
      cc.transliteration || "",
      ...(cc.synonyms ? cc.synonyms.split(/[,;|]/) : []),
      ...(cc.urduAliases ? cc.urduAliases.split(/[,;|]/) : []),
      ...(cc.normalizedSearchTerms ? cc.normalizedSearchTerms.split(/[,;|]/) : []),
    ]
      .map((x) => norm(x))
      .filter((x) => x.length >= 3);

    for (const term of candidates) {
      if (cNorm === term) {
        return { item: cc, confidence: "HIGH" };
      }
      if (cNorm.includes(term) || term.includes(cNorm)) {
        const score = term.length >= 5 ? 2 : 1;
        if (score > bestScore) {
          bestScore = score;
          best = cc;
        }
      }
    }
  }

  if (!best) return null;
  return { item: best, confidence: bestScore >= 2 ? "HIGH" : "MEDIUM" };
}

function matchBestClinicalSymptom(
  clause: string,
  library: ClinicalLibrarySnapshot["clinicalSymptoms"]
): { item: ClinicalLibrarySnapshot["clinicalSymptoms"][number]; confidence: IntakeConfidence } | null {
  const cNorm = norm(clause);
  const cTokens = new Set(tokenize(clause));
  if (cTokens.size === 0) return null;

  let best: ClinicalLibrarySnapshot["clinicalSymptoms"][number] | null = null;
  let bestOverlap = 0;

  for (const sym of library) {
    const sNorm = norm(sym.englishName);
    if (cNorm === sNorm || (sNorm.length >= 5 && cNorm.includes(sNorm))) {
      return { item: sym, confidence: "HIGH" };
    }
    if (sym.urduName && clause.includes(sym.urduName.trim()) && sym.urduName.trim().length >= 3) {
      return { item: sym, confidence: "HIGH" };
    }

    const sTokens = tokenize(
      `${sym.englishName} ${sym.englishAliases || ""} ${sym.transliteration || ""} ${sym.normalizedSearchTerms || ""}`
    );
    if (sTokens.length === 0) continue;
    let hits = 0;
    for (const t of sTokens) {
      if (cTokens.has(t)) hits++;
    }
    const ratio = hits / Math.max(sTokens.length, 1);
    if (hits >= 2 && ratio >= 0.5 && ratio > bestOverlap) {
      bestOverlap = ratio;
      best = sym;
    }
  }

  if (!best) return null;
  return { item: best, confidence: bestOverlap >= 0.75 ? "HIGH" : "MEDIUM" };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchModalityFactor(
  clause: string,
  factors: Array<{ id: string; name: string; urduName?: string | null }>
): { id: string; name: string; urduName?: string | null } | null {
  const cNorm = norm(clause);
  for (const f of factors) {
    const fNorm = norm(f.name);
    if (fNorm.length >= 3) {
      const re = new RegExp(`(?:^|\\s)${escapeRegExp(fNorm)}(?:$|\\s)`);
      if (re.test(cNorm)) {
        return f;
      }
    }
    if (f.urduName && clause.includes(f.urduName.trim()) && f.urduName.trim().length >= 3) {
      return f;
    }
  }
  return null;
}

const AGGRAVATION_REGEX =
  /\b(worse\s+(?:from|in|at|by|after|with|during|on)|aggravat(?:ed|es|ion)\s+(?:by|from|in|at)|worsens?\s+(?:with|in|at|from)|(?:se\s+barh\s+(?:jata|jati|te|ti)|barh\s+(?:jata|jati)|se\s+zyada\s+(?:hota|hoti)|takleef\s+barh))\b|بڑھ\s*(?:جاتی|جاتا|تی)|زیادہ\s*ہوتا|تکلیف\s*بڑھ/i;

const RELIEVING_REGEX =
  /\b(better\s+(?:from|in|at|by|after|with|during|on)|reliev(?:ed|es)\s+(?:by|from|with|after|in)|ameliorat(?:ed|ion)|improves?\s+(?:with|after|in)|(?:aaram\s+(?:aata|ata|milta|milti)|behtar\s+(?:hota|hoti)|kam\s+(?:hota|hoti)\s+hai|se\s+aaram))\b|آرام\s*(?:آتا|ملتا)|بہتر\s*(?:ہوتا|ہوتی)|کم\s*ہوتا/i;

const CONCOMITANT_REGEX =
  /\b(accompanied\s+by|associated\s+with|along\s+with|concomitant|ke\s+sa?ath)\b|کے\s*ساتھ/i;

const MENTAL_EMOTIONAL_REGEX =
  /\b(anxiet(?:y|ies)|anxious|irritab(?:le|ility)|angry|anger|fear(?:ful)?|fright|sad(?:ness)?|depress(?:ed|ion)|weep(?:ing|s)|cry(?:ing)?|restless(?:ness)?|emotional|sensitive|grief|mood\s*swings|worry|ghabrahat|be\s*chaini|bechaini|chirchirapan|chidchidapan|khauf|uda?asi|gh?ussa|pareshani|tension)\b|گھبراہٹ|چڑچڑاپن|خوف|اداسی|بے\s*چینی|رونا|غصہ/i;

const GENERAL_SYMPTOM_REGEX =
  /\b(thirst(?:y|less)?|appetite|craving|desire\s+for|aversion\s+to|sleep|insomnia|sleepless|perspir(?:ation|ing)|sweat(?:ing|s)?|thermal|chilly|cold\s+sensitive|heat\s+sensitive|fatigue|weakness|exhaustion|energy\s+level|pyas|piyas|bhook|bhuk|neend|nind|thakan|thakawat|kamzori|paseena|pasina|(?:sardi|garmi)\s+lag(?:ti|ta))\b|پیاس|بھوک|نیند|پسینہ|سردی|گرمی|کمزوری|تھکاوٹ/i;

const HISTORY_CONTEXT_REGEX =
  /\b(history\s+of|past\s+history|previous(?:ly)?|diagnosed\s+with|known\s+case|k\/c\/o|taking\s+|current\s+medicin|allergic\s+to|allerg(?:y|ies)|lab|hba1c|cbc|tsh|ultrasound|x-ray|mri|ct\s+scan|biopsy|report|bp\s*[:=]?\s*\d|blood\s+pressure|diabetes|hypertension|thyroid|surgery|operated|purani\s+bimari|pehle\s+se|sugar\s+(?:hai|ki|ka|marz|patient)|dawai\s+(?:le|kha))\b|پرانی\s*بیماری|پہلے\s*سے|شوگر|بلڈ\s*پریشر|دوائی|الرجی|ٹیسٹ|رپورٹ/i;

const COMPLAINT_HINT_REGEX =
  /\b(headache|migraine|fever|cough|cold|flu|vomiting|nausea|diarrhea|constipation|acidity|gastritis|hair\s*fall|alopecia|pcos|joint\s*pain|arthritis|back\s*pain|sciatica|asthma|allergy|eczema|psoriasis|acne|insomnia|vertigo|dizziness|palpitation|pain|burning|itching|bleeding|discharge|swelling|throat|sore\s*throat|sa?r\s*dard|bukhar|khansi|zuka?am|ulti|qabz|kamar\s*dard|joron\s*ka\s*dard|chakkar|jalan|kharish|sujan|gala\s*kharab|baal\s*girna|p(?:ai|e)t\s*dard|dast)\b|سر\s*درد|بخار|کھانسی|الٹی|قے|قبض|بال\s*گرنا|جوڑوں\s*کا\s*درد|کمر\s*درد|چکر/i;

function detectConflicts(
  categories: Record<IntakeCategoryKey, ExtractedClinicalItem[]>
): IntakeConflictNotice[] {
  const conflicts: IntakeConflictNotice[] = [];
  const all = Object.values(categories).flat();
  const joined = (items: ExtractedClinicalItem[]) =>
    items.map((i) => ({ text: norm(i.text), src: i.sourceLabel }));

  const agg = joined(categories.aggravatingFactors);
  const rel = joined(categories.relievingFactors);

  const pairs: Array<[RegExp, RegExp, string]> = [
    [/\b(heat|warm|warmth|sunlight|hot)\b/, /\b(heat|warm|warmth|sunlight|hot)\b/, "Conflicting thermal modality: heat/warmth noted as both aggravating and relieving."],
    [/\b(cold|cool|chilly)\b/, /\b(cold|cool|chilly)\b/, "Conflicting thermal modality: cold noted as both aggravating and relieving."],
    [/\b(motion|movement|walking)\b/, /\b(motion|movement|walking)\b/, "Conflicting motion modality: motion noted as both aggravating and relieving."],
    [/\b(rest|lying)\b/, /\b(rest|lying)\b/, "Conflicting rest modality: rest noted as both aggravating and relieving."],
  ];

  for (const [rA, rB, desc] of pairs) {
    const hitA = agg.find((x) => rA.test(x.text));
    const hitB = rel.find((x) => rB.test(x.text));
    if (hitA && hitB) {
      conflicts.push({
        id: makeItemId("conflict", desc, `${hitA.src}+${hitB.src}`),
        description: desc,
        sources: Array.from(new Set([hitA.src, hitB.src])),
      });
    }
  }

  const allNorm = all.map((i) => ({ text: norm(i.text), src: i.sourceLabel }));
  const thirsty = allNorm.find((x) => /\b(thirsty|increased thirst|excessive thirst)\b/.test(x.text));
  const thirstless = allNorm.find((x) => /\b(thirstless|no thirst|absence of thirst)\b/.test(x.text));
  if (thirsty && thirstless) {
    conflicts.push({
      id: makeItemId("conflict", "thirst", `${thirsty.src}+${thirstless.src}`),
      description: "Conflicting thirst state: both increased thirst and thirstlessness appear in source notes.",
      sources: Array.from(new Set([thirsty.src, thirstless.src])),
    });
  }

  const left = allNorm.find((x) => /\bleft[- ]?sided?\b/.test(x.text));
  const right = allNorm.find((x) => /\bright[- ]?sided?\b/.test(x.text));
  if (left && right) {
    conflicts.push({
      id: makeItemId("conflict", "laterality", `${left.src}+${right.src}`),
      description: "Both left-sided and right-sided references detected across sources; confirm symptom laterality.",
      sources: Array.from(new Set([left.src, right.src])),
    });
  }

  return conflicts;
}

export function extractStructuredClinicalCase(
  input: ClinicalCaseSourceInput,
  library: ClinicalLibrarySnapshot
): StructuredCaseExtraction {
  const categories: Record<IntakeCategoryKey, ExtractedClinicalItem[]> = {
    chiefComplaints: [],
    clinicalSymptoms: [],
    aggravatingFactors: [],
    relievingFactors: [],
    concomitantSymptoms: [],
    mentalEmotionalSymptoms: [],
    generalSymptoms: [],
    medicalHistory: [],
  };

  const seenPerCategory: Record<IntakeCategoryKey, Set<string>> = {
    chiefComplaints: new Set(),
    clinicalSymptoms: new Set(),
    aggravatingFactors: new Set(),
    relievingFactors: new Set(),
    concomitantSymptoms: new Set(),
    mentalEmotionalSymptoms: new Set(),
    generalSymptoms: new Set(),
    medicalHistory: new Set(),
  };

  function pushItem(cat: IntakeCategoryKey, item: Omit<ExtractedClinicalItem, "id">) {
    const dedupeKey = norm(item.matchedName || item.text);
    if (!dedupeKey || seenPerCategory[cat].has(dedupeKey)) return;
    seenPerCategory[cat].add(dedupeKey);
    categories[cat].push({
      ...item,
      id: makeItemId(cat, item.text, item.sourceLabel),
    });
  }

  const sourceStreams: Array<{
    type: IntakeSourceType;
    label: string;
    text: string;
  }> = [];

  if (input.voiceTranscript?.trim()) {
    sourceStreams.push({
      type: "VOICE",
      label: "Voice Narration",
      text: input.voiceTranscript.trim(),
    });
  }
  if (input.manualNotes?.trim()) {
    sourceStreams.push({
      type: "DOCTOR_NOTES",
      label: "Doctor Notes",
      text: input.manualNotes.trim(),
    });
  }
  for (const doc of input.documents || []) {
    if (doc.extractedText?.trim()) {
      sourceStreams.push({
        type: "DOCUMENT",
        label: `Doc: ${doc.fileName}`,
        text: doc.extractedText.trim(),
      });
    }
  }
  if (input.patientContext) {
    const pParts: string[] = [];
    if (input.patientContext.allergies?.trim()) {
      pParts.push(`Documented Allergies: ${input.patientContext.allergies.trim()}`);
    }
    if (input.patientContext.medicalHistory?.trim()) {
      pParts.push(`Patient Medical History: ${input.patientContext.medicalHistory.trim()}`);
    }
    if (pParts.length > 0) {
      sourceStreams.push({
        type: "PATIENT_HISTORY",
        label: "Patient Record",
        text: pParts.join("\n"),
      });
    }
  }

  const missingOrUnclear: string[] = [];
  for (const doc of input.documents || []) {
    if (doc.ocrRequired && !doc.extractedText?.trim()) {
      missingOrUnclear.push(
        `Uploaded file "${doc.fileName}" requires OCR or manual review because no readable text was extracted.`
      );
    }
  }

  for (const stream of sourceStreams) {
    const clauses = splitClauses(stream.text);

    for (const clause of clauses) {
      // 1. Patient History / Documented Context (keep separate, never treat as current symptom)
      if (stream.type === "PATIENT_HISTORY" || HISTORY_CONTEXT_REGEX.test(clause)) {
        const isAllergy = /\ballerg/i.test(clause);
        const isMed = /\b(taking|medicin|tablet|capsule|rx|dawai)\b/i.test(clause);
        const isLab = /\b(lab|hba1c|cbc|tsh|ultrasound|x-ray|mri|ct\s+scan|report)\b/i.test(clause);
        pushItem("medicalHistory", {
          text: clause,
          historicalTag: isAllergy
            ? "Allergy"
            : isMed
              ? "Current/Past Medicine"
              : isLab
                ? "Investigation / Lab"
                : "Medical History",
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: stream.type === "PATIENT_HISTORY" ? "HIGH" : "MEDIUM",
          approved: true,
          aiClassified: true,
        });
        continue;
      }

      // 2. Aggravating Factors (Modalities)
      const aggMatch = matchModalityFactor(clause, library.aggravatingFactors);
      if (AGGRAVATION_REGEX.test(clause) || (aggMatch && !RELIEVING_REGEX.test(clause))) {
        pushItem("aggravatingFactors", {
          text: clause,
          matchedId: aggMatch?.id ?? null,
          matchedName: aggMatch?.name ?? null,
          urduText: aggMatch?.urduName ?? null,
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: aggMatch ? "HIGH" : "MEDIUM",
          approved: true,
          aiClassified: true,
        });
        continue;
      }

      // 3. Relieving Factors (Modalities)
      const relMatch = matchModalityFactor(clause, library.relievingFactors);
      if (RELIEVING_REGEX.test(clause) || relMatch) {
        pushItem("relievingFactors", {
          text: clause,
          matchedId: relMatch?.id ?? null,
          matchedName: relMatch?.name ?? null,
          urduText: relMatch?.urduName ?? null,
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: relMatch ? "HIGH" : "MEDIUM",
          approved: true,
          aiClassified: true,
        });
        continue;
      }

      // 4. Concomitant Symptoms
      if (CONCOMITANT_REGEX.test(clause)) {
        const cleaned = clause.replace(CONCOMITANT_REGEX, "").replace(/^[,:\s-]+/, "").trim() || clause;
        pushItem("concomitantSymptoms", {
          text: cleaned,
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: "MEDIUM",
          approved: true,
          aiClassified: true,
        });
        continue;
      }

      // 5. Mental & Emotional Symptoms (only if explicitly described)
      if (MENTAL_EMOTIONAL_REGEX.test(clause)) {
        pushItem("mentalEmotionalSymptoms", {
          text: clause,
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: "HIGH",
          approved: true,
          aiClassified: true,
        });
        continue;
      }

      // 6. General Symptoms (only if explicitly documented)
      if (GENERAL_SYMPTOM_REGEX.test(clause)) {
        pushItem("generalSymptoms", {
          text: clause,
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: "HIGH",
          approved: true,
          aiClassified: true,
        });
        continue;
      }

      // 7. Chief Complaints vs Clinical Symptoms matching
      const ccMatch = matchBestChiefComplaint(clause, library.chiefComplaints);
      const symMatch = matchBestClinicalSymptom(clause, library.clinicalSymptoms);

      if (ccMatch && clause.split(/\s+/).length <= 6) {
        pushItem("chiefComplaints", {
          text: ccMatch.item.name,
          urduText: ccMatch.item.urduName || null,
          matchedId: ccMatch.item.id,
          matchedName: ccMatch.item.name,
          isNewCandidate: false,
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: ccMatch.confidence,
          approved: true,
          aiClassified: true,
        });
        continue;
      }

      if (ccMatch) {
        pushItem("chiefComplaints", {
          text: ccMatch.item.name,
          urduText: ccMatch.item.urduName || null,
          matchedId: ccMatch.item.id,
          matchedName: ccMatch.item.name,
          isNewCandidate: false,
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: ccMatch.confidence,
          approved: true,
          aiClassified: true,
        });
      }

      if (symMatch) {
        pushItem("clinicalSymptoms", {
          text: clause,
          urduText: symMatch.item.urduName || null,
          matchedId: symMatch.item.id,
          matchedName: symMatch.item.englishName,
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: symMatch.confidence,
          approved: true,
          aiClassified: true,
        });
        continue;
      }

      if (COMPLAINT_HINT_REGEX.test(clause) && clause.split(/\s+/).length <= 4 && !ccMatch) {
        pushItem("chiefComplaints", {
          text: clause,
          matchedId: null,
          matchedName: null,
          isNewCandidate: true,
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: "LOW",
          approved: true,
          aiClassified: true,
        });
      } else {
        pushItem("clinicalSymptoms", {
          text: clause,
          matchedId: null,
          matchedName: null,
          sourceType: stream.type,
          sourceLabel: stream.label,
          confidence: stream.type === "DOCUMENT" ? "MEDIUM" : "HIGH",
          approved: true,
          aiClassified: true,
        });
      }
    }
  }

  if (
    categories.chiefComplaints.length === 0 &&
    categories.clinicalSymptoms.length === 0 &&
    categories.medicalHistory.length === 0
  ) {
    missingOrUnclear.push(
      "No clear primary complaints or clinical symptoms were detected. Review or add clinical details before remedy analysis."
    );
  }

  const conflicts = detectConflicts(categories);

  const summaryParts: string[] = [];
  for (const s of sourceStreams) {
    summaryParts.push(`[${s.label}]\n${s.text}`);
  }

  return {
    engine: "HOMEORX_BILINGUAL_NLP",
    consolidatedSummary: summaryParts.join("\n\n"),
    categories,
    conflicts,
    missingOrUnclear,
  };
}
