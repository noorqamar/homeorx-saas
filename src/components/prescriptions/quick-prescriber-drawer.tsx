"use client";

import { useEffect, useState, useTransition } from "react";
import {
  BookOpen,
  Search,
  X,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  FileText,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  searchQuickPrescriber,
  getQuickPrescriberCategories,
} from "@/app/actions/quick-prescriber";
import {
  QUICK_PRESCRIBER_GENERAL_INSTRUCTIONS,
  QUICK_PRESCRIBER_NOTICE,
  QUICK_PRESCRIBER_SOURCE_NAME,
} from "@/lib/quick-prescriber-data";

export interface QuickPrescriberSelectionPayload {
  medicineName: string;
  potency: string;
  dose: string;
  frequency: string;
  duration: string;
  instructions: string;
}

interface RemedyRow {
  id: string;
  remedyName: string;
  potency: string | null;
  combinationGroup: number;
  relationshipType: string;
  sequence: number;
  administrationNotes: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
  needsManualReview: boolean;
  reviewNotes: string | null;
}

interface EntryRow {
  id: string;
  entryKey: string;
  sourceName: string;
  sourcePage: number;
  category: string;
  subcategory: string | null;
  symptom: string;
  symptomDescription: string | null;
  originalSourceText: string;
  generalNotes: string | null;
  remedies: RemedyRow[];
}

function normalizePotencyForComposer(rawPotency: string | null): string {
  if (!rawPotency) return "30C";
  const trimmed = rawPotency.trim();
  if (/^(6|30|200)$/.test(trimmed)) return `${trimmed}C`;
  if (/^1M$/i.test(trimmed)) return "1M";
  if (/^Q$/i.test(trimmed)) return "Q";
  return trimmed;
}

function formatRelationshipBadge(rel: string): string {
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

export function QuickPrescriberDrawer({
  isOpen,
  onClose,
  onConfirmAddRemedy,
  defaultDose = "4 pills",
  defaultFrequency = "Three times a day (TDS)",
  defaultDuration = "3 days",
  defaultInstruction = "Dissolve 4 pills on clean tongue; keep 2 hours gap when alternating.",
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirmAddRemedy: (payload: QuickPrescriberSelectionPayload) => void;
  defaultDose?: string;
  defaultFrequency?: string;
  defaultDuration?: string;
  defaultInstruction?: string;
}) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [categories, setCategories] = useState<string[]>([]);
  const [entries, setEntries] = useState<EntryRow[]>([]);
  const [isPending, startTransition] = useTransition();
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);

  // Explicit review-before-add state
  const [pendingSelection, setPendingSelection] = useState<{
    entry: EntryRow;
    remedy: RemedyRow;
    medicineName: string;
    potency: string;
    dose: string;
    frequency: string;
    duration: string;
    instructions: string;
  } | null>(null);

  const [recentlyAddedMsg, setRecentlyAddedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLoadError(null);
    startTransition(async () => {
      try {
        const [cats, initialEntries] = await Promise.all([
          categories.length > 0 ? Promise.resolve(categories) : getQuickPrescriberCategories(),
          searchQuickPrescriber({ query, category: selectedCategory, limit: 150 }),
        ]);
        if (categories.length === 0) setCategories(cats);
        setEntries(initialEntries as EntryRow[]);
      } catch (err: any) {
        setLoadError(err?.message || "Unable to load Quick Prescriber reference.");
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handle = setTimeout(() => {
      startTransition(async () => {
        try {
          setLoadError(null);
          const rows = await searchQuickPrescriber({
            query,
            category: selectedCategory,
            limit: 150,
          });
          setEntries(rows as EntryRow[]);
        } catch (err: any) {
          setLoadError(err?.message || "Failed to search Quick Prescriber.");
        }
      });
    }, 180);

    return () => clearTimeout(handle);
  }, [query, selectedCategory, isOpen]);

  if (!isOpen) return null;

  const handleSelectRemedy = (entry: EntryRow, remedy: RemedyRow) => {
    const isMotherTincture = (remedy.potency || "").trim().toUpperCase() === "Q";
    const resolvedDose = isMotherTincture ? "5 drops in ½ cup water" : defaultDose;
    const resolvedFreq = remedy.frequency || (remedy.relationshipType === "alternate" ? "Alternate (min. 2 hrs gap)" : defaultFrequency);
    const resolvedDur = remedy.duration || defaultDuration;
    const resolvedInstr =
      [remedy.administrationNotes, remedy.specialInstructions]
        .filter(Boolean)
        .join(" • ") || defaultInstruction;

    setPendingSelection({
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

    setRecentlyAddedMsg(`Added ${cleanName} (${pendingSelection.potency || "30C"}) to prescription.`);
    setPendingSelection(null);
    setTimeout(() => setRecentlyAddedMsg(null), 3500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Prescriber Reference"
    >
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 shrink-0 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-white truncate">
                  {QUICK_PRESCRIBER_SOURCE_NAME}
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Reference
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Search symptoms, conditions, potencies, and reference remedies
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Quick Prescriber"
            className="h-8 w-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Discreet Clinical Safety Notice */}
        <div className="bg-amber-50/90 border-b border-amber-200 px-4 py-2 text-[11px] text-amber-900 flex items-start justify-between gap-2 shrink-0">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-snug">{QUICK_PRESCRIBER_NOTICE}</p>
          </div>
          <button
            type="button"
            onClick={() => setShowRules((v) => !v)}
            className="text-[10px] font-bold text-amber-800 hover:underline shrink-0"
          >
            {showRules ? "Hide Notes" : "Dosage Notes"}
          </button>
        </div>

        {showRules && (
          <div className="bg-slate-50 border-b border-slate-200 px-4 py-2.5 text-[11px] text-slate-700 space-y-1 shrink-0">
            <p className="font-bold text-slate-900">Reference Administration Notes (Page 2):</p>
            <ul className="list-disc list-inside space-y-0.5">
              {QUICK_PRESCRIBER_GENERAL_INSTRUCTIONS.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Search & Category Filter */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 bg-white space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search symptoms, conditions or remedies..."
              autoFocus
              className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedCategory("ALL")}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === "ALL"
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === cat
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Review & Confirm Remedy Panel */}
        {pendingSelection && (
          <div className="bg-emerald-50/90 border-b-2 border-emerald-300 p-4 space-y-3 shrink-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Confirm Remedy Selection
                </p>
                <p className="text-xs text-slate-700 mt-0.5">
                  From <strong>{pendingSelection.entry.symptom}</strong> ({pendingSelection.entry.category} • Page {pendingSelection.entry.sourcePage})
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
              <span className="font-semibold text-slate-900">Original Reference Text: </span>
              <span>{pendingSelection.entry.originalSourceText}</span>
              {pendingSelection.remedy.needsManualReview && pendingSelection.remedy.reviewNotes && (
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

        {/* Search Results List */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3 bg-slate-50">
          {loadError ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {loadError}
            </div>
          ) : isPending && entries.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
              Searching Quick Prescriber...
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">
              No matching Quick Prescriber entries found. Try another symptom, condition, or remedy name.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 px-1">
                <span>
                  {entries.length} {entries.length === 1 ? "Entry" : "Entries"} Found
                </span>
                {isPending && (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Updating...
                  </span>
                )}
              </div>

              {entries.map((entry) => {
                const groups = Array.from(
                  new Set(entry.remedies.map((rem) => rem.combinationGroup))
                ).sort((a, b) => a - b);

                return (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="primary" className="text-[10px]">
                            {entry.category}
                          </Badge>
                          {entry.subcategory && (
                            <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                              {entry.subcategory}
                            </span>
                          )}
                          <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                            {QUICK_PRESCRIBER_SOURCE_NAME} • p.{entry.sourcePage}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{entry.symptom}</h3>
                        {entry.symptomDescription && (
                          <p className="text-[11px] text-slate-500">{entry.symptomDescription}</p>
                        )}
                      </div>
                    </div>

                    {/* Grouped Remedies (Preserving Alternatives & Sequential Order) */}
                    <div className="space-y-2">
                      {groups.map((groupNum, gIdx) => {
                        const groupRemedies = entry.remedies.filter(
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

                            <div className="flex flex-wrap gap-2">
                              {groupRemedies.map((rem) => (
                                <div
                                  key={rem.id}
                                  className="flex items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 px-2.5 py-1.5 text-xs flex-1 min-w-[210px]"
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
                                        • {formatRelationshipBadge(rem.relationshipType)}
                                      </span>
                                    </div>
                                    {(rem.administrationNotes || rem.frequency || rem.duration) && (
                                      <p className="text-[10px] text-slate-600 mt-0.5 truncate">
                                        {rem.administrationNotes ||
                                          [rem.frequency, rem.duration].filter(Boolean).join(" • ")}
                                      </p>
                                    )}
                                  </div>

                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleSelectRemedy(entry, rem)}
                                    className="h-7 px-2.5 text-[11px] font-bold border-emerald-300 text-emerald-700 hover:bg-emerald-50 shrink-0"
                                  >
                                    <Plus className="h-3 w-3 mr-1" />
                                    Select
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Original Source Text */}
                    <div className="pt-1.5 border-t border-slate-100 flex items-start gap-1.5 text-[11px] text-slate-500">
                      <FileText className="h-3.5 w-3.5 shrink-0 mt-0.5 text-slate-400" />
                      <span>{entry.originalSourceText}</span>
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
            Select any remedy individually to review and add it to your prescription.
          </span>
          <Button type="button" variant="outline" size="sm" onClick={onClose} className="text-xs">
            Done <ArrowRight className="h-3.5 w-3.5 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  );
}
