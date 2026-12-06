"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  ExternalLink,
  GitMerge,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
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
  runQuickPrescriberDiscoveryAction,
  runUrduTranslationRepairAction,
  updateComplaintCandidateAction,
} from "@/app/actions/complaint-discovery";

type FilterKey = "NEW" | "NEEDS_REVIEW" | "AUTO_MATCHED" | "ADDED";

interface AutoMatchedGroup {
  masterId: string;
  masterName: string;
  masterUrduName: string | null;
  masterCategory: string;
  occurrences: Array<{
    id: string;
    sourceId: string;
    sourceName: string;
    pageNumber: number | null;
    englishName: string;
    originalText: string;
    matchReason: string | null;
    autoMatchedAt: Date | string | null;
  }>;
}

export function DiscoveredComplaintsPanel({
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
    autoMatchedGroups?: AutoMatchedGroup[];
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
  const [activeFilter, setActiveFilter] = useState<FilterKey>("NEW");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [isBusy, setIsBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Edit / Resolve Modal state
  const [editing, setEditing] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    englishName: "",
    proposedUrduName: "",
    englishAliases: "",
    urduAliases: "",
    transliteration: "",
    suggestedCategory: "General Symptoms",
  });

  // Merge Modal state (used from Needs Review when resolving a similar match)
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
        text: `Discovery complete: ${report.totalAnalyzed} analyzed • ${report.newCandidates} ready to add • ${report.autoMatched} auto-matched & linked • ${report.similarMatches + report.needsUrduReview} needing review.`,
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

  const handleRunUrduRepair = async () => {
    setIsBusy(true);
    setBanner(null);
    try {
      let cursor: string | null = null;
      let totalScanned = 0;
      let successfullyTranslated = 0;
      let alreadyTranslated = 0;
      let needsContextualVerification = 0;
      let failedAfterRetries = 0;
      let promotedToNew = 0;
      let masterUpdated = 0;

      // Resumable batch loop so large libraries never hit HTTP timeouts
      for (let i = 0; i < 50; i++) {
        const res = await runUrduTranslationRepairAction({ batchSize: 50, cursor });
        totalScanned += res.totalScanned;
        successfullyTranslated += res.successfullyTranslated;
        alreadyTranslated += res.alreadyTranslated;
        needsContextualVerification += res.needsContextualVerification;
        failedAfterRetries += res.failedAfterRetries;
        promotedToNew += res.promotedToNew;
        masterUpdated += res.masterUpdated;
        cursor = res.nextCursor;
        if (res.done || !cursor) break;
      }

      await reloadCandidates(activeFilter);
      router.refresh();
      setBanner({
        type: "success",
        text: `Urdu Repair complete: ${totalScanned} scanned • ${successfullyTranslated} translated (${promotedToNew} promoted to New) • ${alreadyTranslated} already translated • ${needsContextualVerification} contextual review • ${failedAfterRetries} failed • ${masterUpdated} master records updated.`,
      });
    } catch (err: any) {
      setBanner({
        type: "error",
        text: err?.message || "Urdu translation repair failed.",
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleBulkApproveClean = async () => {
    const cleanIds = data.candidates
      .filter(
        (c) =>
          c.workflowStatus === "NEW" &&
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
        text: `Added ${res.approvedCount} validated bilingual Chief Complaint(s) to the master library.`,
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
      const res = await approveComplaintCandidateAction({ candidateId: c.id });
      await reloadCandidates(activeFilter);
      router.refresh();
      const extra =
        res.autoLinkedSiblings && res.autoLinkedSiblings > 0
          ? ` (${res.autoLinkedSiblings} duplicate occurrence(s) auto-linked)`
          : "";
      setBanner({
        type: "success",
        text: `Added "${c.englishName}" (${c.proposedUrduName}) to the Master Chief Complaints Library.${extra}`,
      });
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Approval failed." });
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
        text: `Linked "${merging.englishName}" to existing master complaint and preserved source provenance.`,
      });
    } catch (err: any) {
      setBanner({ type: "error", text: err?.message || "Merge failed." });
    } finally {
      setBusyId(null);
    }
  };

  const bulkCleanCount = data.candidates.filter(
    (c) =>
      c.workflowStatus === "NEW" &&
      !c.needsUrduReview &&
      Boolean(c.proposedUrduName?.trim())
  ).length;

  const autoMatchedGroups = data.autoMatchedGroups || [];

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              Discovered Chief Complaints
            </CardTitle>
            <p className="text-xs text-slate-500 mt-0.5">
              Duplicates are auto-grouped and Urdu translations are generated automatically.
              Review new complaints below and click <strong>Approve &amp; Add</strong>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={handleRunUrduRepair}
              className="text-xs font-bold border-indigo-200 text-indigo-800 hover:bg-indigo-50"
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 mr-1.5" />
              )}
              Run Urdu Translation Repair
            </Button>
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
            {activeFilter === "NEW" && bulkCleanCount > 0 && (
              <Button
                type="button"
                size="sm"
                variant="primary"
                disabled={isBusy}
                onClick={handleBulkApproveClean}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
              >
                <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
                Approve All Ready ({bulkCleanCount})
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

          {/* Simplified Workflow Summary Tabs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              {
                id: "NEW" as FilterKey,
                label: "New Complaints",
                count: data.counts.newCount,
                sub: "Ready for Approve & Add",
                activeClass: "bg-emerald-600 text-white border-emerald-600",
                idleClass: "bg-white text-slate-700 border-slate-200 hover:bg-emerald-50/60",
              },
              {
                id: "NEEDS_REVIEW" as FilterKey,
                label: "Needs Review",
                count: data.counts.needsReviewCount,
                sub: "Uncertain match or Urdu",
                activeClass: "bg-amber-600 text-white border-amber-600",
                idleClass: "bg-white text-slate-700 border-slate-200 hover:bg-amber-50/60",
              },
              {
                id: "AUTO_MATCHED" as FilterKey,
                label: "Auto-Matched",
                count: data.counts.autoMatchedCount,
                sub: `${autoMatchedGroups.length} canonical group(s)`,
                activeClass: "bg-indigo-600 text-white border-indigo-600",
                idleClass: "bg-white text-slate-700 border-slate-200 hover:bg-indigo-50/60",
              },
              {
                id: "ADDED" as FilterKey,
                label: "Added",
                count: data.counts.addedCount,
                sub: "In Master Library",
                activeClass: "bg-slate-900 text-white border-slate-900",
                idleClass: "bg-white text-slate-700 border-slate-200 hover:bg-slate-50",
              },
            ].map((tab) => {
              const isActive = activeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleFilterChange(tab.id)}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    isActive ? tab.activeClass : tab.idleClass
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{tab.label}</span>
                    <span
                      className={`text-sm font-extrabold ${
                        isActive ? "text-white" : "text-slate-900"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </div>
                  <p
                    className={`text-[10px] mt-0.5 ${
                      isActive ? "text-white/85" : "text-slate-500"
                    }`}
                  >
                    {tab.sub}
                  </p>
                </button>
              );
            })}
          </div>

          {/* AUTO-MATCHED GROUPED VIEW (Collapsed by default, expandable per canonical complaint) */}
          {activeFilter === "AUTO_MATCHED" ? (
            autoMatchedGroups.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No auto-matched duplicate occurrences yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                {autoMatchedGroups.map((grp) => {
                  const isExpanded = Boolean(expandedGroups[grp.masterId]);
                  return (
                    <div key={grp.masterId} className="bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedGroups((prev) => ({
                            ...prev,
                            [grp.masterId]: !prev[grp.masterId],
                          }))
                        }
                        className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-sm font-bold text-slate-900">
                                {grp.masterName}
                              </span>
                              {grp.masterUrduName && (
                                <span
                                  dir="rtl"
                                  className="urdu-inline text-sm font-bold text-emerald-800"
                                >
                                  {grp.masterUrduName}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {grp.masterCategory}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Badge className="bg-indigo-50 text-indigo-800 border-indigo-200 text-[10px]">
                            AUTO-MATCHED
                          </Badge>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            <Layers className="h-3 w-3" />
                            {grp.occurrences.length} source
                            {grp.occurrences.length === 1 ? "" : "s"}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="bg-slate-50/80 border-t border-slate-100 divide-y divide-slate-100 px-4 py-2">
                          {grp.occurrences.map((occ) => (
                            <div
                              key={occ.id}
                              className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                            >
                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-slate-800">
                                    {occ.sourceName}
                                    {occ.pageNumber ? ` • p.${occ.pageNumber}` : ""}
                                  </span>
                                  <span className="text-slate-500 font-mono text-[11px]">
                                    &ldquo;{occ.originalText}&rdquo;
                                  </span>
                                </div>
                                {occ.matchReason && (
                                  <p className="text-[11px] text-slate-500">
                                    {occ.matchReason}
                                  </p>
                                )}
                              </div>
                              <Link
                                href={`/super-admin/knowledge-library/${occ.sourceId}`}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 hover:underline shrink-0"
                              >
                                <ExternalLink className="h-3 w-3" />
                                Source Page
                              </Link>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ) : data.candidates.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 space-y-2">
              <p>
                {activeFilter === "NEW"
                  ? "No new complaints waiting to be added."
                  : activeFilter === "NEEDS_REVIEW"
                  ? "No complaints currently require manual review."
                  : "No added complaints recorded yet."}
              </p>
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
                const statusBadge =
                  c.workflowStatus === "NEW"
                    ? { label: "NEW", cls: "bg-emerald-50 text-emerald-800 border-emerald-200" }
                    : c.workflowStatus === "NEEDS_REVIEW"
                    ? { label: "NEEDS REVIEW", cls: "bg-amber-50 text-amber-800 border-amber-200" }
                    : { label: "ADDED", cls: "bg-slate-100 text-slate-700 border-slate-200" };

                return (
                  <div
                    key={c.id}
                    className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded border ${statusBadge.cls}`}
                        >
                          {statusBadge.label}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-800">
                          {c.source?.name}
                          {c.pageNumber ? ` • p.${c.pageNumber}` : ""}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                          {c.suggestedCategory}
                        </span>
                        {c.workflowStatus === "NEEDS_REVIEW" && c.needsUrduReview && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                            <AlertTriangle className="h-3 w-3" />
                            Urdu Translation Needed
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
                            Urdu translation needs review
                          </span>
                        )}
                      </div>

                      {(c.reviewReason || c.matchedComplaintName) && (
                        <p className="text-[11px] text-slate-600">
                          {c.matchedComplaintName
                            ? `Possible match: "${c.matchedComplaintName}" — `
                            : ""}
                          {c.reviewReason || c.matchReason}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <Link
                        href={`/super-admin/knowledge-library/${c.sourceId}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Source
                      </Link>

                      {c.workflowStatus === "NEW" && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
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
                            className="text-xs text-slate-600"
                            title="Edit before adding"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="primary"
                            disabled={rowBusy || !c.proposedUrduName?.trim()}
                            onClick={() => handleApprove(c)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                            Approve &amp; Add
                          </Button>
                        </>
                      )}

                      {c.workflowStatus === "NEEDS_REVIEW" && (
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
                            className="text-xs font-semibold"
                          >
                            <Edit3 className="h-3.5 w-3.5 mr-1" />
                            Edit / Resolve
                          </Button>

                          {c.matchedComplaintId && (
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
                              Link to Existing
                            </Button>
                          )}

                          {Boolean(c.proposedUrduName?.trim()) && (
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

      {/* Edit / Resolve Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Edit &amp; Resolve Discovered Chief Complaint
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
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Link / Merge Confirmation Modal */}
      {merging && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Link &ldquo;{merging.englishName}&rdquo; to Existing Complaint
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
                  Confirm Link
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
