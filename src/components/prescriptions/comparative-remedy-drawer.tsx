"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  GitCompare,
  Loader2,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  confirmComparisonRemedySelectionAction,
  runComparativeRemedyAnalysisAction,
} from "@/app/actions/comparative-remedy-analysis";
import type {
  ComparativeAnalysisOutput,
  SelectedModalityFactorInput,
  SelectedSymptomInput,
} from "@/lib/comparative-remedy-analysis";

export function ComparativeRemedyDrawer({
  isOpen,
  onClose,
  patientId,
  chiefComplaints,
  selectedSymptoms,
  aggravatingFactors = [],
  relievingFactors = [],
  onConfirmAddRemedy,
}: {
  isOpen: boolean;
  onClose: () => void;
  patientId?: string | null;
  chiefComplaints: string[];
  selectedSymptoms: SelectedSymptomInput[];
  aggravatingFactors?: SelectedModalityFactorInput[];
  relievingFactors?: SelectedModalityFactorInput[];
  onConfirmAddRemedy: (payload: {
    medicineName: string;
    potency?: string;
    sourceNote?: string;
  }) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState("");
  const [analysis, setAnalysis] = useState<ComparativeAnalysisOutput | null>(null);
  const [analyzedInputKey, setAnalyzedInputKey] = useState<string | null>(null);
  const [expandedRemedy, setExpandedRemedy] = useState<string | null>(null);
  const [addedRemedies, setAddedRemedies] = useState<Record<string, boolean>>({});

  const currentInputKey = useMemo(
    () =>
      JSON.stringify({
        symptoms: selectedSymptoms.map((s) => s.englishName),
        agg: aggravatingFactors.map((f) => f.name),
        rel: relievingFactors.map((f) => f.name),
      }),
    [selectedSymptoms, aggravatingFactors, relievingFactors]
  );

  const executeAnalysis = useCallback(async () => {
    setLoading(true);
    setError(null);
    setAddedRemedies({});
    const snapshotKey = currentInputKey;
    try {
      const res = await runComparativeRemedyAnalysisAction({
        patientId,
        chiefComplaints,
        selectedSymptoms,
        aggravatingFactors,
        relievingFactors,
      });
      setSessionId(res.sessionId);
      setAnalysis(res.analysis);
      setAnalyzedInputKey(snapshotKey);
      if (res.analysis.rankedRemedies[0]) {
        setExpandedRemedy(res.analysis.rankedRemedies[0].remedyName);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to run comparative remedy analysis.");
    } finally {
      setLoading(false);
    }
  }, [
    currentInputKey,
    patientId,
    chiefComplaints,
    selectedSymptoms,
    aggravatingFactors,
    relievingFactors,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    if (!analyzedInputKey) {
      executeAnalysis();
    }
  }, [isOpen, analyzedInputKey, executeAnalysis]);

  if (!isOpen) return null;

  const isOutdated =
    Boolean(analyzedInputKey) && analyzedInputKey !== currentInputKey && !loading;
  const topThree = analysis?.rankedRemedies.slice(0, 3) || [];

  const handleDoctorSelectRemedy = async (
    remedyName: string,
    potencySummary: string | null
  ) => {
    const firstPotency = potencySummary?.split(",")[0]?.trim() || undefined;
    onConfirmAddRemedy({
      medicineName: remedyName,
      potency: firstPotency,
    });
    setAddedRemedies((p) => ({ ...p, [remedyName]: true }));
    if (sessionId) {
      confirmComparisonRemedySelectionAction({ sessionId, remedyName }).catch(
        () => null
      );
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <GitCompare className="h-5 w-5 text-indigo-300" />
            <div>
              <h2 className="text-sm font-bold">
                Multi-Book Comparative Remedy Analysis
              </h2>
              <p className="text-[11px] text-slate-300">
                Clinical decision-support across published Knowledge Library books •
                Doctor confirmation required before prescribing
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={loading}
              onClick={executeAnalysis}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1 ${loading ? "animate-spin" : ""}`} />
              Rerun
            </Button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10"
              aria-label="Close comparative analysis"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Clinical Picture Header: Symptoms + Aggravating + Relieving Factors */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="font-bold text-slate-600 uppercase tracking-wider">
            Analyzed Factors:
          </span>
          <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold">
            {selectedSymptoms.length} Symptom{selectedSymptoms.length === 1 ? "" : "s"}
          </span>
          {aggravatingFactors.map((f, i) => (
            <span
              key={`agg-${i}`}
              className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-semibold"
            >
              Agg: {f.name}
            </span>
          ))}
          {relievingFactors.map((f, i) => (
            <span
              key={`rel-${i}`}
              className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold"
            >
              Rel: {f.name}
            </span>
          ))}
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {isOutdated && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Selected clinical factors changed.</strong> This ranking may be
                  outdated.
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={executeAnalysis}
                className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0"
              >
                Rerun Analysis
              </Button>
            </div>
          )}

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
              Comparing symptoms, aggravating factors, and relieving factors across published books...
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          ) : !analysis || analysis.insufficientEvidence ? (
            <div className="py-12 text-center space-y-2">
              <AlertCircle className="h-8 w-8 text-amber-500 mx-auto" />
              <p className="text-sm font-bold text-slate-800">
                Insufficient source evidence for a reliable ranking.
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Select additional clinical symptoms or modalities, or publish more
                Knowledge Library reference books to compare documented remedy indications.
              </p>
            </div>
          ) : (
            <>
              {/* Side-by-Side Comparison Matrix for Top 3 Remedies */}
              {topThree.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Side-by-Side Comparison (Top {topThree.length})
                  </h3>
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="p-3 font-bold text-slate-700">Feature</th>
                          {topThree.map((r) => (
                            <th key={r.remedyName} className="p-3 font-bold text-indigo-900">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span>
                                  Rank {r.rank} — {r.remedyName}
                                </span>
                                {r.nameIncomplete && (
                                  <Badge
                                    variant="warning"
                                    className="text-[9px] px-1.5 py-0"
                                    title={r.nameReviewNote || "Verify full medicine name"}
                                  >
                                    Verify Name
                                  </Badge>
                                )}
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="p-3 font-semibold text-slate-600">
                            Direct symptom matches
                          </td>
                          {topThree.map((r) => (
                            <td key={r.remedyName} className="p-3 text-slate-800">
                              {r.matchedSymptoms.join(", ") || "—"}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold text-slate-600">
                            Aggravating factors matched
                          </td>
                          {topThree.map((r) => (
                            <td key={r.remedyName} className="p-3 text-rose-800 font-medium">
                              {r.matchedAggravatingFactors.join(", ") || "Neutral / Not mentioned"}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold text-slate-600">
                            Relieving factors matched
                          </td>
                          {topThree.map((r) => (
                            <td key={r.remedyName} className="p-3 text-emerald-800 font-medium">
                              {r.matchedRelievingFactors.join(", ") || "Neutral / Not mentioned"}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold text-slate-600">
                            Contradictory evidence
                          </td>
                          {topThree.map((r) => (
                            <td key={r.remedyName} className="p-3 text-slate-700">
                              {r.contradictoryEvidence.length > 0
                                ? r.contradictoryEvidence
                                    .map((c) => `${c.sourceName}: ${c.excerpt}`)
                                    .join("; ")
                                : "None documented"}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold text-slate-600">
                            Supporting books
                          </td>
                          {topThree.map((r) => (
                            <td key={r.remedyName} className="p-3 text-slate-700">
                              {Array.from(
                                new Set(r.supportingSources.map((s) => s.sourceName))
                              ).join(", ")}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold text-slate-600">Source pages</td>
                          {topThree.map((r) => (
                            <td key={r.remedyName} className="p-3 text-slate-700">
                              {r.supportingSources
                                .map((s) =>
                                  s.pageNumber
                                    ? `${s.sourceName} p.${s.pageNumber}`
                                    : s.sourceName
                                )
                                .slice(0, 4)
                                .join(" • ")}
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="p-3 font-semibold text-slate-600">
                            Overall correspondence
                          </td>
                          {topThree.map((r) => (
                            <td key={r.remedyName} className="p-3 font-extrabold text-emerald-700">
                              {r.correspondenceScore}%
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Ranked Candidate List with Evidence Breakdown & Source Excerpts */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Ranked Remedies ({analysis.rankedRemedies.length})
                </h3>
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                  {analysis.rankedRemedies.map((r) => {
                    const isExp = expandedRemedy === r.remedyName;
                    const isAdded = Boolean(addedRemedies[r.remedyName]);
                    return (
                      <div key={r.remedyName} className="bg-white">
                        <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedRemedy(isExp ? null : r.remedyName)
                            }
                            className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                          >
                            {isExp ? (
                              <ChevronDown className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
                            )}
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge className="bg-indigo-50 text-indigo-800 border-indigo-200 text-[10px]">
                                  Rank {r.rank}
                                </Badge>
                                <span className="text-sm font-bold text-slate-900">
                                  {r.remedyName}
                                </span>
                                {r.nameIncomplete && (
                                  <Badge
                                    variant="warning"
                                    className="text-[10px]"
                                    title={r.nameReviewNote || "Verify full medicine name"}
                                  >
                                    Verify Full Name
                                  </Badge>
                                )}
                                <span className="text-xs font-extrabold text-emerald-700">
                                  {r.correspondenceScore}% match
                                </span>
                                {r.potencySummary && (
                                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                                    Potency: {r.potencySummary}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-600">
                                Symptoms: {r.matchedSymptoms.join(", ") || "None"}
                                {r.matchedAggravatingFactors.length > 0
                                  ? ` • Agg: ${r.matchedAggravatingFactors.join(", ")}`
                                  : ""}
                                {r.matchedRelievingFactors.length > 0
                                  ? ` • Rel: ${r.matchedRelievingFactors.join(", ")}`
                                  : ""}
                              </p>
                            </div>
                          </button>

                          <Button
                            type="button"
                            size="sm"
                            variant={isAdded ? "outline" : "primary"}
                            disabled={isAdded}
                            onClick={() =>
                              handleDoctorSelectRemedy(r.remedyName, r.potencySummary)
                            }
                            className={
                              isAdded
                                ? "text-emerald-700 border-emerald-300 text-xs"
                                : "bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                            }
                          >
                            {isAdded ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                                Added to Rx
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5 mr-1" />
                                Select &amp; Add
                              </>
                            )}
                          </Button>
                        </div>

                        {isExp && (
                          <div className="bg-slate-50 border-t border-slate-100 px-4 py-3 space-y-3">
                            {r.nameIncomplete && r.nameReviewNote && (
                              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-center gap-2">
                                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                                <span>{r.nameReviewNote}</span>
                              </div>
                            )}
                            {/* Structured Evidence Breakdown Table */}
                            {r.evidenceBreakdown && r.evidenceBreakdown.length > 0 && (
                              <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
                                <table className="w-full text-[11px] text-left">
                                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                                    <tr>
                                      <th className="px-2.5 py-1.5 font-bold">Clinical Factor</th>
                                      <th className="px-2.5 py-1.5 font-bold">Selected Factor</th>
                                      <th className="px-2.5 py-1.5 font-bold">Remedy Evidence</th>
                                      <th className="px-2.5 py-1.5 font-bold">Match</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100">
                                    {r.evidenceBreakdown.map((row, bIdx) => (
                                      <tr key={bIdx}>
                                        <td className="px-2.5 py-1.5 font-semibold text-slate-700">
                                          {row.dimension}
                                        </td>
                                        <td className="px-2.5 py-1.5 text-slate-800">
                                          {row.factor}
                                        </td>
                                        <td className="px-2.5 py-1.5 text-slate-600">
                                          {row.evidenceNote}
                                        </td>
                                        <td className="px-2.5 py-1.5">
                                          <span
                                            className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                                              row.status === "Direct" || row.status === "Match"
                                                ? "bg-emerald-50 text-emerald-700"
                                                : row.status === "Contradiction"
                                                ? "bg-rose-50 text-rose-700"
                                                : "bg-slate-100 text-slate-600"
                                            }`}
                                          >
                                            {row.status}
                                          </span>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            )}

                            <p className="text-[10px] font-bold uppercase text-slate-500">
                              Original Source Excerpts &amp; References (
                              {r.supportingSources.length} unique page
                              {r.supportingSources.length === 1 ? "" : "s"})
                            </p>
                            {r.supportingSources.map((src, idx) => (
                              <div
                                key={`${src.sourceId}-${src.pageNumber ?? 0}-${idx}`}
                                className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs space-y-1.5"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
                                  <span className="font-bold text-slate-800">
                                    {src.sourceName}
                                    {src.edition ? ` (${src.edition})` : ""}
                                    {src.pageNumber ? ` • p.${src.pageNumber}` : ""}
                                  </span>
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                    {src.evidenceStrength}
                                  </span>
                                  {src.potency && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold">
                                      {src.potency}
                                    </span>
                                  )}
                                </div>
                                {src.matchedFactors && src.matchedFactors.length > 0 && (
                                  <p className="text-[10px] text-rose-700 font-medium">
                                    Matched modalities: {src.matchedFactors.join(", ")}
                                  </p>
                                )}
                                {src.matchedSymptoms && src.matchedSymptoms.length > 0 && (
                                  <p className="text-[10px] text-indigo-700 font-medium">
                                    Matched on this page: {src.matchedSymptoms.join(", ")}
                                  </p>
                                )}
                                <div className="space-y-1">
                                  {(src.excerpts && src.excerpts.length > 0
                                    ? src.excerpts
                                    : [src.originalExcerpt]
                                  ).map((excerpt, eIdx) => (
                                    <p
                                      key={eIdx}
                                      className="text-[11px] text-slate-600 font-mono"
                                    >
                                      {excerpt}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
