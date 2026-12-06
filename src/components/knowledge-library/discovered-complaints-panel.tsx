"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  GitMerge,
  Loader2,
  RefreshCw,
  Sparkles,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CHIEF_COMPLAINT_CATEGORIES } from "@/data/chief-complaints-library";
import {
  approveComplaintCandidateAction,
  bulkApproveComplaintCandidatesAction,
  getDiscoveredComplaintCandidates,
  mergeComplaintCandidateAction,
  rejectComplaintCandidateAction,
  runQuickPrescriberDiscoveryAction,
  updateComplaintCandidateAction,
} from "@/app/actions/complaint-discovery";

type FilterKey =
  | "ALL"
  | "NEW"
  | "DUPLICATES"
  | "SIMILAR"
  | "NEEDS_URDU"
  | "APPROVED"
  | "REJECTED";

export function DiscoveredComplaintsPanel({
  initialData,
}: {
  initialData: {
    candidates: any[];
    counts: {
      all: number;
      pending: number;
      newCandidates: number;
      existingDuplicates: number;
      similarComplaints: number;
      needsUrduReview: number;
      approved: number;
      rejected: number;
    };
    masterComplaints: Array<{
      id: string;
      name: string;
      urduName: string | null;
      category: string;
    }>;
  };
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [activeFilter, setActiveFilter] = useState<FilterKey>("ALL");
  const [isBusy, setIsBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Edit Modal state
  const [editing, setEditing] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    englishName: "",
    proposedUrduName: "",
    englishAliases: "",
    urduAliases: "",
    transliteration: "",
    suggestedCategory: "General Symptoms",
  });

  // Merge Modal state
  const [merging, setMerging] = useState<any | null>(null);
  const [mergeTargetId, setMergeTargetId] = useState("");
  const [mergeAddAlias, setMergeAddAlias] = useState(true);

  const reloadCandidates = async (filter: FilterKey = activeFilter) => {
    const next = await getDiscoveredComplaintCandidates({ filter, pageSize: 100 });
    setData(next);
  };

  const handleFilterChange = async (filter: FilterKey) => {
    setActiveFilter(filter);
    setIsBusy(true);
    try {
      await reloadCandidates(filter);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRunQuickPrescriberDiscovery = async () => {
    setIsBusy(true);
    setBanner(null);
    try {
      const report = await runQuickPrescriberDiscoveryAction();
      await reloadCandidates(activeFilter);
      router.refresh();
      setBanner({
        type: "success",
        text: `Quick Prescriber discovery complete: ${report.totalAnalyzed} analyzed • ${report.newCandidates} new candidates • ${report.exactMatches} exact & ${report.aliasMatches} alias matches • ${report.similarMatches} similar • ${report.needsUrduReview} needing Urdu review • ${report.rejectedNonComplaint} non-complaint terms skipped.`,
      });
    } catch (err: any) {
      setBanner({
        type: "error",
        text: err?.message || "Failed to run Quick Prescriber discovery.",
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleBulkApproveClean = async () => {
    const cleanIds = data.candidates
      .filter(
        (c) =>
          c.reviewStatus === "PENDING" &&
          c.matchStatus === "NEW_CANDIDATE" &&
          !c.needsUrduReview &&
          Boolean(c.proposedUrduName?.trim())
      )
      .map((c) => c.id);
    if (cleanIds.length === 0) return;

    setIsBusy(true);
    setBanner(null);
    try {
      const res = await bulkApproveComplaintCandidatesAction(cleanIds);
      await reloadCandidates(activeFilter);
      router.refresh();
      setBanner({
        type: "success",
        text: `Bulk approved ${res.approvedCount} validated bilingual Chief Complaint(s) into the master library.`,
      });
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Bulk approval failed." });
    } finally {
      setIsBusy(false);
    }
  };

  const handleApprove = async (c: any) => {
    setBusyId(c.id);
    setBanner(null);
    try {
      await approveComplaintCandidateAction({ candidateId: c.id });
      await reloadCandidates(activeFilter);
      router.refresh();
      setBanner({
        type: "success",
        text: `Approved "${c.englishName}" (${c.proposedUrduName}) into the Master Chief Complaints Library.`,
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
      await rejectComplaintCandidateAction({ candidateId: c.id });
      await reloadCandidates(activeFilter);
      router.refresh();
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Rejection failed." });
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
      await updateComplaintCandidateAction({
        candidateId: editing.id,
        ...editForm,
      });
      setEditing(null);
      await reloadCandidates(activeFilter);
      router.refresh();
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Failed to update candidate." });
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
      await mergeComplaintCandidateAction({
        candidateId: merging.id,
        targetComplaintId: mergeTargetId,
        addAsAlias: mergeAddAlias,
      });
      setMerging(null);
      await reloadCandidates(activeFilter);
      router.refresh();
      setBanner({
        type: "success",
        text: `Merged "${merging.englishName}" and recorded source traceability.`,
      });
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Merge failed." });
    } finally {
      setBusyId(null);
    }
  };

  const bulkCleanCount = data.candidates.filter(
    (c) =>
      c.reviewStatus === "PENDING" &&
      c.matchStatus === "NEW_CANDIDATE" &&
      !c.needsUrduReview &&
      Boolean(c.proposedUrduName?.trim())
  ).length;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              Discovered Chief Complaints Review Center
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Review patient-facing complaints extracted from Quick Prescriber &amp; uploaded
              books before adding them to the bilingual Master Chief Complaints Library.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={handleRunQuickPrescriberDiscovery}
              className="text-xs font-bold border-emerald-200 text-emerald-800 hover:bg-emerald-50"
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              )}
              Run Quick Prescriber Discovery
            </Button>
            {bulkCleanCount > 0 && (
              <Button
                type="button"
                size="sm"
                variant="primary"
                disabled={isBusy}
                onClick={handleBulkApproveClean}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                Bulk Approve Validated ({bulkCleanCount})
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

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "ALL", label: `All Candidates (${data.counts.all})` },
              { id: "NEW", label: `New Complaints (${data.counts.newCandidates})` },
              { id: "DUPLICATES", label: `Existing Duplicates (${data.counts.existingDuplicates})` },
              { id: "SIMILAR", label: `Similar Complaints (${data.counts.similarComplaints})` },
              { id: "NEEDS_URDU", label: `Needs Urdu Review (${data.counts.needsUrduReview})` },
              { id: "APPROVED", label: `Approved (${data.counts.approved})` },
              { id: "REJECTED", label: `Rejected (${data.counts.rejected})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFilterChange(f.id as FilterKey)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  activeFilter === f.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Candidates List */}
          {data.candidates.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 space-y-2">
              <p>No complaint candidates found for this filter.</p>
              {data.counts.all === 0 && (
                <p>
                  Click <strong>Run Quick Prescriber Discovery</strong> above or upload a
                  Knowledge Library book to discover new Chief Complaints.
                </p>
              )}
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
                        <Badge
                          variant={
                            c.matchStatus === "NEW_CANDIDATE"
                              ? "primary"
                              : c.matchStatus === "EXACT_EXISTING" ||
                                c.matchStatus === "ALIAS_EXISTING"
                              ? "default"
                              : "default"
                          }
                          className="text-[10px]"
                        >
                          {c.matchStatus}
                        </Badge>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {c.reviewStatus}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-800">
                          {c.source?.name}
                          {c.pageNumber ? ` • p.${c.pageNumber}` : ""}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold">
                          {c.suggestedCategory}
                        </span>
                        {c.needsUrduReview && c.reviewStatus === "PENDING" && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                            <AlertTriangle className="h-3 w-3" />
                            Needs Urdu Review
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <h3 className="text-sm font-bold text-slate-900">{c.englishName}</h3>
                        {c.proposedUrduName ? (
                          <span
                            dir="rtl"
                            className="urdu-inline text-sm font-bold text-emerald-800"
                          >
                            {c.proposedUrduName}
                          </span>
                        ) : (
                          <span className="text-[11px] italic text-amber-700">
                            Urdu translation pending review
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-slate-500">
                        Original: <span className="font-mono">{c.originalText}</span>
                        {c.matchReason ? ` — ${c.matchReason}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <Link
                        href={`/super-admin/knowledge-library/${c.sourceId}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Source Page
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
                                englishAliases: c.englishAliases || "",
                                urduAliases: c.urduAliases || "",
                                transliteration: c.transliteration || "",
                                suggestedCategory: c.suggestedCategory || "General Symptoms",
                              });
                            }}
                            className="text-xs"
                          >
                            <Edit3 className="h-3.5 w-3.5 mr-1" />
                            Edit
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={rowBusy}
                            onClick={() => {
                              setMerging(c);
                              setMergeTargetId(
                                c.matchedComplaintId ||
                                  data.masterComplaints[0]?.id ||
                                  ""
                              );
                              setMergeAddAlias(true);
                            }}
                            className="text-xs text-indigo-700 border-indigo-200"
                          >
                            <GitMerge className="h-3.5 w-3.5 mr-1" />
                            Merge
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            disabled={rowBusy || !c.proposedUrduName?.trim()}
                            title={
                              !c.proposedUrduName?.trim()
                                ? "Add verified Urdu translation via Edit before approving"
                                : "Approve and add to Master Chief Complaints Library"
                            }
                            onClick={() => handleApprove(c)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                            Approve &amp; Add
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={rowBusy}
                            onClick={() => handleReject(c)}
                            className="text-xs text-rose-600 hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5 mr-1" />
                            Reject
                          </Button>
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

      {/* Edit Candidate Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Edit Discovered Chief Complaint
            </h3>
            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">English Name *</label>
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
                  Urdu Name (اردو نام) *
                </label>
                <input
                  dir="rtl"
                  value={editForm.proposedUrduName}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, proposedUrduName: e.target.value }))
                  }
                  placeholder="مثال: سر درد"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg urdu-inline"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Category *</label>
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
                    Transliteration
                  </label>
                  <input
                    value={editForm.transliteration}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, transliteration: e.target.value }))
                    }
                    placeholder="e.g. sar dard"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    English Aliases
                  </label>
                  <input
                    value={editForm.englishAliases}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, englishAliases: e.target.value }))
                    }
                    placeholder="comma-separated"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Urdu Aliases</label>
                  <input
                    dir="rtl"
                    value={editForm.urduAliases}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, urduAliases: e.target.value }))
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg urdu-inline"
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
                  Save Candidate
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Merge Confirmation Modal */}
      {merging && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Merge &ldquo;{merging.englishName}&rdquo; with Existing Complaint
            </h3>
            <form onSubmit={handleConfirmMerge} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Target Master Complaint
                </label>
                <select
                  value={mergeTargetId}
                  onChange={(e) => setMergeTargetId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {data.masterComplaints.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.urduName ? `(${m.urduName})` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={mergeAddAlias}
                  onChange={(e) => setMergeAddAlias(e.target.checked)}
                />
                Add &ldquo;{merging.englishName}&rdquo; as a searchable alias on the target
                complaint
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
