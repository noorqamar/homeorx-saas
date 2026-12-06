"use client";

import { useState, useEffect } from "react";
import { Activity, GitCompare, Search, X } from "lucide-react";
import { CHIEF_COMPLAINT_CATEGORIES } from "@/data/chief-complaints-library";
import {
  filterClinicalSymptoms,
  type ClinicalSymptomOption,
} from "@/lib/clinical-symptom-search";
import { searchClinicalSymptoms } from "@/app/actions/clinical-symptoms";
import { parseChiefComplaintLines } from "@/lib/complaint-search";
import { normalizeMedicalEnglish } from "@/lib/urdu-medical-translator";

export function ClinicalSymptomSelector({
  library,
  chiefComplaintText,
  selectedSymptoms,
  onChangeSymptoms,
  onOpenCompareRemedies,
}: {
  library: ClinicalSymptomOption[];
  chiefComplaintText: string;
  selectedSymptoms: ClinicalSymptomOption[];
  onChangeSymptoms: (next: ClinicalSymptomOption[]) => void;
  onOpenCompareRemedies: () => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState<ClinicalSymptomOption[]>(() =>
    library.slice(0, 15)
  );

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

  useEffect(() => {
    const timer = setTimeout(async () => {
      const local = filterClinicalSymptoms(library, query, category);
      if (local.length > 0 || !query.trim()) {
        setResults(local.slice(0, 20));
      } else {
        try {
          const remote = await searchClinicalSymptoms(query, category);
          setResults(remote);
        } catch {
          setResults([]);
        }
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query, category, library]);

  const handleSelect = (item: ClinicalSymptomOption) => {
    if (!selectedIds.has(item.id)) {
      onChangeSymptoms([...selectedSymptoms, item]);
    }
    setQuery("");
    setIsOpen(false);
  };

  const handleRemove = (id: string) => {
    onChangeSymptoms(selectedSymptoms.filter((s) => s.id !== id));
  };

  return (
    <div className="space-y-2.5 p-3 rounded-xl border border-indigo-100 bg-indigo-50/30">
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

        <button
          type="button"
          onClick={onOpenCompareRemedies}
          disabled={selectedSymptoms.length === 0}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 transition-colors shadow-xs"
        >
          <GitCompare className="h-3.5 w-3.5" />
          Compare Remedies
        </button>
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

      {/* Search & Category Filter */}
      <div className="relative flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            placeholder="Search Clinical Symptoms (English / اردو)..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:border-indigo-500 focus:outline-none"
          />
          {isOpen && results.length > 0 && (
            <div className="absolute z-40 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
              {results.map((item) => {
                const already = selectedIds.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={already}
                    onClick={() => handleSelect(item)}
                    className="w-full px-3 py-2 text-left hover:bg-indigo-50/70 flex items-center justify-between gap-2 text-xs disabled:opacity-50"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {item.englishName}
                      </p>
                      <p className="text-[10px] text-slate-500">{item.category}</p>
                    </div>
                    <span
                      dir="rtl"
                      className="urdu-inline text-xs font-bold text-emerald-800 shrink-0"
                    >
                      {item.urduName}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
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
