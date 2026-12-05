"use client";

import { useState } from "react";
import {
  BookOpen,
  X,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Sparkles,
  Loader2,
  ArrowRight,
  GitMerge,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { QUICK_PRESCRIBER_SOURCE_NAME } from "@/lib/quick-prescriber-data";
import type {
  MatchableQuickPrescriberEntry,
  MatchableQuickPrescriberRemedy,
  QuickPrescriberMatchType,
  QuickPrescriberSuggestionsResult,
} from "@/lib/quick-prescriber-matching";
import type { QuickPrescriberSelectionPayload } from "./quick-prescriber-drawer";

function normalizePotencyForComposer(rawPotency: string | null): string {
  if (!rawPotency) return "30C";
  const trimmed = rawPotency.trim();
  if (/^(6|30|200)$/.test(trimmed)) return `${trimmed}C`;
  if (/^1M$/i.test(trimmed)) return "1M";
  if (/^Q$/i.test(trimmed)) return "Q";
  return trimmed;
}

function formatRelationshipLabel(rel: string): string {
  switch (rel) {
    case "alternate":
      return "Alternate";
    case "sequential":
      return "Sequential";
    case "alternative_choice":
      return "Alternative Option";
    case "external_internal":
      return "Internal / External";
    case "simultaneous":
      return "Simultaneous";
    default:
      return "Single Remedy";
  }
}

function MatchBadge({
  matchType,
  matchedAlias,
}: {
  matchType: QuickPrescriberMatchType;
  matchedAlias?: string;
}) {
  if (matchType === "EXACT") {
    return (
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
        Exact Match
      </span>
    );
  }
  if (matchType === "PARTIAL") {
    return (
      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-300">
        Partial Match
      </span>
    );
  }
  return (
    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-300">
      Verified Alias Match{matchedAlias ? ` (${matchedAlias})` : ""}
    </span>
  );
}

export function QuickPrescriberSuggestionsDrawer({
  isOpen,
  onClose,
  complaints,
  suggestions,
  isLoading,
  error,
  onConfirmAddRemedy,
  defaultDose = "4 pills",
  defaultFrequency = "Three times a day (TDS)",
  defaultDuration = "3 days",
  defaultInstruction = "Dissolve 4 pills on clean tongue; keep 2 hours gap when alternating.",
}: {
  isOpen: boolean;
  onClose: () => void;
  complaints: string[];
  suggestions: (QuickPrescriberSuggestionsResult & {
    availableSources?: Array<{ slug: string; name: string }>;
  }) | null;
  isLoading: boolean;
  error: string | null;
  onConfirmAddRemedy: (payload: QuickPrescriberSelectionPayload) => void;
  defaultDose?: string;
  defaultFrequency?: string;
  defaultDuration?: string;
  defaultInstruction?: string;
}) {
  const [pendingSelection, setPendingSelection] = useState<{
    complaint: string;
    entry: MatchableQuickPrescriberEntry;
    remedy: MatchableQuickPrescriberRemedy;
    medicineName: string;
    potency: string;
    dose: string;
    frequency: string;
    duration: string;
    instructions: string;
  } | null>(null);

  const [recentlyAddedMsg, setRecentlyAddedMsg] = useState<string | null>(null);
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");

  if (!isOpen) return null;

  const handleReviewRemedy = (
    complaint: string,
    entry: MatchableQuickPrescriberEntry,
    remedy: MatchableQuickPrescriberRemedy
  ) => {
    const isMotherTincture = (remedy.potency || "").trim().toUpperCase() === "Q";
    const resolvedDose = isMotherTincture ? "5 drops in ½ cup water" : defaultDose;
    const resolvedFreq =
      remedy.frequency ||
      (remedy.relationshipType === "alternate"
        ? "Alternate (min. 2 hrs gap)"
        : defaultFrequency);
    const resolvedDur = remedy.duration || defaultDuration;
    const resolvedInstr =
      [remedy.administrationNotes, remedy.specialInstructions]
        .filter(Boolean)
        .join(" • ") || defaultInstruction;

    setPendingSelection({
      complaint,
      entry,
      remedy,
      medicineName: remedy.remedyName,
      potency: normalizePotencyForComposer(remedy.potency),
      dose: resolvedDose,
      frequency: resolvedFreq,
      duration: resolvedDur,
      instructions: resolvedInstr,
    });
  };

  const handleConfirm = () => {
    if (!pendingSelection) return;
    const cleanName = pendingSelection.medicineName.trim();
    if (!cleanName) return;

    onConfirmAddRemedy({
      medicineName: cleanName,
      potency: pendingSelection.potency.trim() || "30C",
      dose: pendingSelection.dose.trim() || defaultDose,
      frequency: pendingSelection.frequency.trim() || defaultFrequency,
      duration: pendingSelection.duration.trim() || defaultDuration,
      instructions: pendingSelection.instructions.trim() || defaultInstruction,
    });

    setRecentlyAddedMsg(
      `Added ${cleanName} (${pendingSelection.potency || "30C"}) to prescription.`
    );
    setPendingSelection(null);
    setTimeout(() => setRecentlyAddedMsg(null), 3500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Prescriber Suggestions"
    >
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-bold text-white truncate">
                  Quick Prescriber Suggestions
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {complaints.length}{" "}
                  {complaints.length === 1 ? "Complaint" : "Complaints"}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Source-backed {QUICK_PRESCRIBER_SOURCE_NAME} matches for entered Chief Complaints
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Prescriber Suggestions"
            className="h-8 w-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clinical Safety Notice */}
        <div className="bg-amber-50/90 border-b border-amber-200 px-4 py-2 text-[11px] text-amber-900 flex items-start gap-2 shrink-0">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
          <p className="leading-snug">
            Reference match from Quick Prescriber — review clinically before prescribing.
            Clinical assessment and independent professional judgment are required. Emergency
            conditions require appropriate urgent medical evaluation.
          </p>
        </div>

        {/* Multi-Source Filter Bar */}
        <div className="bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
          <span className="text-[10px] font-bold uppercase text-slate-500 mr-1">Source:</span>
          {[
            { id: "ALL", label: "All Sources" },
            { id: "quick-prescriber", label: "Quick Prescriber" },
            { id: "KENT", label: "Kent Repertory" },
            ...(suggestions?.availableSources || [])
              .filter((s) => s.slug !== "quick-prescriber")
              .map((s) => ({ id: s.slug, label: s.name })),
          ].map((src) => (
            <button
              key={src.id}
              type="button"
              onClick={() => setSourceFilter(src.id)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors ${
                sourceFilter === src.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {src.label}
            </button>
          ))}
        </div>

        {/* Inline Review & Confirm Panel */}
        {pendingSelection && (
          <div className="bg-emerald-50/95 border-b-2 border-emerald-300 p-4 space-y-3 shrink-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Review &amp; Confirm Remedy Selection
                </p>
                <p className="text-xs text-slate-700 mt-0.5">
                  Chief Complaint: <strong>{pendingSelection.complaint}</strong> • Matched:{" "}
                  <strong>{pendingSelection.entry.symptom}</strong> (p.
                  {pendingSelection.entry.sourcePage})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingSelection(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel
              </button>
            </div>

            <div className="rounded-lg bg-white border border-emerald-200 px-3 py-2 text-[11px] text-slate-700 space-y-0.5">
              <span className="font-semibold text-slate-900">
                Original Reference Instructions:{" "}
              </span>
              <span>{pendingSelection.entry.originalSourceText}</span>
              {pendingSelection.remedy.needsManualReview &&
                pendingSelection.remedy.reviewNotes && (
                  <p className="text-amber-700 font-medium">
                    Note: {pendingSelection.remedy.reviewNotes}
                  </p>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-600 mb-0.5">
                  Remedy Name
                </label>
                <input
                  type="text"
                  value={pendingSelection.medicineName}
                  onChange={(e) =>
                    setPendingSelection((prev) =>
                      prev ? { ...prev, medicineName: e.target.value } : prev
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-600 mb-0.5">
                  Potency
                </label>
                <input
                  type="text"
                  value={pendingSelection.potency}
                  onChange={(e) =>
                    setPendingSelection((prev) =>
                      prev ? { ...prev, potency: e.target.value } : prev
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-600 mb-0.5">
                  Dose
                </label>
                <input
                  type="text"
                  value={pendingSelection.dose}
                  onChange={(e) =>
                    setPendingSelection((prev) =>
                      prev ? { ...prev, dose: e.target.value } : prev
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-600 mb-0.5">
                  Frequency
                </label>
                <input
                  type="text"
                  value={pendingSelection.frequency}
                  onChange={(e) =>
                    setPendingSelection((prev) =>
                      prev ? { ...prev, frequency: e.target.value } : prev
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-600 mb-0.5">
                  Duration
                </label>
                <input
                  type="text"
                  value={pendingSelection.duration}
                  onChange={(e) =>
                    setPendingSelection((prev) =>
                      prev ? { ...prev, duration: e.target.value } : prev
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase text-slate-600 mb-0.5">
                  Instructions
                </label>
                <input
                  type="text"
                  value={pendingSelection.instructions}
                  onChange={(e) =>
                    setPendingSelection((prev) =>
                      prev ? { ...prev, instructions: e.target.value } : prev
                    )
                  }
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setPendingSelection(null)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleConfirm}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
              >
                <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                Add to Prescription
              </Button>
            </div>
          </div>
        )}

        {recentlyAddedMsg && (
          <div className="bg-emerald-600 text-white px-4 py-2 text-xs font-semibold flex items-center justify-between shrink-0">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {recentlyAddedMsg}
            </span>
            <button type="button" onClick={onClose} className="underline text-[11px] font-bold">
              Return to Prescription
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-4 bg-slate-50">
          {error ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          ) : complaints.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs space-y-1.5">
              <p className="font-semibold text-slate-700">No Chief Complaints entered yet.</p>
              <p>
                Add one or more Chief Complaints on the New Prescription form to see matching{" "}
                {QUICK_PRESCRIBER_SOURCE_NAME} entries.
              </p>
            </div>
          ) : isLoading && !suggestions ? (
            <div className="py-12 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              Matching Chief Complaints against Quick Prescriber...
            </div>
          ) : (
            <>
              {/* Multiple Complaint Analysis */}
              {complaints.length >= 2 && suggestions && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                    <GitMerge className="h-4 w-4 text-indigo-600 shrink-0" />
                    <span>Multiple Complaint Cross-Reference</span>
                  </div>

                  {!suggestions.hasDirectCombinedEntry ? (
                    <p className="text-[11px] text-indigo-900">
                      No direct combined reference entry was found in Quick Prescriber for this
                      combination of complaints. Each complaint is matched independently below.
                    </p>
                  ) : (
                    <p className="text-[11px] text-indigo-900">
                      Combined source entry found in Quick Prescriber:{" "}
                      <strong>
                        {suggestions.combinedEntries.map((e) => e.symptom).join(", ")}
                      </strong>
                    </p>
                  )}

                  {suggestions.sharedRemedies.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-[11px] font-semibold text-indigo-950">
                        Remedies appearing in multiple matched entries (potencies and instructions
                        remain separate per source entry):
                      </p>
                      <div className="space-y-1.5">
                        {suggestions.sharedRemedies.map((sr) => (
                          <div
                            key={sr.remedyName}
                            className="rounded-lg bg-white border border-indigo-200 px-2.5 py-1.5 text-[11px]"
                          >
                            <span className="font-bold text-slate-900">{sr.remedyName}</span>
                            <ul className="mt-0.5 space-y-0.5 text-slate-600">
                              {sr.occurrences.map((occ, idx) => (
                                <li key={idx}>
                                  • <strong>{occ.complaint}</strong> → {occ.symptom} (
                                  <span className="font-mono">{occ.potency || "unspecified"}</span>,{" "}
                                  {formatRelationshipLabel(occ.relationshipType)}, p.{occ.sourcePage})
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Independent Per-Complaint Groups */}
              {(suggestions?.perComplaint || []).map((group) => {
                const filteredMatches =
                  sourceFilter === "ALL"
                    ? group.matches
                    : group.matches.filter((m) => m.entry.sourceId === sourceFilter);
                return (
                <div
                  key={group.complaint}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs"
                >
                  <div className="bg-slate-100/90 border-b border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                      Chief Complaint: {group.complaint}
                    </h3>
                    <span className="text-[11px] font-bold text-slate-600">
                      {filteredMatches.length}{" "}
                      {filteredMatches.length === 1 ? "Match" : "Matches"}
                    </span>
                  </div>

                  <div className="p-3.5 space-y-3">
                    {filteredMatches.length === 0 ? (
                      <p className="text-xs text-slate-500 italic py-2">
                        No matching entry found in Quick Prescriber.
                      </p>
                    ) : (
                      filteredMatches.map((match) => {
                        const groups = Array.from(
                          new Set(match.entry.remedies.map((rem) => rem.combinationGroup))
                        ).sort((a, b) => a - b);

                        return (
                          <div
                            key={match.entry.id}
                            className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <MatchBadge
                                matchType={match.matchType}
                                matchedAlias={match.matchedAlias}
                              />
                              <Badge variant="primary" className="text-[10px]">
                                {match.entry.category}
                              </Badge>
                              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                {match.entry.sourceName || QUICK_PRESCRIBER_SOURCE_NAME} • p.{match.entry.sourcePage}
                              </span>
                            </div>

                            <div>
                              <p className="text-xs font-bold text-slate-900">
                                Matched Symptom: {match.entry.symptom}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5 flex items-start gap-1">
                                <FileText className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                                <span>{match.entry.originalSourceText}</span>
                              </p>
                            </div>

                            <div className="space-y-2">
                              {groups.map((groupNum, gIdx) => {
                                const groupRemedies = match.entry.remedies.filter(
                                  (rem) => rem.combinationGroup === groupNum
                                );
                                return (
                                  <div key={groupNum} className="space-y-1.5">
                                    {groups.length > 1 && gIdx > 0 && (
                                      <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
                                        <div className="h-px bg-amber-200 flex-1" />
                                        <span>OR</span>
                                        <div className="h-px bg-amber-200 flex-1" />
                                      </div>
                                    )}

                                    <div className="space-y-1.5">
                                      {groupRemedies.map((rem) => (
                                        <div
                                          key={rem.id}
                                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
                                        >
                                          <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <span className="font-bold text-slate-900">
                                                {rem.remedyName}
                                              </span>
                                              {rem.potency && (
                                                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                                  {rem.potency}
                                                </span>
                                              )}
                                              <span className="text-[10px] font-medium text-slate-500">
                                                • {formatRelationshipLabel(rem.relationshipType)}
                                              </span>
                                            </div>
                                            {(rem.administrationNotes ||
                                              rem.frequency ||
                                              rem.duration) && (
                                              <p className="text-[10px] text-slate-600 mt-0.5">
                                                {rem.administrationNotes ||
                                                  [rem.frequency, rem.duration]
                                                    .filter(Boolean)
                                                    .join(" • ")}
                                              </p>
                                            )}
                                          </div>

                                          <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                              handleReviewRemedy(group.complaint, match.entry, rem)
                                            }
                                            className="h-7 px-2.5 text-[11px] font-bold border-emerald-300 text-emerald-700 hover:bg-emerald-50 shrink-0 self-start sm:self-center"
                                          >
                                            <Plus className="h-3 w-3 mr-1" />
                                            Review &amp; Add to Prescription
                                          </Button>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
                );
              })}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between text-xs shrink-0">
          <span className="text-slate-500 text-[11px]">
            Suggestions update automatically as Chief Complaints change.
          </span>
          <Button type="button" variant="outline" size="sm" onClick={onClose} className="text-xs">
            Done <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
