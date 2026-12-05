import Link from "next/link";
import { searchRepertoryRubrics } from "@/app/actions/medicines";
import {
  searchQuickPrescriber,
  getQuickPrescriberCategories,
} from "@/app/actions/quick-prescriber";
import {
  getPublishedKnowledgeSources,
  searchPublishedKnowledgeEntries,
} from "@/app/actions/knowledge-library";
import {
  QUICK_PRESCRIBER_NOTICE,
  QUICK_PRESCRIBER_SOURCE_NAME,
} from "@/lib/quick-prescriber-data";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Search, PlusCircle, AlertTriangle, FileText } from "lucide-react";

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

export default async function RepertoryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; section?: string; source?: string }>;
}) {
  const resolvedParams = await searchParams;
  const query = resolvedParams.q || "";
  const section = resolvedParams.section || "ALL";
  const source = resolvedParams.source || "ALL";

  const [rubrics, quickEntries, quickCategories, publishedSources] = await Promise.all([
    source === "ALL" || source === "KENT"
      ? searchRepertoryRubrics(query, section)
      : Promise.resolve([]),
    source === "ALL" || source === "QUICK_PRESCRIBER"
      ? searchQuickPrescriber({
          query,
          category: section === "ALL" ? "ALL" : section,
          limit: 150,
        })
      : Promise.resolve([]),
    getQuickPrescriberCategories(),
    getPublishedKnowledgeSources(),
  ]);

  const extraKnowledgeEntries =
    source !== "KENT" && source !== "QUICK_PRESCRIBER"
      ? await searchPublishedKnowledgeEntries({
          query,
          category: section === "ALL" ? "ALL" : section,
          sourceSlug: source === "ALL" ? undefined : source,
          excludeQuickPrescriber: source === "ALL",
          limit: 100,
        })
      : [];

  const activeSections =
    source === "QUICK_PRESCRIBER" ? ["ALL", ...quickCategories] : repertorySections;
  const totalCount = rubrics.length + quickEntries.length + extraKnowledgeEntries.length;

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

        <Link href="/prescriptions/new">
          <Button variant="primary" size="sm">
            <PlusCircle className="h-4 w-4 mr-1.5" />
            + New Prescription
          </Button>
        </Link>
      </div>

      {/* Search & Section Filter Bar */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <form method="GET" className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                name="q"
                defaultValue={query}
                placeholder="Search rubrics, symptoms, conditions or remedies..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <input type="hidden" name="section" value={section} />
            <input type="hidden" name="source" value={source} />

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button type="submit" variant="secondary" size="md" className="flex-1 sm:flex-initial">
                Search
              </Button>
              {(query || section !== "ALL" || source !== "ALL") && (
                <Link href="/repertory">
                  <Button variant="ghost" size="md">
                    Clear
                  </Button>
                </Link>
              )}
            </div>
          </form>

          {/* Source Filter Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
              Source:
            </span>
            {[
              { id: "ALL", label: "All Sources" },
              { id: "KENT", label: "Kent Repertory" },
              { id: "QUICK_PRESCRIBER", label: QUICK_PRESCRIBER_SOURCE_NAME },
              ...publishedSources
                .filter((s) => s.slug !== "quick-prescriber")
                .map((s) => ({ id: s.slug, label: s.name })),
            ].map((src) => {
              const isSelected = source === src.id;
              return (
                <Link
                  key={src.id}
                  href={`/repertory?source=${src.id}${
                    section !== "ALL" && src.id !== "QUICK_PRESCRIBER"
                      ? `&section=${encodeURIComponent(section)}`
                      : ""
                  }${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                  className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                    isSelected
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {src.label}
                </Link>
              );
            })}
          </div>

          {/* Section / Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-1">
            {activeSections.map((sec) => {
              const isSelected = section === sec;
              return (
                <Link
                  key={sec}
                  href={`/repertory?source=${source}&section=${encodeURIComponent(sec)}${
                    query ? `&q=${encodeURIComponent(query)}` : ""
                  }`}
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                    isSelected
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {sec}
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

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
                Source: {source === "QUICK_PRESCRIBER" ? QUICK_PRESCRIBER_SOURCE_NAME : "Kent Repertory"}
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
                        {entry.remedies.map((rem) => (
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
                    <Link href="/prescriptions/new">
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

                    <Link href="/prescriptions/new">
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

                      <h3 className="font-bold text-sm text-slate-900">
                        {r.rubric}
                      </h3>

                      {r.relatedMedicines && (
                        <div className="text-xs pt-1 flex flex-wrap items-center gap-1.5">
                          <span className="text-slate-500 font-semibold">
                            Remedies:
                          </span>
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

                    <Link href="/prescriptions/new">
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
  );
}
