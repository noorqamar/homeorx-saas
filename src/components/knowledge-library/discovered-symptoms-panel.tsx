"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  CheckCircle2,
  Edit3,
  ExternalLink,
  GitMerge,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CHIEF_COMPLAINT_CATEGORIES } from "@/data/chief-complaints-library";
import {
  approveSymptomCandidateAction,
  bulkApproveSymptomCandidatesAction,
  getDiscoveredClinicalSymptoms,
  mergeSymptomCandidateAction,
  rejectSymptomCandidateAction,
  runQuickPrescriberSymptomDiscoveryAction,
  updateSymptomCandidateAction,
} from "@/app/actions/clinical-symptoms";

type FilterKey = "NEW" | "NEEDS_REVIEW" | "AUTO_MATCHED" | "ADDED";

export function DiscoveredSymptomsPanel({
  initialData,
}: {
  initialData: {
    candidates: any[];
    counts: {
      all: number;
      newCount: number;
      needsReviewCount: number;
      autoMatchedCount: number;
      addedCount: number;
    };
    masterSymptoms: Array<{
      id: string;
      englishName: string;
      urduName: string;
      category: string;
    }>;
    masterComplaints: Array<{
      id: string;
      name: string;
      urduName: string | null;
    }>;
  };
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [activeFilter, setActiveFilter] = useState<FilterKey>("NEW");
  const [isBusy, setIsBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [editing, setEditing] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    englishName: "",
    proposedUrduName: "",
    linkedComplaintId: "",
    suggestedCategory: "General Symptoms",
    location: "",
    sensation: "",
    aggravatingFactors: "",
    amelioratingFactors: "",
    concomitantSymptoms: "",
    timeConditions: "",
    englishAliases: "",
    urduAliases: "",
  });

  const [merging, setMerging] = useState<any | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState("");
  const [mergeAddAlias, setMergeAddAlias] = useState(true);

  const reload = async (filter: FilterKey = activeFilter) => {
    const next = await getDiscoveredClinicalSymptoms({ filter, pageSize: 100 });
    setData(next);
  };

  const handleFilterChange = async (filter: FilterKey) => {
    setActiveFilter(filter);
    setIsBusy(true);
    try {
      await reload(filter);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRunQpSymptomDiscovery = async () => {
    setIsBusy(true);
    setBanner(null);
    try {
      const rep = await runQuickPrescriberSymptomDiscoveryAction();
      await reload(activeFilter);
      router.refresh();
      setBanner({
        type: "success",
        text: `Quick Prescriber Symptom Discovery: ${rep.totalEntriesAnalyzed} entries analyzed • ${rep.newClinicalSymptomCandidates} new clinical symptom(s) • ${rep.existingSymptomMatches} auto-matched • ${rep.ambiguousCandidates} needing review • ${rep.nonSymptomOrInstructionCount} concise complaints/non-symptoms skipped.`,
      });
    } catch (err: any) {
      setBanner({
        type: "error",
        text: err?.message || "Symptom discovery failed.",
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleBulkApprove = async () => {
    const ids = data.candidates
      .filter((c) => c.workflowStatus === "NEW" && !c.needsUrduReview)
      .map((c) => c.id);
    if (ids.length === 0) return;

    setIsBusy(true);
    setBanner(null);
    try {
      const res = await bulkApproveSymptomCandidatesAction(ids);
      await reload(activeFilter);
      router.refresh();
      setBanner({
        type: "success",
        text: `Approved ${res.approvedCount} validated Clinical Symptom(s) into the Clinical Symptoms Library.`,
      });
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Bulk approve failed." });
    } finally {
      setIsBusy(false);
    }
  };

  const handleApprove = async (c: any) => {
    setBusyId(c.id);
    setBanner(null);
    try {
      await approveSymptomCandidateAction({ candidateId: c.id });
      await reload(activeFilter);
      router.refresh();
      setBanner({
        type: "success",
        text: `Added "${c.englishName}" (${c.proposedUrduName}) to Clinical Symptoms Library.`,
      });
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Approval failed." });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (c: any) => {
    setBusyId(c.id);
    setBanner(null);
    try {
      await rejectSymptomCandidateAction({ candidateId: c.id });
      await reload(activeFilter);
      router.refresh();
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Reject failed." });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusyId(editing.id);
    setBanner(null);
    try {
      await updateSymptomCandidateAction({
        candidateId: editing.id,
        ...editForm,
        linkedComplaintId: editForm.linkedComplaintId || null,
      });
      setEditing(null);
      await reload(activeFilter);
      router.refresh();
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Update failed." });
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmMerge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!merging || !mergeTargetId) return;
    setBusyId(merging.id);
    setBanner(null);
    try {
      await mergeSymptomCandidateAction({
        candidateId: merging.id,
        targetSymptomId: mergeTargetId,
        addAsAlias: mergeAddAlias,
      });
      setMerging(null);
      await reload(activeFilter);
      router.refresh();
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Merge failed." });
    } finally {
      setBusyId(null);
    }
  };

  const readyCount = data.candidates.filter(
    (c) => c.workflowStatus === "NEW" && !c.needsUrduReview
  ).length;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-600" />
              Discovered Clinical Symptoms
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Detailed clinical symptoms, modalities, and concomitants extracted from
              Knowledge Library sources. Separate from Chief Complaints.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={handleRunQpSymptomDiscovery}
              className="text-xs font-bold border-indigo-200 text-indigo-800 hover:bg-indigo-50"
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              )}
              Run Quick Prescriber Symptom Discovery
            </Button>
            {activeFilter === "NEW" && readyCount > 0 && (
              <Button
                type="button"
                size="sm"
                variant="primary"
                disabled={isBusy}
                onClick={handleBulkApprove}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                Approve All Ready ({readyCount})
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {banner && (
            <div
              className={`p-3 rounded-xl border text-xs font-medium ${
                banner.type === "error"
                  ? "bg-rose-50 border-rose-200 text-rose-700"
                  : "bg-emerald-50 border-emerald-200 text-emerald-800"
              }`}
            >
              {banner.text}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: "NEW" as FilterKey, label: "New Symptoms", count: data.counts.newCount },
              { id: "NEEDS_REVIEW" as FilterKey, label: "Needs Review", count: data.counts.needsReviewCount },
              { id: "AUTO_MATCHED" as FilterKey, label: "Auto-Matched", count: data.counts.autoMatchedCount },
              { id: "ADDED" as FilterKey, label: "Added", count: data.counts.addedCount },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleFilterChange(t.id)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  activeFilter === t.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{t.label}</span>
                  <span className="text-sm font-extrabold">{t.count}</span>
                </div>
              </button>
            ))}
          </div>

          {data.candidates.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No clinical symptom candidates found in this view.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
              {data.candidates.map((c) => {
                const rowBusy = busyId === c.id;
                return (
                  <div
                    key={c.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200">
                          {c.source?.name}
                          {c.edition ? ` (${c.edition})` : ""}
                          {c.pageNumber ? ` • p.${c.pageNumber}` : ""}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                          {c.suggestedCategory}
                        </span>
                        {c.linkedComplaintName && (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold">
                            Complaint: {c.linkedComplaintName}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <h3 className="text-sm font-bold text-slate-900">{c.englishName}</h3>
                        <span
                          dir="rtl"
                          className="urdu-inline text-sm font-bold text-emerald-800"
                        >
                          {c.proposedUrduName}
                        </span>
                      </div>

                      {(c.modalities || c.concomitantSymptoms || c.location) && (
                        <p className="text-[11px] text-slate-600">
                          {[
                            c.location ? `Location: ${c.location}` : "",
                            c.modalities || "",
                            c.concomitantSymptoms
                              ? `Concomitant: ${c.concomitantSymptoms}`
                              : "",
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </p>
                      )}

                      <p className="text-[11px] text-slate-400">
                        Original: <span className="font-mono">{c.originalText}</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <Link
                        href={`/super-admin/knowledge-library/${c.sourceId}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Source
                      </Link>

                      {c.reviewStatus === "PENDING" && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={rowBusy}
                            onClick={() => {
                              setEditing(c);
                              setEditForm({
                                englishName: c.englishName || "",
                                proposedUrduName: c.proposedUrduName || "",
                                linkedComplaintId: c.linkedComplaintId || "",
                                suggestedCategory: c.suggestedCategory || "General Symptoms",
                                location: c.location || "",
                                sensation: c.sensation || "",
                                aggravatingFactors: c.aggravatingFactors || "",
                                amelioratingFactors: c.amelioratingFactors || "",
                                concomitantSymptoms: c.concomitantSymptoms || "",
                                timeConditions: c.timeConditions || "",
                                englishAliases: c.englishAliases || "",
                                urduAliases: c.urduAliases || "",
                              });
                            }}
                            className="text-xs"
                          >
                            <Edit3 className="h-3.5 w-3.5 mr-1" />
                            Edit
                          </Button>

                          {data.masterSymptoms.length > 0 && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={rowBusy}
                              onClick={() => {
                                setMerging(c);
                                setMergeTargetId(
                                  c.matchedSymptomId || data.masterSymptoms[0]?.id || ""
                                );
                                setMergeAddAlias(true);
                              }}
                              className="text-xs text-indigo-700 border-indigo-200"
                            >
                              <GitMerge className="h-3.5 w-3.5 mr-1" />
                              Merge
                            </Button>
                          )}

                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            disabled={rowBusy}
                            onClick={() => handleApprove(c)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                            Approve &amp; Add
                          </Button>

                          {c.workflowStatus === "NEEDS_REVIEW" && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              disabled={rowBusy}
                              onClick={() => handleReject(c)}
                              className="text-xs text-rose-600"
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" />
                              Reject
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-sm font-bold text-slate-900">
              Edit Clinical Symptom Candidate
            </h3>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">English Symptom *</label>
                <input
                  required
                  value={editForm.englishName}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, englishName: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Urdu Symptom (اردو علامت) *
                </label>
                <input
                  required
                  dir="rtl"
                  value={editForm.proposedUrduName}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, proposedUrduName: e.target.value }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg urdu-inline"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={editForm.suggestedCategory}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, suggestedCategory: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {CHIEF_COMPLAINT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Linked Chief Complaint
                  </label>
                  <select
                    value={editForm.linkedComplaintId}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, linkedComplaintId: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Independent (No Parent Complaint)</option>
                    {data.masterComplaints.map((mc) => (
                      <option key={mc.id} value={mc.id}>
                        {mc.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Aggravating</label>
                  <input
                    value={editForm.aggravatingFactors}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, aggravatingFactors: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ameliorating</label>
                  <input
                    value={editForm.amelioratingFactors}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, amelioratingFactors: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={busyId === editing.id}
                  className="bg-emerald-600 text-white font-bold"
                >
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {merging && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Merge &ldquo;{merging.englishName}&rdquo; with Existing Symptom
            </h3>
            <form onSubmit={handleConfirmMerge} className="space-y-3 text-xs">
              <select
                value={mergeTargetId}
                onChange={(e) => setMergeTargetId(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
              >
                {data.masterSymptoms.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.englishName} ({s.urduName})
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={mergeAddAlias}
                  onChange={(e) => setMergeAddAlias(e.target.checked)}
                />
                Add as searchable alias
              </label>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <Button type="button" size="sm" variant="ghost" onClick={() => setMerging(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={busyId === merging.id || !mergeTargetId}
                  className="bg-indigo-600 text-white font-bold"
                >
                  Confirm Merge
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
