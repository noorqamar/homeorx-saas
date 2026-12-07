"use client";

import { useMemo, useState } from "react";
import {
  TrendingUp,
  CheckCircle2,
  FlaskConical,
  Search,
  Plus,
  X,
  ChevronDown,
  ChevronUp,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { ClinicalLibraryOption } from "@/app/actions/clinical-libraries";

export interface SelectedFactorItem {
  factorId?: string | null;
  name: string;
  category?: string | null;
  isCustom?: boolean;
}

export interface SelectedInvestigationItem {
  investigationId?: string | null;
  name: string;
  category?: string | null;
  notes?: string | null;
  isCustom?: boolean;
}

interface FactorSectionProps {
  title: string;
  subtitle: string;
  accent: "rose" | "emerald";
  icon: React.ReactNode;
  library: ClinicalLibraryOption[];
  selected: SelectedFactorItem[];
  onChange: (next: SelectedFactorItem[]) => void;
  defaultExpanded?: boolean;
}

export function FactorSelectorCard({
  title,
  subtitle,
  accent,
  icon,
  library,
  selected,
  onChange,
  defaultExpanded = false,
}: FactorSectionProps) {
  const [expanded, setExpanded] = useState(defaultExpanded || selected.length > 0);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [customText, setCustomText] = useState("");

  const categories = useMemo(() => {
    const seen = new Set<string>();
    for (const item of library) {
      if (item.category) seen.add(item.category);
    }
    return Array.from(seen);
  }, [library]);

  const selectedNamesLower = useMemo(
    () => new Set(selected.map((s) => s.name.trim().toLowerCase())),
    [selected]
  );

  const filteredLibrary = useMemo(() => {
    const q = search.trim().toLowerCase();
    return library.filter((item) => {
      if (activeCategory !== "ALL" && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [library, activeCategory, search]);

  const toggleLibraryItem = (item: ClinicalLibraryOption) => {
    const key = item.name.trim().toLowerCase();
    if (selectedNamesLower.has(key)) {
      onChange(selected.filter((s) => s.name.trim().toLowerCase() !== key));
    } else {
      onChange([
        ...selected,
        {
          factorId: item.id,
          name: item.name,
          category: item.category,
          isCustom: false,
        },
      ]);
    }
  };

  const addCustomFactor = () => {
    const clean = customText.trim();
    if (!clean) return;
    if (selectedNamesLower.has(clean.toLowerCase())) {
      setCustomText("");
      return;
    }
    onChange([
      ...selected,
      {
        factorId: null,
        name: clean,
        category: "Custom",
        isCustom: true,
      },
    ]);
    setCustomText("");
  };

  const borderClass = accent === "rose" ? "border-rose-200" : "border-emerald-200";
  const chipClass =
    accent === "rose"
      ? "bg-rose-50 text-rose-800 border-rose-200"
      : "bg-emerald-50 text-emerald-800 border-emerald-200";
  const activeOptionClass =
    accent === "rose"
      ? "bg-rose-700 text-white border-rose-700"
      : "bg-emerald-700 text-white border-emerald-700";

  return (
    <Card className={`${borderClass} shadow-xs overflow-hidden`}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setExpanded((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setExpanded((prev) => !prev);
          }
        }}
        className="px-4 py-3 bg-slate-50/90 hover:bg-slate-100/80 transition-colors flex items-center justify-between gap-3 cursor-pointer border-b border-slate-100"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          {icon}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xs sm:text-sm font-bold text-slate-900">{title}</h3>
              <Badge
                variant={selected.length > 0 ? "success" : "secondary"}
                className="text-[10px]"
              >
                {selected.length} selected
              </Badge>
            </div>
            <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selected.length > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange([]);
              }}
              className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 px-2 py-1 rounded hover:bg-rose-50 flex items-center gap-1"
            >
              <Trash2 className="h-3 w-3" />
              Clear all
            </button>
          )}
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          )}
        </div>
      </div>

      {/* Selected Chips (always visible when items are chosen, even if collapsed) */}
      {selected.length > 0 && (
        <div className="px-4 py-2.5 bg-white border-b border-slate-100 flex flex-wrap gap-1.5">
          {selected.map((item) => (
            <span
              key={item.name.toLowerCase()}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold ${chipClass}`}
            >
              <span>{item.name}</span>
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                onClick={() =>
                  onChange(
                    selected.filter(
                      (s) => s.name.toLowerCase() !== item.name.toLowerCase()
                    )
                  )
                }
                className="hover:opacity-75"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {expanded && (
        <CardContent className="p-4 space-y-3 bg-white">
          {/* Search + Custom Entry */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div className="sm:col-span-7 relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${title.toLowerCase()}...`}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-5 flex items-center gap-1.5">
              <input
                type="text"
                value={customText}
                onChange={(e) => setCustomText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomFactor();
                  }
                }}
                placeholder="Add custom entry..."
                className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={addCustomFactor}
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveCategory("ALL")}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                activeCategory === "ALL"
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              All ({library.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                  activeCategory === cat
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Selectable Options Grid */}
          <div className="max-h-48 overflow-y-auto pr-1 flex flex-wrap gap-1.5">
            {filteredLibrary.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">
                No matching library items. Use &ldquo;Add custom entry&rdquo; above.
              </p>
            ) : (
              filteredLibrary.map((item) => {
                const isSelected = selectedNamesLower.has(item.name.trim().toLowerCase());
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleLibraryItem(item)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                      isSelected
                        ? activeOptionClass
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-slate-50"
                    }`}
                  >
                    {isSelected ? `✓ ${item.name}` : `+ ${item.name}`}
                  </button>
                );
              })
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export function ClinicalInvestigationsSection({
  investigationLibrary,
  selectedInvestigations,
  onInvestigationsChange,
}: {
  investigationLibrary: ClinicalLibraryOption[];
  selectedInvestigations: SelectedInvestigationItem[];
  onInvestigationsChange: (next: SelectedInvestigationItem[]) => void;
}) {
  const [invExpanded, setInvExpanded] = useState(selectedInvestigations.length > 0);
  const [invSearch, setInvSearch] = useState("");
  const [invCategory, setInvCategory] = useState("ALL");
  const [customInvName, setCustomInvName] = useState("");
  const [customInvCategory, setCustomInvCategory] = useState("Other Diagnostic Tests");

  const invCategories = useMemo(() => {
    const seen = new Set<string>();
    for (const item of investigationLibrary) {
      if (item.category) seen.add(item.category);
    }
    return Array.from(seen);
  }, [investigationLibrary]);

  const selectedInvLower = useMemo(
    () => new Set(selectedInvestigations.map((i) => i.name.trim().toLowerCase())),
    [selectedInvestigations]
  );

  const filteredInvestigations = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return investigationLibrary.filter((item) => {
      if (invCategory !== "ALL" && item.category !== invCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [investigationLibrary, invSearch, invCategory]);

  const toggleInvestigation = (item: ClinicalLibraryOption) => {
    const key = item.name.trim().toLowerCase();
    if (selectedInvLower.has(key)) {
      onInvestigationsChange(
        selectedInvestigations.filter((s) => s.name.trim().toLowerCase() !== key)
      );
    } else {
      onInvestigationsChange([
        ...selectedInvestigations,
        {
          investigationId: item.id,
          name: item.name,
          category: item.category,
          notes: "",
          isCustom: false,
        },
      ]);
    }
  };

  const addCustomInvestigation = () => {
    const clean = customInvName.trim();
    if (!clean) return;
    if (selectedInvLower.has(clean.toLowerCase())) {
      setCustomInvName("");
      return;
    }
    onInvestigationsChange([
      ...selectedInvestigations,
      {
        investigationId: null,
        name: clean,
        category: customInvCategory.trim() || "Other Diagnostic Tests",
        notes: "",
        isCustom: true,
      },
    ]);
    setCustomInvName("");
  };

  return (
    <Card className="border-blue-200 shadow-md overflow-hidden">
      <button
        type="button"
        onClick={() => setInvExpanded((p) => !p)}
        className="w-full p-3.5 bg-gradient-to-r from-slate-900 via-[#0f2d59] to-slate-900 text-white flex items-center justify-between gap-2 text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="h-7 w-7 rounded-lg bg-blue-500/20 text-blue-300 flex items-center justify-center shrink-0">
            <FlaskConical className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
              <span>Recommended Investigations / Tests (تجویز کردہ ٹیسٹ)</span>
              {selectedInvestigations.length > 0 && (
                <Badge className="bg-white text-[#0f2d59] text-[10px]">
                  {selectedInvestigations.length} selected
                </Badge>
              )}
            </h3>
            <p className="text-[10px] text-blue-200/80 truncate">
              Optional diagnostic tests printed cleanly inside the single-page A4 sheet
            </p>
          </div>
        </div>
        {invExpanded ? (
          <ChevronUp className="h-4 w-4 text-blue-200 shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-blue-200 shrink-0" />
        )}
      </button>

      {selectedInvestigations.length > 0 && (
        <div className="px-4 py-2.5 bg-blue-50/50 border-b border-blue-100 flex flex-wrap items-center gap-1.5">
          {selectedInvestigations.map((inv) => (
            <span
              key={inv.name}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-blue-900 border border-blue-200 text-xs font-medium"
            >
              <span>{inv.name}</span>
              {inv.isCustom && (
                <span className="text-[10px] opacity-75">(Custom)</span>
              )}
              <button
                type="button"
                onClick={() =>
                  onInvestigationsChange(
                    selectedInvestigations.filter((s) => s.name !== inv.name)
                  )
                }
                aria-label={`Remove ${inv.name}`}
                className="hover:opacity-75"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={() => onInvestigationsChange([])}
            className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 ml-1 inline-flex items-center gap-0.5"
          >
            <Trash2 className="h-3 w-3" /> Clear All
          </button>
        </div>
      )}

      {invExpanded && (
        <CardContent className="p-4 space-y-3 bg-white">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Search CBC, LFTs, Ultrasound, HbA1c..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              <input
                type="text"
                value={customInvName}
                onChange={(e) => setCustomInvName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomInvestigation();
                  }
                }}
                placeholder="Custom test name..."
                className="flex-1 min-w-[140px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none"
              />
              <input
                type="text"
                value={customInvCategory}
                onChange={(e) => setCustomInvCategory(e.target.value)}
                placeholder="Category"
                className="w-36 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={addCustomInvestigation}
                className="px-2.5 py-1.5 rounded-lg bg-[#0f2d59] text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1 shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setInvCategory("ALL")}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                invCategory === "ALL"
                  ? "bg-[#0f2d59] text-white border-[#0f2d59]"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              All ({investigationLibrary.length})
            </button>
            {invCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setInvCategory(cat)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                  invCategory === cat
                    ? "bg-[#0f2d59] text-white border-[#0f2d59]"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="max-h-48 overflow-y-auto pr-1 flex flex-wrap gap-1.5">
            {filteredInvestigations.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">
                No matching investigations. Use &ldquo;Custom test name&rdquo; above.
              </p>
            ) : (
              filteredInvestigations.map((item) => {
                const isSelected = selectedInvLower.has(item.name.trim().toLowerCase());
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleInvestigation(item)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                      isSelected
                        ? "bg-[#0f2d59] text-white border-[#0f2d59]"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-slate-50"
                    }`}
                  >
                    {isSelected ? `✓ ${item.name}` : `+ ${item.name}`}
                  </button>
                );
              })
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
}

export function ClinicalSelectionSections({
  aggravatingLibrary,
  relievingLibrary,
  investigationLibrary,
  selectedAggravating,
  selectedRelieving,
  selectedInvestigations,
  onAggravatingChange,
  onRelievingChange,
  onInvestigationsChange,
}: {
  aggravatingLibrary: ClinicalLibraryOption[];
  relievingLibrary: ClinicalLibraryOption[];
  investigationLibrary: ClinicalLibraryOption[];
  selectedAggravating: SelectedFactorItem[];
  selectedRelieving: SelectedFactorItem[];
  selectedInvestigations: SelectedInvestigationItem[];
  onAggravatingChange: (next: SelectedFactorItem[]) => void;
  onRelievingChange: (next: SelectedFactorItem[]) => void;
  onInvestigationsChange: (next: SelectedInvestigationItem[]) => void;
}) {
  const [invExpanded, setInvExpanded] = useState(selectedInvestigations.length > 0);
  const [invSearch, setInvSearch] = useState("");
  const [invCategory, setInvCategory] = useState("ALL");
  const [customInvName, setCustomInvName] = useState("");
  const [customInvCategory, setCustomInvCategory] = useState("Other Diagnostic Tests");

  const invCategories = useMemo(() => {
    const seen = new Set<string>();
    for (const item of investigationLibrary) {
      if (item.category) seen.add(item.category);
    }
    return Array.from(seen);
  }, [investigationLibrary]);

  const selectedInvLower = useMemo(
    () => new Set(selectedInvestigations.map((i) => i.name.trim().toLowerCase())),
    [selectedInvestigations]
  );

  const filteredInvestigations = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return investigationLibrary.filter((item) => {
      if (invCategory !== "ALL" && item.category !== invCategory) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [investigationLibrary, invCategory, invSearch]);

  const toggleInvestigation = (item: ClinicalLibraryOption) => {
    const key = item.name.trim().toLowerCase();
    if (selectedInvLower.has(key)) {
      onInvestigationsChange(
        selectedInvestigations.filter((s) => s.name.trim().toLowerCase() !== key)
      );
    } else {
      onInvestigationsChange([
        ...selectedInvestigations,
        {
          investigationId: item.id,
          name: item.name,
          category: item.category,
          notes: "",
          isCustom: false,
        },
      ]);
    }
  };

  const addCustomInvestigation = () => {
    const clean = customInvName.trim();
    if (!clean) return;
    if (selectedInvLower.has(clean.toLowerCase())) {
      setCustomInvName("");
      return;
    }
    onInvestigationsChange([
      ...selectedInvestigations,
      {
        investigationId: null,
        name: clean,
        category: customInvCategory.trim() || "Other Diagnostic Tests",
        notes: "",
        isCustom: true,
      },
    ]);
    setCustomInvName("");
  };

  const updateInvestigationNote = (name: string, notes: string) => {
    const key = name.trim().toLowerCase();
    onInvestigationsChange(
      selectedInvestigations.map((inv) =>
        inv.name.trim().toLowerCase() === key ? { ...inv, notes } : inv
      )
    );
  };

  return (
    <div className="space-y-3">
      {/* A. Aggravating Factors */}
      <FactorSelectorCard
        title="Aggravating Factors"
        subtitle="Select modalities of aggravation if applicable (optional)"
        accent="rose"
        icon={
          <div className="h-7 w-7 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
            <TrendingUp className="h-4 w-4" />
          </div>
        }
        library={aggravatingLibrary}
        selected={selectedAggravating}
        onChange={onAggravatingChange}
      />

      {/* B. Relieving Factors */}
      <FactorSelectorCard
        title="Relieving Factors"
        subtitle="Select modalities of amelioration if applicable (optional)"
        accent="emerald"
        icon={
          <div className="h-7 w-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        }
        library={relievingLibrary}
        selected={selectedRelieving}
        onChange={onRelievingChange}
      />

      {/* C. Suggested Investigations */}
      <Card className="border-blue-200 shadow-xs overflow-hidden">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setInvExpanded((prev) => !prev)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setInvExpanded((prev) => !prev);
            }
          }}
          className="px-4 py-3 bg-slate-50/90 hover:bg-slate-100/80 transition-colors flex items-center justify-between gap-3 cursor-pointer border-b border-slate-100"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-7 w-7 rounded-lg bg-blue-100 text-[#0f2d59] flex items-center justify-center shrink-0">
              <FlaskConical className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                  Suggested Investigations
                </h3>
                <Badge
                  variant={selectedInvestigations.length > 0 ? "success" : "secondary"}
                  className="text-[10px]"
                >
                  {selectedInvestigations.length} selected
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                Select lab tests or imaging only when clinically indicated (optional)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {selectedInvestigations.length > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInvestigationsChange([]);
                }}
                className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 px-2 py-1 rounded hover:bg-rose-50 flex items-center gap-1"
              >
                <Trash2 className="h-3 w-3" />
                Clear all
              </button>
            )}
            {invExpanded ? (
              <ChevronUp className="h-4 w-4 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500" />
            )}
          </div>
        </div>

        {/* Selected Investigations with optional doctor notes */}
        {selectedInvestigations.length > 0 && (
          <div className="px-4 py-2.5 bg-white border-b border-slate-100 space-y-2">
            {selectedInvestigations.map((inv) => (
              <div
                key={inv.name.toLowerCase()}
                className="flex flex-col sm:flex-row sm:items-center gap-2 p-2 rounded-lg bg-blue-50/60 border border-blue-200"
              >
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-xs font-bold text-[#0f2d59]">{inv.name}</span>
                  {inv.category && (
                    <span className="text-[10px] text-slate-500">({inv.category})</span>
                  )}
                </div>
                <input
                  type="text"
                  value={inv.notes || ""}
                  onChange={(e) => updateInvestigationNote(inv.name, e.target.value)}
                  placeholder="Optional note / clinical indication (e.g. fasting)..."
                  className="flex-1 px-2 py-1 text-[11px] rounded border border-blue-200 bg-white focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  aria-label={`Remove ${inv.name}`}
                  onClick={() =>
                    onInvestigationsChange(
                      selectedInvestigations.filter(
                        (s) => s.name.toLowerCase() !== inv.name.toLowerCase()
                      )
                    )
                  }
                  className="text-slate-400 hover:text-rose-600 p-1 self-end sm:self-center"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {invExpanded && (
          <CardContent className="p-4 space-y-3 bg-white">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-5 relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="Search lab tests, imaging..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-7 flex flex-wrap sm:flex-nowrap items-center gap-1.5">
                <input
                  type="text"
                  value={customInvName}
                  onChange={(e) => setCustomInvName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomInvestigation();
                    }
                  }}
                  placeholder="Custom test name..."
                  className="flex-1 min-w-[140px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={customInvCategory}
                  onChange={(e) => setCustomInvCategory(e.target.value)}
                  placeholder="Category"
                  className="w-36 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addCustomInvestigation}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0f2d59] text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1 shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setInvCategory("ALL")}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                  invCategory === "ALL"
                    ? "bg-[#0f2d59] text-white border-[#0f2d59]"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                All ({investigationLibrary.length})
              </button>
              {invCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setInvCategory(cat)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                    invCategory === cat
                      ? "bg-[#0f2d59] text-white border-[#0f2d59]"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Selectable Tests */}
            <div className="max-h-48 overflow-y-auto pr-1 flex flex-wrap gap-1.5">
              {filteredInvestigations.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  No matching investigations. Use &ldquo;Custom test name&rdquo; above.
                </p>
              ) : (
                filteredInvestigations.map((item) => {
                  const isSelected = selectedInvLower.has(item.name.trim().toLowerCase());
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleInvestigation(item)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                        isSelected
                          ? "bg-[#0f2d59] text-white border-[#0f2d59]"
                          : "bg-white text-slate-700 border-slate-200 hover:border-slate-400 hover:bg-slate-50"
                      }`}
                    >
                      {isSelected ? `✓ ${item.name}` : `+ ${item.name}`}
                    </button>
                  );
                })
              )}
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
