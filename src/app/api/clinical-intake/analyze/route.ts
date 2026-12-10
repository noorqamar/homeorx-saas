import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  assertSameOriginRequest,
  checkEndpointRateLimit,
  getClientIp,
  requireApprovedDoctor,
} from "@/lib/rbac";
import { recordAuditLog } from "@/lib/audit";
import { analyzeClinicalCaseWithOptionalLlm } from "@/lib/clinical-case-intake";

const analyzeCaseSchema = z.object({
  patientId: z.string().optional().nullable(),
  voiceTranscript: z.string().max(30000).optional(),
  manualNotes: z.string().max(30000).optional(),
  documents: z
    .array(
      z.object({
        fileName: z.string().min(1).max(260),
        extractedText: z.string().max(60000),
        ocrRequired: z.boolean().optional(),
      })
    )
    .max(10)
    .optional(),
});

export async function POST(request: NextRequest) {
  if (!assertSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Forbidden: Invalid request origin." },
      { status: 403 }
    );
  }

  let session;
  try {
    session = await requireApprovedDoctor();
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unauthorized" },
      { status: 401 }
    );
  }

  const ip = getClientIp(request);
  const rate = checkEndpointRateLimit(
    `clinical-intake-analyze:${session.doctor.id}:${ip}`,
    40,
    5 * 60 * 1000
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many analysis requests. Please wait briefly." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
    );
  }

  try {
    const rawBody = await request.json();
    const parsed = analyzeCaseSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid clinical intake payload." },
        { status: 400 }
      );
    }

    const { patientId, voiceTranscript, manualNotes, documents } = parsed.data;
    const hasAnyInput =
      Boolean(voiceTranscript?.trim()) ||
      Boolean(manualNotes?.trim()) ||
      Boolean(documents?.some((d) => d.extractedText.trim().length > 0));

    if (!hasAnyInput) {
      return NextResponse.json(
        { error: "Please provide voice narration, clinical notes, or an extracted document." },
        { status: 400 }
      );
    }

    // Tenant-scoped patient lookup (never cross-tenant)
    let patientContext: {
      patientId: string;
      name?: string;
      age?: number | null;
      gender?: string | null;
      allergies?: string | null;
      medicalHistory?: string | null;
    } | null = null;

    if (patientId) {
      const patient = await db.patient.findFirst({
        where: {
          id: patientId,
          tenantId: session.tenantId,
        },
        select: {
          id: true,
          name: true,
          age: true,
          gender: true,
          allergies: true,
          medicalHistory: true,
        },
      });
      if (patient) {
        patientContext = {
          patientId: patient.id,
          name: patient.name,
          age: patient.age,
          gender: patient.gender,
          allergies: patient.allergies,
          medicalHistory: patient.medicalHistory,
        };
      }
    }

    const [
      chiefComplaints,
      clinicalSymptoms,
      aggravatingFactors,
      relievingFactors,
      repertoryRubrics,
      rawKnowledgeEntries,
    ] = await Promise.all([
      db.chiefComplaint.findMany({
        where: { tenantId: null, isActive: true },
        select: {
          id: true,
          name: true,
          urduName: true,
          synonyms: true,
          urduAliases: true,
          transliteration: true,
          normalizedSearchTerms: true,
        },
      }),
      db.clinicalSymptom.findMany({
        where: { tenantId: null, isActive: true },
        select: {
          id: true,
          englishName: true,
          urduName: true,
          category: true,
          englishAliases: true,
          urduAliases: true,
          transliteration: true,
          normalizedSearchTerms: true,
        },
      }),
      db.aggravatingFactor.findMany({
        where: { active: true },
        select: { id: true, name: true, category: true },
      }),
      db.relievingFactor.findMany({
        where: { active: true },
        select: { id: true, name: true, category: true },
      }),
      db.repertoryRubric.findMany({
        where: { active: true },
        select: {
          id: true,
          section: true,
          rubric: true,
          source: true,
          relatedMedicines: true,
        },
        take: 2500,
      }),
      db.knowledgeEntry.findMany({
        where: { source: { status: "PUBLISHED" } },
        select: {
          id: true,
          categoryName: true,
          subcategory: true,
          title: true,
          symptom: true,
          originalText: true,
          sourcePage: true,
          source: { select: { title: true } },
          remedies: {
            select: { remedy: { select: { originalName: true } } },
          },
        },
        take: 1500,
      }),
    ]);

    const knowledgeEntries = rawKnowledgeEntries.map((e) => ({
      id: e.id,
      categoryName: e.categoryName,
      subcategory: e.subcategory,
      title: e.title,
      symptom: e.symptom,
      originalText: e.originalText,
      sourcePage: e.sourcePage,
      sourceTitle: e.source?.title || null,
      remedies: e.remedies.map((r) => r.remedy.originalName),
    }));

    const extraction = await analyzeClinicalCaseWithOptionalLlm(
      {
        voiceTranscript,
        manualNotes,
        documents,
        patientContext,
      },
      {
        chiefComplaints,
        clinicalSymptoms,
        aggravatingFactors,
        relievingFactors,
        repertoryRubrics,
        knowledgeEntries,
      }
    );

    // Audit action metadata only (never log transcripts, notes, or document text)
    await recordAuditLog({
      actorUid: session.actorUid,
      eventType: "CLINICAL_CASE_INTAKE_ANALYZED",
      outcome: "SUCCESS",
      metadata: {
        tenantId: session.tenantId,
        doctorId: session.doctor.id,
        hasVoice: Boolean(voiceTranscript?.trim()),
        hasNotes: Boolean(manualNotes?.trim()),
        documentCount: documents?.length || 0,
        extractedTotal: Object.values(extraction.categories).reduce(
          (acc, arr) => acc + arr.length,
          0
        ),
      },
      ipAddress: ip,
    });

    return NextResponse.json({ extraction }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Unable to process clinical intake right now. Please retry." },
      { status: 500 }
    );
  }
}
