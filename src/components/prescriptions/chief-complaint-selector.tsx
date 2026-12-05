"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Edit3, Loader2, Plus, Search, X } from "lucide-react";
import { searchChiefComplaints } from "@/app/actions/chief-complaints";
import {
  filterChiefComplaints,
  parseChiefComplaintLines,
  serializeChiefComplaintLines,
  type ChiefComplaintOption,
} from "@/lib/complaint-search";
import { containsUrdu } from "@/lib/urdu-text";

interface ChiefComplaintSelectorProps {
  library: ChiefComplaintOption[];
  value: string;
  onChange: (nextValue: string) => void;
}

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

export function ChiefComplaintSelector({
  library,
  value,
  onChange,
}: ChiefComplaintSelectorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inputWrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);
  const searchSeqRef = useRef(0);
  const queryRef = useRef("");
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [openAbove, setOpenAbove] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<ChiefComplaintOption[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState("");

  const selectedComplaints = parseChiefComplaintLines(value);
  const selectedLower = new Set(selectedComplaints.map((c) => c.toLowerCase()));

  const closeDropdown = () => {
    searchSeqRef.current += 1;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setIsOpen(false);
    setIsLoading(false);
    setSuggestions([]);
    setHighlightedIndex(0);
  };

  // Auto-position dropdown below (or above if insufficient viewport space below)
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
  }, [isOpen, suggestions.length]);

  // Keep arrow-highlighted item scrolled into view inside the dropdown
  useEffect(() => {
    if (!isOpen || !listboxRef.current) return;
    const activeEl = listboxRef.current.querySelector<HTMLElement>(
      `[data-option-index="${highlightedIndex}"]`
    );
    if (activeEl) {
      activeEl.scrollIntoView({ block: "nearest" });
    }
  }, [highlightedIndex, isOpen]);

  // Outside click dismissal
  useEffect(() => {
    if (!isOpen) return;

    const handleOutsidePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        closeDropdown();
      }
    };

    document.addEventListener("pointerdown", handleOutsidePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointerDown);
    };
  }, [isOpen]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const clearComplaintSearch = (refocusInput = true) => {
    queryRef.current = "";
    setQuery("");
    closeDropdown();
    if (refocusInput) {
      inputRef.current?.focus();
    }
  };

  const handleQueryChange = (raw: string) => {
    queryRef.current = raw;
    setQuery(raw);
    const clean = raw.trim();
    const seq = ++searchSeqRef.current;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    if (!clean) {
      setIsOpen(false);
      setIsLoading(false);
      setSuggestions([]);
      setHighlightedIndex(0);
      return;
    }

    setIsOpen(true);
    setHighlightedIndex(0);

    if (library.length > 0) {
      const matches = filterChiefComplaints(library, clean, 20);
      if (seq === searchSeqRef.current && queryRef.current.trim().length > 0) {
        setSuggestions(matches);
        setIsLoading(false);
      }
      return;
    }

    setIsLoading(true);
    debounceTimerRef.current = setTimeout(async () => {
      try {
        const results = await searchChiefComplaints(clean);
        if (seq === searchSeqRef.current && queryRef.current.trim().length > 0) {
          setSuggestions(results);
        }
      } finally {
        if (seq === searchSeqRef.current) {
          setIsLoading(false);
        }
      }
    }, 120);
  };

  const addComplaintText = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    if (selectedLower.has(clean.toLowerCase())) {
      clearComplaintSearch(true);
      return;
    }
    const next = [...selectedComplaints, clean];
    onChange(serializeChiefComplaintLines(next));
    clearComplaintSearch(true);
  };

  const selectSuggestion = (item: ChiefComplaintOption) => {
    addComplaintText(item.name);
  };

  const removeComplaint = (index: number) => {
    const next = selectedComplaints.filter((_, i) => i !== index);
    onChange(serializeChiefComplaintLines(next));
    if (editingIndex === index) {
      setEditingIndex(null);
    }
  };

  const commitInlineEdit = (index: number) => {
    const clean = editingText.trim();
    if (!clean) {
      removeComplaint(index);
      setEditingIndex(null);
      return;
    }
    const next = selectedComplaints.map((c, i) => (i === index ? clean : c));
    const deduped: string[] = [];
    const seen = new Set<string>();
    for (const line of next) {
      const key = line.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        deduped.push(line);
      }
    }
    onChange(serializeChiefComplaintLines(deduped));
    setEditingIndex(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (isOpen) {
        e.preventDefault();
        closeDropdown();
      }
      return;
    }

    if (e.key === "Tab") {
      closeDropdown();
      return;
    }

    if (e.key === "ArrowDown") {
      if (!isOpen || suggestions.length === 0) return;
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
      return;
    }

    if (e.key === "ArrowUp") {
      if (!isOpen || suggestions.length === 0) return;
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      if (isOpen && suggestions[highlightedIndex]) {
        selectSuggestion(suggestions[highlightedIndex]);
      } else if (query.trim().length > 0) {
        addComplaintText(query);
      }
    }
  };

  return (
    <div
      ref={containerRef}
      onBlur={(e) => {
        const nextFocus = e.relatedTarget as Node | null;
        if (!nextFocus || !containerRef.current?.contains(nextFocus)) {
          closeDropdown();
        }
      }}
      className="relative space-y-2"
    >
      {/* Input Row + Floating Dropdown Anchored Directly to Input Wrapper */}
      <div ref={inputWrapperRef} className="relative">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              dir={containsUrdu(query) ? "rtl" : "ltr"}
              aria-expanded={isOpen}
              aria-autocomplete="list"
              onChange={(e) => handleQueryChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => {
                if (queryRef.current.trim().length > 0) {
                  handleQueryChange(queryRef.current);
                }
              }}
              placeholder="Search Chief Complaints (e.g. vom, headache, بخار) or type custom..."
              className={`w-full pl-8 pr-9 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${
                containsUrdu(query) ? "urdu-inline" : ""
              }`}
            />
            {isLoading && (
              <Loader2 className="h-3.5 w-3.5 text-emerald-600 animate-spin absolute right-8 top-1/2 -translate-y-1/2 pointer-events-none" />
            )}
            {query.length > 0 && (
              <button
                type="button"
                aria-label="Clear complaint search"
                data-testid="clear-complaint-search"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => clearComplaintSearch(true)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 p-1.5 rounded-md transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {query.trim().length > 0 && (
            <button
              type="button"
              onClick={() => addComplaintText(query)}
              className="px-2.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          )}
        </div>

        {/* Solid White, High-Contrast Floating Autocomplete Dropdown */}
        {isOpen && query.trim().length > 0 && (
          <div
            ref={listboxRef}
            role="listbox"
            data-testid="chief-complaint-dropdown"
            className={`absolute left-0 right-0 z-50 bg-white rounded-xl border border-slate-300 shadow-2xl max-h-72 overflow-y-auto divide-y divide-slate-100 ring-1 ring-slate-900/10 ${
              openAbove ? "bottom-full mb-1.5" : "top-full mt-1.5"
            }`}
          >
            <div className="px-3 py-1.5 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-600 flex items-center justify-between sticky top-0 border-b border-slate-200 z-10">
              <span>
                {isLoading
                  ? "Searching complaints..."
                  : `Chief Complaints (${suggestions.length})`}
              </span>
              <span className="text-emerald-700 font-medium normal-case">
                ↑↓ navigate • Enter select • Esc close
              </span>
            </div>

            {isLoading && suggestions.length === 0 ? (
              <div className="p-4 text-xs text-slate-600 flex items-center gap-2 bg-white">
                <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                <span>Searching complaint library...</span>
              </div>
            ) : suggestions.length === 0 ? (
              <div className="p-3.5 text-xs text-slate-600 flex items-center justify-between gap-2 bg-white">
                <span>No matching complaints found for &ldquo;{query.trim()}&rdquo;.</span>
                <button
                  type="button"
                  onClick={() => addComplaintText(query)}
                  className="px-2.5 py-1.5 rounded-md bg-emerald-600 text-white font-bold hover:bg-emerald-500 shrink-0"
                >
                  + Add &ldquo;{query.trim()}&rdquo;
                </button>
              </div>
            ) : (
              suggestions.map((item, idx) => {
                const isHighlighted = idx === highlightedIndex;
                const alreadySelected = selectedLower.has(item.name.toLowerCase());
                return (
                  <div
                    key={item.id}
                    role="option"
                    data-option-index={idx}
                    aria-selected={isHighlighted}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => selectSuggestion(item)}
                    onMouseEnter={() => setHighlightedIndex(idx)}
                    className={`px-3.5 py-2.5 cursor-pointer flex items-start justify-between gap-2.5 transition-colors ${
                      isHighlighted
                        ? "bg-emerald-600 text-white"
                        : "bg-white hover:bg-slate-50 text-slate-900"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-xs sm:text-[13px] font-bold leading-snug break-words ${
                            isHighlighted ? "text-white" : "text-slate-900"
                          }`}
                        >
                          {renderHighlightedText(item.name, query, isHighlighted)}
                        </span>
                        {item.urduName && (
                          <span
                            dir="rtl"
                            className={`urdu-inline text-xs ${
                              isHighlighted ? "text-emerald-100" : "text-slate-700"
                            }`}
                          >
                            {item.urduName}
                          </span>
                        )}
                        {alreadySelected && (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isHighlighted
                                ? "bg-white/20 text-white"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            Selected
                          </span>
                        )}
                      </div>

                      {item.synonyms && (
                        <p
                          className={`text-[11px] leading-snug break-words ${
                            isHighlighted ? "text-emerald-50" : "text-slate-600"
                          }`}
                        >
                          Also: {renderHighlightedText(item.synonyms, query, isHighlighted)}
                        </p>
                      )}

                      {item.description && (
                        <p
                          className={`text-[11px] leading-snug break-words ${
                            isHighlighted ? "text-emerald-100" : "text-slate-500"
                          }`}
                        >
                          {item.description}
                        </p>
                      )}
                    </div>

                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border shrink-0 mt-0.5 ${
                        isHighlighted
                          ? "bg-emerald-700/80 text-white border-emerald-400/50"
                          : "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {item.category}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Selected Complaints Chips (Removable & Editable) */}
      {selectedComplaints.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {selectedComplaints.map((complaint, idx) => {
            const isUrdu = containsUrdu(complaint);
            if (editingIndex === idx) {
              return (
                <div
                  key={`${complaint}-${idx}`}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-emerald-400 bg-white shadow-2xs"
                >
                  <input
                    type="text"
                    value={editingText}
                    dir={containsUrdu(editingText) ? "rtl" : "ltr"}
                    onChange={(e) => setEditingText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitInlineEdit(idx);
                      } else if (e.key === "Escape") {
                        setEditingIndex(null);
                      }
                    }}
                    className={`text-xs px-1.5 py-0.5 border border-slate-200 rounded focus:outline-none focus:border-emerald-500 ${
                      containsUrdu(editingText) ? "urdu-inline" : ""
                    }`}
                    autoFocus
                  />
                  <button
                    type="button"
                    aria-label="Save complaint edit"
                    onClick={() => commitInlineEdit(idx)}
                    className="text-emerald-600 hover:text-emerald-700 p-0.5"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            }

            return (
              <span
                key={`${complaint}-${idx}`}
                dir={isUrdu ? "rtl" : "ltr"}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 text-[#0f2d59] border border-indigo-200 text-xs font-semibold ${
                  isUrdu ? "urdu-inline" : ""
                }`}
              >
                <span>{complaint}</span>
                <button
                  type="button"
                  title="Edit wording"
                  aria-label={`Edit ${complaint}`}
                  onClick={() => {
                    setEditingIndex(idx);
                    setEditingText(complaint);
                  }}
                  className="text-slate-400 hover:text-indigo-700"
                >
                  <Edit3 className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  aria-label={`Remove ${complaint}`}
                  onClick={() => removeComplaint(idx)}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
