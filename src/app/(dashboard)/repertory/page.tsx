import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireApprovedDoctor } from "@/lib/rbac";
import { ensureQuickPrescriberSeeded } from "@/lib/quick-prescriber-import";
import {
  QUICK_PRESCRIBER_NOTICE,
  QUICK_PRESCRIBER_SOURCE_NAME,
} from "@/lib/quick-prescriber-data";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, PlusCircle, AlertTriangle, FileText } from "lucide-react";
import { RepertoryControls } from "./repertory-controls";

export const dynamic = "force-dynamic";

const repertorySections = [
  "ALL",
  "Mind",
  "Head",
  "Vertigo",
  "Eyes",
  "Ears",
  "Nose",
  "Face",
  "Mouth",
  "Throat",
  "Stomach",
  "Abdomen",
  "Rectum",
  "Urinary",
  "Respiratory",
  "Cough",
  "Chest",
  "Back",
  "Extremities",
  "Sleep",
  "Fever",
  "Skin",
  "Generalities",
];

async function queryRepertoryRubrics(query: string, section: string) {
  const clean = query.trim();
  const where: any = { active: true };

  if (section && section !== "ALL") {
    where.section = section;
  }

  if (clean.length > 0) {
    where.OR = [
      { rubric: { contains: clean, mode: "insensitive" } },
      { section: { contains: clean, mode: "insensitive" } },
      { relatedMedicines: { contains: clean, mode: "insensitive" } },
    ];
  }

  return db.repertoryRubric.findMany({
    where,
    select: {
      id: true,
      section: true,
      source: true,
      rubric: true,
      relatedMedicines: true,
    },
    orderBy: [{ section: "asc" }, { rubric: "asc" }],
    take: 100,
  });
}

async function queryQuickPrescriber(query: string, category: string, limit: number) {
  await ensureQuickPrescriberSeeded();

  const clean = query.trim();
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
    select: {
      id: true,
      sourcePage: true,
      category: true,
      subcategory: true,
      symptom: true,
      originalSourceText: true,
      remedies: {
        select: {
          id: true,
          remedyName: true,
          potency: true,
          relationshipType: true,
        },
        orderBy: [{ combinationGroup: "asc" }, { sequence: "asc" }],
      },
    },
    orderBy: [{ sourcePage: "asc" }, { category: "asc" }, { symptom: "asc" }],
    take: limit,
  });
}

async function queryQuickPrescriberCategories(): Promise<string[]> {
  await ensureQuickPrescriberSeeded();
  const rows = await db.quickPrescriberEntry.findMany({
    where: { active: true },
    select: { category: true },
    distinct: ["category"],
    orderBy: { category: "asc" },
  });
  return rows.map((r) => r.category);
}

async function queryPublishedSourcesAndEntries(params: {
  query: string;
  section: string;
  source: string;
}) {
  const publishedSources = await db.knowledgeSource.findMany({
    where: { status: "PUBLISHED", activeVersionId: { not: null } },
    select: {
      id: true,
      slug: true,
      name: true,
      activeVersionId: true,
    },
    orderBy: { name: "asc" },
  });

  if (params.source === "KENT" || params.source === "QUICK_PRESCRIBER") {
    return { publishedSources, extraKnowledgeEntries: [] as any[] };
  }

  const versionIds = publishedSources
    .filter((s) =>
      params.source === "ALL"
        ? s.slug !== "quick-prescriber"
        : s.slug === params.source
    )
    .map((s) => s.activeVersionId)
    .filter((v): v is string => Boolean(v));

  if (versionIds.length === 0) {
    return { publishedSources, extraKnowledgeEntries: [] as any[] };
  }

  const clean = params.query.trim();
  const where: Prisma.KnowledgeEntryWhereInput = {
    versionId: { in: versionIds },
    verificationStatus: "APPROVED",
    source: { status: "PUBLISHED" },
  };

  if (params.section && params.section !== "ALL") {
    where.categoryName = params.section;
  }

  if (clean.length > 0) {
    where.OR = [
      { symptom: { contains: clean, mode: "insensitive" } },
      { categoryName: { contains: clean, mode: "insensitive" } },
      { originalText: { contains: clean, mode: "insensitive" } },
      {
        remedies: {
          some: {
            OR: [
              { remedy: { originalName: { contains: clean, mode: "insensitive" } } },
              { potency: { contains: clean, mode: "insensitive" } },
            ],
          },
        },
      },
    ];
  }

  const extraKnowledgeEntries = await db.knowledgeEntry.findMany({
    where,
    select: {
      id: true,
      categoryName: true,
      sourcePage: true,
      symptom: true,
      originalText: true,
      source: { select: { name: true } },
      version: { select: { versionNumber: true } },
      remedies: {
        select: {
          id: true,
          potency: true,
          remedy: { select: { originalName: true } },
        },
        orderBy: [{ combinationGroup: "asc" }, { sequence: "asc" }],
      },
    },
    orderBy: [{ sourcePage: "asc" }, { symptom: "asc" }],
    take: 100,
  });

  return { publishedSources, extraKnowledgeEntries };
}

export default async function RepertoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; section?: string; source?: string }>;
}) {
  await requireApprovedDoctor();

  const resolvedParams = await searchParams;
  const query = resolvedParams.q || "";
  const section = resolvedParams.section || "ALL";
  const source = resolvedParams.source || "ALL";

  const [rubrics, quickEntries, quickCategories, knowledgeData] = await Promise.all([
    source === "ALL" || source === "KENT"
      ? queryRepertoryRubrics(query, section)
      : Promise.resolve([]),
    source === "ALL" || source === "QUICK_PRESCRIBER"
      ? queryQuickPrescriber(query, section === "ALL" ? "ALL" : section, 150)
      : Promise.resolve([]),
    source === "QUICK_PRESCRIBER"
      ? queryQuickPrescriberCategories()
      : Promise.resolve([]),
    queryPublishedSourcesAndEntries({ query, section, source }),
  ]);

  const { publishedSources, extraKnowledgeEntries } = knowledgeData;
  const activeSections =
    source === "QUICK_PRESCRIBER" ? ["ALL", ...quickCategories] : repertorySections;
  const totalCount = rubrics.length + quickEntries.length + extraKnowledgeEntries.length;

  const sourceOptions = [
    { id: "ALL", label: "All Sources" },
    { id: "KENT", label: "Kent Repertory" },
    { id: "QUICK_PRESCRIBER", label: QUICK_PRESCRIBER_SOURCE_NAME },
    ...publishedSources
      .filter((s) => s.slug !== "quick-prescriber")
      .map((s) => ({ id: s.slug, label: s.name })),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-emerald-600" />
            Homeopathic Repertory Browser
          </h1>
          <p className="text-sm text-slate-500">
            Search repertory chapters, rubrics, sub-rubrics, and remedy gradings
          </p>
        </div>

        <Link href="/prescriptions/new" prefetch={false}>
          <Button variant="primary" size="sm">
            <PlusCircle className="h-4 w-4 mr-1.5" />
            + New Prescription
          </Button>
        </Link>
      </div>

      {/* Search, Source Tabs, Section Filters & Results */}
      <RepertoryControls
        query={query}
        section={section}
        source={source}
        sources={sourceOptions}
        sections={activeSections}
      >
        <div className="space-y-6 mt-6">
          {source !== "KENT" && (
            <div className="rounded-xl bg-amber-50/90 border border-amber-200 px-4 py-2.5 text-xs text-amber-900 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p>{QUICK_PRESCRIBER_NOTICE}</p>
            </div>
          )}

          {/* Results */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider px-1">
              <span>{totalCount} Entries Found</span>
              <div className="flex items-center gap-3">
                {source !== "ALL" && (
                  <span>
                    Source:{" "}
                    {source === "QUICK_PRESCRIBER"
                      ? QUICK_PRESCRIBER_SOURCE_NAME
                      : "Kent Repertory"}
                  </span>
                )}
                {section !== "ALL" && <span>Section: {section}</span>}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              {totalCount === 0 ? (
                <Card>
                  <CardContent className="py-12 text-center text-slate-400 text-sm">
                    No entries found for this search criteria.
                  </CardContent>
                </Card>
              ) : (
                <>
                  {extraKnowledgeEntries.map((entry) => (
                    <Card key={entry.id} className="hover:border-indigo-300 transition-all">
                      <CardContent className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="primary" className="text-[10px]">
                              {entry.categoryName}
                            </Badge>
                            <span className="text-[11px] font-bold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                              Source: {entry.source.name} (v{entry.version.versionNumber}) • Page {entry.sourcePage}
                            </span>
                          </div>
                          <h3 className="font-bold text-sm text-slate-900">{entry.symptom}</h3>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-xs text-slate-500 font-semibold">Remedies:</span>
                            {entry.remedies.map((rem: any) => (
                              <span
                                key={rem.id}
                                className="px-2 py-0.5 rounded text-[11px] font-mono bg-indigo-50 text-indigo-800 font-semibold border border-indigo-200"
                              >
                                {rem.remedy.originalName}
                                {rem.potency ? ` ${rem.potency}` : ""}
                              </span>
                            ))}
                          </div>
                          <div className="flex items-start gap-1.5 text-xs text-slate-500">
                            <FileText className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                            <span>{entry.originalText}</span>
                          </div>
                        </div>
                        <Link href="/prescriptions/new" prefetch={false}>
                          <Button size="sm" variant="outline" className="text-xs shrink-0">
                            Prescribe
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>
                  ))}

                  {quickEntries.map((entry) => (
                    <Card key={entry.id} className="hover:border-emerald-300 transition-all">
                      <CardContent className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-2 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="primary" className="text-[10px]">
                              {entry.category}
                            </Badge>
                            {entry.subcategory && (
                              <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                                {entry.subcategory}
                              </span>
                            )}
                            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              Source: {QUICK_PRESCRIBER_SOURCE_NAME} • Page {entry.sourcePage}
                            </span>
                          </div>

                          <h3 className="font-bold text-sm text-slate-900">{entry.symptom}</h3>

                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-xs text-slate-500 font-semibold">Remedies:</span>
                            {entry.remedies.map((rem) => (
                              <span
                                key={rem.id}
                                className="px-2 py-0.5 rounded text-[11px] font-mono bg-indigo-50 text-indigo-800 font-semibold border border-indigo-200"
                              >
                                {rem.remedyName}
                                {rem.potency ? ` ${rem.potency}` : ""}
                                {rem.relationshipType === "alternate" ? " (alternate)" : ""}
                              </span>
                            ))}
                          </div>

                          <div className="flex items-start gap-1.5 text-xs text-slate-500">
                            <FileText className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                            <span>{entry.originalSourceText}</span>
                          </div>
                        </div>

                        <Link href="/prescriptions/new" prefetch={false}>
                          <Button size="sm" variant="outline" className="text-xs shrink-0">
                            Prescribe
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>
                  ))}

                  {rubrics.map((r) => (
                    <Card key={r.id} className="hover:border-slate-300 transition-all">
                      <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <Badge variant="primary" className="text-[10px]">
                              {r.section}
                            </Badge>
                            <span className="text-[11px] text-slate-500 font-mono">
                              Source: {r.source || "Kent Repertory"}
                            </span>
                          </div>

                          <h3 className="font-bold text-sm text-slate-900">{r.rubric}</h3>

                          {r.relatedMedicines && (
                            <div className="text-xs pt-1 flex flex-wrap items-center gap-1.5">
                              <span className="text-slate-500 font-semibold">Remedies:</span>
                              {r.relatedMedicines.split(",").map((med, idx) => {
                                const trimmed = med.trim();
                                const isHighGrade = trimmed.includes("(3)");
                                return (
                                  <span
                                    key={idx}
                                    className={`px-2 py-0.5 rounded text-[11px] font-mono ${
                                      isHighGrade
                                        ? "bg-rose-50 text-rose-800 font-bold border border-rose-200"
                                        : "bg-slate-100 text-slate-700 font-medium"
                                    }`}
                                  >
                                    {trimmed}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <Link href="/prescriptions/new" prefetch={false}>
                          <Button size="sm" variant="outline" className="text-xs shrink-0">
                            Prescribe
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>
                  ))}
                </>
              )}
            </div>
          </div>
        </div>
      </RepertoryControls>
    </div>
  );
}
