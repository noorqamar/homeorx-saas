"use client";

import { useMemo, useState } from "react";
import {
  TrendingUp,
  CheckCircle2,
  FlaskConical,
  Search,
  Plus,
  Edit3,
  Power,
  Check,
  X,
  AlertTriangle,
  Layers,
  Stethoscope,
  Download,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AGGRAVATING_FACTOR_CATEGORIES,
  RELIEVING_FACTOR_CATEGORIES,
  INVESTIGATION_CATEGORIES,
} from "@/data/clinical-master-libraries";
import { CHIEF_COMPLAINT_CATEGORIES } from "@/data/chief-complaints-library";
import {
  createClinicalLibraryItem,
  toggleClinicalLibraryItemActive,
  updateClinicalLibraryItem,
  type ClinicalLibraryOption,
  type ClinicalLibraryType,
} from "@/app/actions/clinical-libraries";
import {
  createChiefComplaint,
  toggleChiefComplaintActive,
  updateChiefComplaint,
} from "@/app/actions/chief-complaints";
import type { ChiefComplaintOption } from "@/lib/complaint-search";

const TAB_CONFIG: Record<
  ClinicalLibraryType,
  {
    label: string;
    singular: string;
    description: string;
    defaultCategories: readonly string[];
  }
> = {
  aggravating: {
    label: "Aggravating Factors",
    singular: "Aggravating Factor",
    description: "Classical modalities of aggravation selectable during case-taking.",
    defaultCategories: AGGRAVATING_FACTOR_CATEGORIES,
  },
  relieving: {
    label: "Relieving Factors",
    singular: "Relieving Factor",
    description: "Classical modalities of amelioration selectable during case-taking.",
    defaultCategories: RELIEVING_FACTOR_CATEGORIES,
  },
  investigation: {
    label: "Suggested Investigations",
    singular: "Investigation",
    description: "Laboratory, imaging, and diagnostic reference options subject to clinical judgment.",
    defaultCategories: INVESTIGATION_CATEGORIES,
  },
};

type ActiveLibraryTab = ClinicalLibraryType | "complaints";

export function ClinicalLibraryClient({
  initialData,
  initialChiefComplaints,
  isSuperAdmin,
}: {
  initialData: Record<ClinicalLibraryType, ClinicalLibraryOption[]>;
  initialChiefComplaints: ChiefComplaintOption[];
  isSuperAdmin: boolean;
}) {
  const [activeTab, setActiveTab] = useState<ActiveLibraryTab>("aggravating");
  const [itemsByType, setItemsByType] = useState(initialData);
  const [complaints, setComplaints] = useState<ChiefComplaintOption[]>(initialChiefComplaints);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  // Create form state
  const [newName, setNewName] = useState("");
  const [newUrduName, setNewUrduName] = useState("");
  const [newSynonyms, setNewSynonyms] = useState("");
  const [newCategory, setNewCategory] = useState<string>(TAB_CONFIG.aggravating.defaultCategories[0]);
  const [customCategory, setCustomCategory] = useState("");
  const [isGlobal, setIsGlobal] = useState(isSuperAdmin);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Edit inline state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editUrduName, setEditUrduName] = useState("");
  const [editSynonyms, setEditSynonyms] = useState("");
  const [editCategory, setEditCategory] = useState("");

  const isComplaintsTab = activeTab === "complaints";
  const currentItems = isComplaintsTab ? [] : itemsByType[activeTab];
  const cfg = isComplaintsTab
    ? {
        label: "Chief Complaints",
        singular: "Chief Complaint",
        description: "Bilingual English & Urdu presenting complaints with searchable synonyms.",
        defaultCategories: CHIEF_COMPLAINT_CATEGORIES,
      }
    : TAB_CONFIG[activeTab];

  const allCategories = useMemo(() => {
    const set = new Set<string>(cfg.defaultCategories);
    if (isComplaintsTab) {
      for (const c of complaints) {
        if (c.category) set.add(c.category);
      }
    } else {
      for (const item of currentItems) {
        if (item.category) set.add(item.category);
      }
    }
    return Array.from(set);
  }, [cfg.defaultCategories, currentItems, complaints, isComplaintsTab]);

  const filteredComplaints = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter === "ACTIVE" && !c.isActive) return false;
      if (statusFilter === "INACTIVE" && c.isActive) return false;
      if (categoryFilter !== "ALL" && c.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.urduName || "").toLowerCase().includes(q) ||
        (c.synonyms || "").toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [complaints, search, categoryFilter, statusFilter]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return currentItems.filter((item) => {
      if (statusFilter === "ACTIVE" && !item.active) return false;
      if (statusFilter === "INACTIVE" && item.active) return false;
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [currentItems, search, categoryFilter, statusFilter]);

  const handleTabChange = (tab: ActiveLibraryTab) => {
    setActiveTab(tab);
    setSearch("");
    setCategoryFilter("ALL");
    setEditingId(null);
    setError(null);
    setSuccess(null);
    setNewName("");
    setNewUrduName("");
    setNewSynonyms("");
    setNewCategory(
      tab === "complaints"
        ? CHIEF_COMPLAINT_CATEGORIES[0]
        : TAB_CONFIG[tab].defaultCategories[0]
    );
    setCustomCategory("");
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const resolvedCategory =
      newCategory === "__CUSTOM__" ? customCategory.trim() : newCategory.trim();
    if (!newName.trim() || !resolvedCategory) {
      setError("Both name and category are required.");
      return;
    }

    setBusyId("create");
    try {
      if (isComplaintsTab) {
        const created = await createChiefComplaint({
          name: newName.trim(),
          urduName: newUrduName.trim() || null,
          category: resolvedCategory,
          synonyms: newSynonyms.trim() || null,
          language: newUrduName.trim() ? "bilingual" : "en",
          isGlobal,
        });
        setComplaints((prev) => [...prev, created]);
        setNewName("");
        setNewUrduName("");
        setNewSynonyms("");
        setCustomCategory("");
        setSuccess(`Added "${created.name}" to Chief Complaints.`);
      } else {
        const created = await createClinicalLibraryItem(activeTab, {
          name: newName.trim(),
          category: resolvedCategory,
          isGlobal,
        });
        setItemsByType((prev) => ({
          ...prev,
          [activeTab]: [...prev[activeTab], created],
        }));
        setNewName("");
        setCustomCategory("");
        setSuccess(`Added "${created.name}" to ${cfg.label}.`);
      }
    } catch (err: any) {
      setError(err?.message || "Failed to add library item.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEdit = async (item: ClinicalLibraryOption) => {
    if (isComplaintsTab) return;
    setError(null);
    setSuccess(null);
    if (!editName.trim() || !editCategory.trim()) {
      setError("Name and category cannot be empty.");
      return;
    }

    setBusyId(item.id);
    try {
      const updated = await updateClinicalLibraryItem(activeTab, item.id, {
        name: editName.trim(),
        category: editCategory.trim(),
      });
      setItemsByType((prev) => ({
        ...prev,
        [activeTab]: prev[activeTab].map((it) => (it.id === item.id ? updated : it)),
      }));
      setEditingId(null);
      setSuccess(`Updated "${updated.name}". Historical prescriptions remain unchanged.`);
    } catch (err: any) {
      setError(err?.message || "Failed to update item.");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (item: ClinicalLibraryOption) => {
    if (isComplaintsTab) return;
    setError(null);
    setSuccess(null);
    setBusyId(item.id);
    try {
      const updated = await toggleClinicalLibraryItemActive(
        activeTab,
        item.id,
        !item.active
      );
      setItemsByType((prev) => ({
        ...prev,
        [activeTab]: prev[activeTab].map((it) => (it.id === item.id ? updated : it)),
      }));
      setSuccess(
        `${updated.active ? "Activated" : "Deactivated"} "${updated.name}".`
      );
    } catch (err: any) {
      setError(err?.message || "Failed to change item status.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveComplaintEdit = async (item: ChiefComplaintOption) => {
    setError(null);
    setSuccess(null);
    if (!editName.trim() || !editCategory.trim()) {
      setError("Complaint name and category cannot be empty.");
      return;
    }
    setBusyId(item.id);
    try {
      const updated = await updateChiefComplaint(item.id, {
        name: editName.trim(),
        urduName: editUrduName.trim() || null,
        category: editCategory.trim(),
        synonyms: editSynonyms.trim() || null,
        language: editUrduName.trim() ? "bilingual" : "en",
      });
      setComplaints((prev) => prev.map((c) => (c.id === item.id ? updated : c)));
      setEditingId(null);
      setSuccess(`Updated "${updated.name}". Saved prescriptions keep their original text.`);
    } catch (err: any) {
      setError(err?.message || "Failed to update complaint.");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleComplaintActive = async (item: ChiefComplaintOption) => {
    setError(null);
    setSuccess(null);
    setBusyId(item.id);
    try {
      const updated = await toggleChiefComplaintActive(item.id, !item.isActive);
      setComplaints((prev) => prev.map((c) => (c.id === item.id ? updated : c)));
      setSuccess(`${updated.isActive ? "Activated" : "Deactivated"} "${updated.name}".`);
    } catch (err: any) {
      setError(err?.message || "Failed to change status.");
    } finally {
      setBusyId(null);
    }
  };

  const exportComplaintsCsv = () => {
    const header = "Name,UrduName,Category,Synonyms,Active";
    const rows = complaints.map((c) =>
      [c.name, c.urduName || "", c.category, c.synonyms || "", c.isActive ? "true" : "false"]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "homeorx-chief-complaints.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const canModifyItem = (item: ClinicalLibraryOption) =>
    isSuperAdmin || item.tenantId !== null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Layers className="h-6 w-6 text-emerald-600" />
            Clinical Master Libraries
          </h1>
          <p className="text-sm text-slate-500">
            Manage reusable case-taking modalities and diagnostic investigation options. Edits never alter saved prescriptions.
          </p>
        </div>
      </div>

      {/* Library Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleTabChange("aggravating")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
            activeTab === "aggravating"
              ? "bg-rose-700 text-white border-rose-700 shadow-sm"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          Aggravating Factors ({itemsByType.aggravating.length})
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("relieving")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
            activeTab === "relieving"
              ? "bg-emerald-700 text-white border-emerald-700 shadow-sm"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          Relieving Factors ({itemsByType.relieving.length})
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("investigation")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
            activeTab === "investigation"
              ? "bg-[#0f2d59] text-white border-[#0f2d59] shadow-sm"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <FlaskConical className="h-4 w-4" />
          Suggested Investigations ({itemsByType.investigation.length})
        </button>

        <button
          type="button"
          onClick={() => handleTabChange("complaints")}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
            activeTab === "complaints"
              ? "bg-indigo-700 text-white border-indigo-700 shadow-sm"
              : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
          }`}
        >
          <Stethoscope className="h-4 w-4" />
          Chief Complaints ({complaints.length})
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Add New Item Card */}
      <Card className="border-slate-200 shadow-xs">
        <CardContent className="p-4">
          <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4 space-y-1">
              <label className="text-[11px] font-bold uppercase text-slate-600">
                New {cfg.singular}
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={`Enter ${cfg.singular.toLowerCase()} name...`}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-500 focus:outline-none"
                required
              />
            </div>

            {isComplaintsTab && (
              <>
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-600">
                    Urdu Translation (Optional)
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={newUrduName}
                    onChange={(e) => setNewUrduName(e.target.value)}
                    placeholder="مثلاً: سر درد"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-500 focus:outline-none urdu-inline"
                  />
                </div>
                <div className="sm:col-span-4 space-y-1">
                  <label className="text-[11px] font-bold uppercase text-slate-600">
                    Search Synonyms (Optional)
                  </label>
                  <input
                    type="text"
                    value={newSynonyms}
                    onChange={(e) => setNewSynonyms(e.target.value)}
                    placeholder="e.g. emesis, throwing up"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-4 space-y-1">
              <label className="text-[11px] font-bold uppercase text-slate-600">
                Category
              </label>
              <select
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-500 focus:outline-none"
              >
                {allCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                <option value="__CUSTOM__">+ Custom Category...</option>
              </select>
            </div>

            {newCategory === "__CUSTOM__" && (
              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] font-bold uppercase text-slate-600">
                  Custom Category
                </label>
                <input
                  type="text"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                  placeholder="Category name"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-500 focus:outline-none"
                  required
                />
              </div>
            )}

            <div className={`${newCategory === "__CUSTOM__" ? "sm:col-span-2" : "sm:col-span-4"} flex items-center gap-3 justify-end`}>
              {isSuperAdmin && (
                <label className="flex items-center gap-1.5 text-xs text-slate-600 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isGlobal}
                    onChange={(e) => setIsGlobal(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  Global
                </label>
              )}
              <Button
                type="submit"
                size="sm"
                disabled={busyId === "create"}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs h-9 px-4"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Add {cfg.singular}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${cfg.label.toLowerCase()}...`}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-500 focus:outline-none"
        >
          <option value="ALL">
            All Categories ({isComplaintsTab ? complaints.length : currentItems.length})
          </option>
          {allCategories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        {isComplaintsTab && (
          <button
            type="button"
            onClick={exportComplaintsCsv}
            className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-semibold flex items-center gap-1.5 shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        )}

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "INACTIVE")}
          className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-500 focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active Only</option>
          <option value="INACTIVE">Inactive Only</option>
        </select>
      </div>

      {/* Items Table */}
      <Card className="border-slate-200 shadow-xs overflow-hidden">
        <div className="divide-y divide-slate-100">
          {isComplaintsTab ? (
            filteredComplaints.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No matching Chief Complaints found.
              </div>
            ) : (
              filteredComplaints.map((c) => {
                const isEditing = editingId === c.id;
                const editable = isSuperAdmin || c.tenantId !== null;
                return (
                  <div
                    key={c.id}
                    className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                      c.isActive ? "bg-white" : "bg-slate-50/80 opacity-75"
                    }`}
                  >
                    {isEditing ? (
                      <div className="flex-1 grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Name"
                          className="px-2.5 py-1.5 rounded border border-emerald-400 text-xs font-semibold"
                        />
                        <input
                          type="text"
                          dir="rtl"
                          value={editUrduName}
                          onChange={(e) => setEditUrduName(e.target.value)}
                          placeholder="Urdu translation"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs urdu-inline"
                        />
                        <input
                          type="text"
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value)}
                          placeholder="Category"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                        <input
                          type="text"
                          value={editSynonyms}
                          onChange={(e) => setEditSynonyms(e.target.value)}
                          placeholder="Synonyms"
                          className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                        />
                      </div>
                    ) : (
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-bold text-slate-900">{c.name}</span>
                          {c.urduName && (
                            <span dir="rtl" className="urdu-inline text-xs text-emerald-800">
                              {c.urduName}
                            </span>
                          )}
                          <Badge variant="secondary" className="text-[10px]">
                            {c.category}
                          </Badge>
                          <Badge
                            variant={c.tenantId === null ? "default" : "success"}
                            className="text-[10px]"
                          >
                            {c.tenantId === null ? "Master Library" : "Clinic Custom"}
                          </Badge>
                          {!c.isActive && (
                            <Badge variant="warning" className="text-[10px] text-slate-600">
                              Inactive
                            </Badge>
                          )}
                        </div>
                        {c.synonyms && (
                          <p className="text-[11px] text-slate-500">Synonyms: {c.synonyms}</p>
                        )}
                      </div>
                    )}

                    {editable && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              disabled={busyId === c.id}
                              onClick={() => handleSaveComplaintEdit(c)}
                              className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold flex items-center gap-1 hover:bg-emerald-500"
                            >
                              <Check className="h-3 w-3" />
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-2.5 py-1 rounded bg-slate-200 text-slate-700 font-bold flex items-center gap-1 hover:bg-slate-300"
                            >
                              <X className="h-3 w-3" />
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(c.id);
                                setEditName(c.name);
                                setEditUrduName(c.urduName || "");
                                setEditCategory(c.category);
                                setEditSynonyms(c.synonyms || "");
                              }}
                              className="px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold flex items-center gap-1"
                            >
                              <Edit3 className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              disabled={busyId === c.id}
                              onClick={() => handleToggleComplaintActive(c)}
                              className={`px-2.5 py-1 rounded border font-semibold flex items-center gap-1 ${
                                c.isActive
                                  ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                  : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                              }`}
                            >
                              <Power className="h-3 w-3" />
                              {c.isActive ? "Deactivate" : "Activate"}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )
          ) : filteredItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No matching entries found in {cfg.label}.
            </div>
          ) : (
            filteredItems.map((item) => {
              const isEditing = editingId === item.id;
              const editable = canModifyItem(item);

              return (
                <div
                  key={item.id}
                  className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                    item.active ? "bg-white" : "bg-slate-50/80 opacity-75"
                  }`}
                >
                  {isEditing ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="px-2.5 py-1.5 rounded border border-emerald-400 text-xs font-semibold"
                      />
                      <input
                        type="text"
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="px-2.5 py-1.5 rounded border border-slate-300 text-xs"
                      />
                    </div>
                  ) : (
                    <div className="min-w-0 flex items-center gap-2.5 flex-wrap">
                      <span className="font-bold text-slate-900">{item.name}</span>
                      <Badge variant="secondary" className="text-[10px]">
                        {item.category}
                      </Badge>
                      <Badge
                        variant={item.tenantId === null ? "default" : "success"}
                        className="text-[10px]"
                      >
                        {item.tenantId === null ? "Master Library" : "Clinic Custom"}
                      </Badge>
                      {!item.active && (
                        <Badge variant="warning" className="text-[10px] text-slate-600">
                          Inactive
                        </Badge>
                      )}
                    </div>
                  )}

                  {editable && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isEditing ? (
                        <>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleSaveEdit(item)}
                            className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold flex items-center gap-1 hover:bg-emerald-500"
                          >
                            <Check className="h-3 w-3" />
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2.5 py-1 rounded bg-slate-200 text-slate-700 font-bold flex items-center gap-1 hover:bg-slate-300"
                          >
                            <X className="h-3 w-3" />
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(item.id);
                              setEditName(item.name);
                              setEditCategory(item.category);
                            }}
                            className="px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold flex items-center gap-1"
                          >
                            <Edit3 className="h-3 w-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleToggleActive(item)}
                            className={`px-2.5 py-1 rounded border font-semibold flex items-center gap-1 ${
                              item.active
                                ? "border-amber-200 text-amber-700 hover:bg-amber-50"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                            }`}
                          >
                            <Power className="h-3 w-3" />
                            {item.active ? "Deactivate" : "Activate"}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );
}
