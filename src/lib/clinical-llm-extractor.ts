import { z } from "zod";
import type { ClinicalCaseSourceInput } from "./clinical-case-intake";

export const LlmPolaritySchema = z.enum([
  "PRESENT",
  "ABSENT",
  "DENIED",
  "UNCERTAIN",
  "HISTORICAL",
]);

export const LlmConfidenceSchema = z.enum(["HIGH", "MEDIUM", "LOW"]);

export const LlmExtractedItemSchema = z.object({
  text: z.string().min(1),
  urduText: z.string().nullable().optional(),
  sourceText: z.string().optional(),
  anatomicalLocation: z.string().nullable().optional(),
  sensation: z.string().nullable().optional(),
  modality: z.string().nullable().optional(),
  polarity: LlmPolaritySchema.default("PRESENT"),
  timeContext: z.string().nullable().optional(),
  confidence: LlmConfidenceSchema.default("HIGH"),
  sourceLabel: z.string().optional(),
});

export const LlmExtractionPayloadSchema = z.object({
  languageDetected: z.enum(["english", "urdu", "roman-urdu", "mixed"]),
  normalizedEnglish: z.string().min(1),
  chiefComplaints: z.array(LlmExtractedItemSchema).default([]),
  clinicalSymptoms: z.array(LlmExtractedItemSchema).default([]),
  aggravatingFactors: z.array(LlmExtractedItemSchema).default([]),
  relievingFactors: z.array(LlmExtractedItemSchema).default([]),
  concomitantSymptoms: z.array(LlmExtractedItemSchema).default([]),
  mentalEmotionalSymptoms: z.array(LlmExtractedItemSchema).default([]),
  generalSymptoms: z.array(LlmExtractedItemSchema).default([]),
  medicalHistory: z.array(LlmExtractedItemSchema).default([]),
  missingOrUnclear: z.array(z.string()).default([]),
});

export type LlmExtractedItem = z.infer<typeof LlmExtractedItemSchema>;
export type LlmExtractionPayload = z.infer<typeof LlmExtractionPayloadSchema>;

export interface LlmExtractionResult {
  provider: "GEMINI_LLM" | "OPENAI_LLM";
  payload: LlmExtractionPayload;
}

const SYSTEM_PROMPT = `You are a clinical NLP & homeopathic case-intake extractor for English, Urdu (Nastaliq script), and Roman Urdu (including mixed/code-switched narrations).

STRICT RULES:
1. ZERO FABRICATION: Extract ONLY findings explicitly stated in the input text. Never invent symptoms, modalities, mental states, or medical history.
2. ATOMIC DECOMPOSITION: Split compound narrations into separate atomic clinical items.
   - Example: "gala kharab hai aur gale mein dard hai" -> two separate items: "Sore throat" and "Throat pain".
   - Example: "nigalne se dard hota hai" -> "Pain on swallowing" in clinicalSymptoms AND "Worse from swallowing" in aggravatingFactors.
3. MEDICAL ENGLISH NORMALIZATION: Translate all Urdu and Roman Urdu phrases into concise, standard medical English in each item's "text" field, and provide a fluent clinical summary in "normalizedEnglish".
4. POLARITY & UNCERTAINTY:
   - Explicit negations/denials ("No fever", "Bukhar nahi hai", "Patient denies nausea") MUST have polarity "ABSENT" or "DENIED" and NEVER be marked "PRESENT".
   - Uncertain statements ("Maybe worse at night", "Shayad raat ko barhta hai") MUST have polarity "UNCERTAIN" and confidence "LOW".
   - Past history, allergies, medications, or labs MUST have polarity "HISTORICAL" and go in "medicalHistory".
5. Strip filler patient introductions (e.g. "Jay Ganesh patient hai jiska...").
6. Return ONLY valid JSON matching this schema:
{
  "languageDetected": "english" | "urdu" | "roman-urdu" | "mixed",
  "normalizedEnglish": "string",
  "chiefComplaints": [Item],
  "clinicalSymptoms": [Item],
  "aggravatingFactors": [Item],
  "relievingFactors": [Item],
  "concomitantSymptoms": [Item],
  "mentalEmotionalSymptoms": [Item],
  "generalSymptoms": [Item],
  "medicalHistory": [Item],
  "missingOrUnclear": ["string"]
}
Where Item is:
{
  "text": "concise medical English",
  "urduText": "optional Urdu script or null",
  "sourceText": "original clause snippet",
  "anatomicalLocation": "optional body part or null",
  "sensation": "optional sensation or null",
  "modality": "optional modality or null",
  "polarity": "PRESENT" | "ABSENT" | "DENIED" | "UNCERTAIN" | "HISTORICAL",
  "timeContext": "optional timing/duration or null",
  "confidence": "HIGH" | "MEDIUM" | "LOW",
  "sourceLabel": "Voice Narration" | "Doctor Notes" | "Document" | "Patient Record"
}`;

export function isLlmProviderConfigured(): boolean {
  return Boolean(
    process.env.GEMINI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim()
  );
}

function buildCombinedInputText(input: ClinicalCaseSourceInput): string {
  const parts: string[] = [];
  if (input.voiceTranscript?.trim()) {
    parts.push(`[Voice Narration]\n${input.voiceTranscript.trim()}`);
  }
  if (input.manualNotes?.trim()) {
    parts.push(`[Doctor Notes]\n${input.manualNotes.trim()}`);
  }
  for (const doc of input.documents || []) {
    if (doc.extractedText?.trim()) {
      parts.push(`[Doc: ${doc.fileName}]\n${doc.extractedText.trim()}`);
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
      parts.push(`[Patient Record]\n${pParts.join("\n")}`);
    }
  }
  return parts.join("\n\n");
}

function parseJsonPayload(rawText: string): LlmExtractionPayload | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const parsedJson = JSON.parse(cleaned);
  const validated = LlmExtractionPayloadSchema.safeParse(parsedJson);
  return validated.success ? validated.data : null;
}

async function callGeminiExtractor(
  apiKey: string,
  userPrompt: string
): Promise<LlmExtractionPayload | null> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) return null;
  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;
  return parseJsonPayload(text);
}

async function callOpenAiExtractor(
  apiKey: string,
  userPrompt: string
): Promise<LlmExtractionPayload | null> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(10000),
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!response.ok) return null;
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) return null;
  return parseJsonPayload(text);
}

export async function tryExtractWithConfiguredLlm(
  input: ClinicalCaseSourceInput
): Promise<LlmExtractionResult | null> {
  const combinedText = buildCombinedInputText(input);
  if (!combinedText) return null;

  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    try {
      const payload = await callGeminiExtractor(geminiKey, combinedText);
      if (payload) {
        return { provider: "GEMINI_LLM", payload };
      }
    } catch {
      // Fall through to OpenAI if configured, otherwise deterministic NLP fallback
    }
  }

  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  if (openAiKey) {
    try {
      const payload = await callOpenAiExtractor(openAiKey, combinedText);
      if (payload) {
        return { provider: "OPENAI_LLM", payload };
      }
    } catch {
      // Deterministic NLP fallback handled by caller
    }
  }

  return null;
}
