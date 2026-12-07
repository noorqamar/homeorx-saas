"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Activity, Check, GitCompare, Loader2, Search, X } from "lucide-react";
import { CHIEF_COMPLAINT_CATEGORIES } from "@/data/chief-complaints-library";
import {
  filterClinicalSymptoms,
  type ClinicalSymptomOption,
} from "@/lib/clinical-symptom-search";
import { searchClinicalSymptoms } from "@/app/actions/clinical-symptoms";
import { parseChiefComplaintLines } from "@/lib/complaint-search";
import { normalizeMedicalEnglish } from "@/lib/urdu-medical-translator";

function renderHighlightedText(
  text: string,
  query: string,
  isRowHighlighted: boolean
) {
  const cleanQuery = query.trim();
  if (!cleanQuery) return text;

  const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "ig");
  const parts = text.split(regex);

  return parts.map((part, idx) =>
    part.toLowerCase() === cleanQuery.toLowerCase() ? (
      <mark
        key={idx}
        className={
          isRowHighlighted
            ? "bg-white/25 text-white font-extrabold rounded px-0.5"
            : "bg-amber-200/80 text-slate-950 font-extrabold rounded px-0.5"
        }
      >
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

export function ClinicalSymptomSelector({
  library,
  chiefComplaintText,
  selectedSymptoms,
  aggravatingCount = 0,
  relievingCount = 0,
  hideCompareButton = false,
  onChangeSymptoms,
  onOpenCompareRemedies,
}: {
  library: ClinicalSymptomOption[];
  chiefComplaintText: string;
  selectedSymptoms: ClinicalSymptomOption[];
  aggravatingCount?: number;
  relievingCount?: number;
  hideCompareButton?: boolean;
  onChangeSymptoms: (next: ClinicalSymptomOption[]) => void;
  onOpenCompareRemedies: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputWrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const searchSeqRef = useRef(0);
  const queryRef = useRef("");
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [isOpen, setIsOpen] = useState(false);
  const [openAbove, setOpenAbove] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<ClinicalSymptomOption[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const selectedIds = new Set(selectedSymptoms.map((s) => s.id));
  const activeComplaints = parseChiefComplaintLines(chiefComplaintText).map((c) =>
    normalizeMedicalEnglish(c)
  );

  // Related symptoms suggested for selected Chief Complaints (never auto-added!)
  const relatedSuggestions = library
    .filter((s) => {
      if (selectedIds.has(s.id)) return false;
      if (activeComplaints.length === 0) return false;
      const linkedMatch = (s.linkedComplaintNames || []).some((cn) =>
        activeComplaints.includes(normalizeMedicalEnglish(cn))
      );
      if (linkedMatch) return true;
      const symNorm = normalizeMedicalEnglish(s.englishName);
      return activeComplaints.some((ac) => symNorm.includes(ac));
    })
    .slice(0, 6);

  const closeDropdown = () => {
    searchSeqRef.current += 1;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setIsOpen(false);
    setIsLoading(false);
    setHighlightedIndex(0);
  };

  // Auto-position dropdown below (or above if insufficient viewport space)
  useLayoutEffect(() => {
    if (!isOpen || !inputWrapperRef.current) return;
    const updatePlacement = () => {
      if (!inputWrapperRef.current) return;
      const rect = inputWrapperRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenAbove(spaceBelow < 220 && spaceAbove > spaceBelow);
    };
    updatePlacement();
    window.addEventListener("scroll", updatePlacement, true);
    window.addEventListener("resize", updatePlacement);
    return () => {
      window.removeEventListener("scroll", updatePlacement, true);
      window.removeEventListener("resize", updatePlacement);
    };
  }, [isOpen, results.length]);

  // Keep arrow-highlighted option scrolled into view
  useEffect(() => {
    if (!isOpen || !listboxRef.current) return;
    const activeEl = listboxRef.current.querySelector<HTMLElement>(
      `[data-symptom-option-index="${highlightedIndex}"]`
    );
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex, isOpen]);

  // Outside click dismissal
  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        closeDropdown();
      }
    };
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [isOpen]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const executeSearch = (rawQuery: string, targetCategory: string) => {
    const clean = rawQuery.trim();
    const seq = ++searchSeqRef.current;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    if (!clean) {
      setIsLoading(false);
      setResults([]);
      setHighlightedIndex(0);
      return;
    }

    setIsOpen(true);
    setHighlightedIndex(0);

    // Instant local match from preloaded library
    if (library.length > 0) {
      const localMatches = filterClinicalSymptoms(library, clean, targetCategory);
      if (seq === searchSeqRef.current && queryRef.current.trim().length > 0) {
        setResults(localMatches.slice(0, 20));
        setIsLoading(false);
      }
      if (localMatches.length > 0) {
        return;
      }
    }

    // Debounced server fallback when library is empty or local returned 0 matches
    setIsLoading(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        const remote = await searchClinicalSymptoms(clean, targetCategory);
        if (seq === searchSeqRef.current && queryRef.current.trim().length > 0) {
          setResults(remote.slice(0, 20));
        }
      } catch {
        if (seq === searchSeqRef.current) {
          setResults([]);
        }
      } finally {
        if (seq === searchSeqRef.current) {
          setIsLoading(false);
        }
      }
    }, 220);
  };

  const handleQueryChange = (raw: string) => {
    queryRef.current = raw;
    setQuery(raw);
    if (!raw.trim()) {
      closeDropdown();
      setResults([]);
      return;
    }
    executeSearch(raw, category);
  };

  const handleCategoryChange = (nextCat: string) => {
    setCategory(nextCat);
    if (queryRef.current.trim()) {
      executeSearch(queryRef.current, nextCat);
    }
  };

  const handleSelect = (item: ClinicalSymptomOption) => {
    if (!selectedIds.has(item.id)) {
      onChangeSymptoms([...selectedSymptoms, item]);
    }
    queryRef.current = "";
    setQuery("");
    closeDropdown();
    inputRef.current?.focus();
  };

  const handleRemove = (id: string) => {
    onChangeSymptoms(selectedSymptoms.filter((s) => s.id !== id));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeDropdown();
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }
      if (results.length > 0) {
        setHighlightedIndex((prev) => (prev + 1) % results.length);
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (isOpen && results.length > 0) {
        setHighlightedIndex((prev) => (prev - 1 + results.length) % results.length);
      }
      return;
    }

    if (e.key === "Enter" && isOpen && results.length > 0) {
      e.preventDefault();
      const target = results[highlightedIndex] || results[0];
      if (target) {
        handleSelect(target);
      }
    }
  };

  const cleanQuery = query.trim();

  return (
    <div
      ref={containerRef}
      className="space-y-2.5 p-3 rounded-xl border border-indigo-100 bg-indigo-50/30"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Activity className="h-3.5 w-3.5 text-indigo-600" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900">
            Clinical Symptoms &amp; Modalities
          </span>
          <span className="text-[10px] text-slate-500">
            ({selectedSymptoms.length} selected)
          </span>
        </div>

        {!hideCompareButton && (
          <button
            type="button"
            onClick={onOpenCompareRemedies}
            disabled={
              selectedSymptoms.length === 0 &&
              aggravatingCount === 0 &&
              relievingCount === 0
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 transition-colors shadow-xs"
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare Remedies
          </button>
        )}
      </div>

      {/* Selected Symptom Chips */}
      {selectedSymptoms.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedSymptoms.map((s) => (
            <span
              key={s.id}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs text-slate-800 shadow-2xs"
            >
              <span className="font-semibold">{s.englishName}</span>
              <span dir="rtl" className="urdu-inline text-emerald-800 font-bold">
                {s.urduName}
              </span>
              <button
                type="button"
                onClick={() => handleRemove(s.id)}
                className="text-slate-400 hover:text-rose-600"
                aria-label={`Remove ${s.englishName}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Live Autocomplete Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div ref={inputWrapperRef} className="relative flex-1">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-autocomplete="list"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => handleQueryChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search Clinical Symptoms (English / اردو)..."
            className="w-full pl-8 pr-8 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
          />
          {cleanQuery && (
            <button
              type="button"
              onClick={() => handleQueryChange("")}
              aria-label="Clear symptom search"
              className="absolute right-2 top-2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {isOpen && (
            <div
              ref={listboxRef}
              role="listbox"
              className={`absolute left-0 right-0 z-50 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100 ${
                openAbove ? "bottom-full mb-1.5" : "top-full mt-1.5"
              }`}
            >
              {!cleanQuery ? (
                <div className="p-3 text-xs text-slate-500">
                  Type to search clinical symptoms in English or{" "}
                  <span dir="rtl" className="urdu-inline font-semibold text-emerald-800">
                    اردو
                  </span>{" "}
                  (e.g. <span className="font-mono">C</span>,{" "}
                  <span className="font-mono">Head</span>,{" "}
                  <span className="font-mono">Pain</span>,{" "}
                  <span dir="rtl" className="urdu-inline">کھانسی</span>).
                </div>
              ) : isLoading ? (
                <div className="p-3 flex items-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                  Searching clinical symptoms...
                </div>
              ) : results.length === 0 ? (
                <div className="p-3 text-xs text-slate-500">
                  No matching clinical symptoms found for &ldquo;{cleanQuery}&rdquo;.
                </div>
              ) : (
                results.map((item, idx) => {
                  const already = selectedIds.has(item.id);
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      data-symptom-option-index={idx}
                      disabled={already}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleSelect(item)}
                      className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors ${
                        isHighlighted
                          ? "bg-indigo-600 text-white"
                          : "hover:bg-indigo-50/70 text-slate-900"
                      } ${already ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate flex items-center gap-1.5">
                          {already && <Check className="h-3 w-3 shrink-0" />}
                          <span>
                            {renderHighlightedText(
                              item.englishName,
                              cleanQuery,
                              isHighlighted
                            )}
                          </span>
                        </p>
                        <p
                          className={`text-[10px] truncate ${
                            isHighlighted ? "text-indigo-100" : "text-slate-500"
                          }`}
                        >
                          {item.category}
                          {item.modalities ? ` • ${item.modalities}` : ""}
                        </p>
                      </div>
                      <span
                        dir="rtl"
                        className={`urdu-inline text-xs font-bold shrink-0 ${
                          isHighlighted ? "text-white" : "text-emerald-800"
                        }`}
                      >
                        {renderHighlightedText(item.urduName, cleanQuery, isHighlighted)}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        <select
          value={category}
          onChange={(e) => handleCategoryChange(e.target.value)}
          className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
        >
          <option value="ALL">All Categories</option>
          {CHIEF_COMPLAINT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Related Symptoms Suggestions (Doctor clicks to select; never auto-added) */}
      {relatedSuggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] font-bold text-indigo-700">
            Related Symptoms:
          </span>
          {relatedSuggestions.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => handleSelect(s)}
              className="px-2 py-0.5 rounded-full text-[11px] bg-white border border-indigo-200 text-indigo-800 hover:bg-indigo-100 transition-colors"
            >
              + {s.englishName}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
