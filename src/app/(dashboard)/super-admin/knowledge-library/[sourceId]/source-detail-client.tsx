"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Upload,
  CheckCircle2,
  XCircle,
  Edit3,
  RefreshCw,
  FileText,
  Archive,
  GitCompare,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Eye,
  Trash2,
  ArchiveRestore,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  bulkApproveCleanEntries,
  compareKnowledgeVersionsAction,
  publishKnowledgeSource,
  reprocessKnowledgeDocumentStagingAction,
  reprocessKnowledgePage,
  reviewKnowledgeEntry,
  rollbackKnowledgeSourceVersion,
  unpublishKnowledgeSource,
  updateKnowledgeSourceCopyright,
} from "@/app/actions/knowledge-library";
import { isProtectedKnowledgeSource } from "@/lib/knowledge-constants";
import { DeleteKnowledgeSourceModal } from "@/components/knowledge-library/delete-source-modal";

export function SourceDetailClient({ initialSource }: { initialSource: any }) {
  const router = useRouter();
  const [source, setSource] = useState(initialSource);

  useEffect(() => {
    setSource(initialSource);
  }, [initialSource]);
  const [activeTab, setActiveTab] = useState<"REVIEW" | "UPLOAD" | "PAGES" | "VERSIONS" | "AUDIT">(
    "REVIEW"
  );
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [isBusy, setIsBusy] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const protectedSource = isProtectedKnowledgeSource(source);

  // Upload state
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadEdition, setUploadEdition] = useState(source.edition || "");
  const [changeSummary, setChangeSummary] = useState("");
  const [maxSizeMb, setMaxSizeMb] = useState(50);
  const [maxPages, setMaxPages] = useState(500);
  const [uploadStage, setUploadStage] = useState<string | null>(null);
  const [uploadPercent, setUploadPercent] = useState<number>(0);

  // Entry edit state
  const [editingEntry, setEditingEntry] = useState<any | null>(null);
  const [editSymptom, setEditSymptom] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editOriginalText, setEditOriginalText] = useState("");
  const [editReviewNotes, setEditReviewNotes] = useState("");
  const [editRemedies, setEditRemedies] = useState<any[]>([]);

  // Page OCR / Reprocess state
  const [ocrDrafts, setOcrDrafts] = useState<Record<string, string>>({});

  // Version comparison state
  const [compareA, setCompareA] = useState(source.versions?.[1]?.id || "");
  const [compareB, setCompareB] = useState(source.versions?.[0]?.id || "");
  const [diffResult, setDiffResult] = useState<any | null>(null);

  const latestVersionId = source.activeVersionId || source.versions?.[0]?.id || "";

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setStatusMsg({ type: "error", text: "Please select a PDF, DOCX, or TXT file." });
      return;
    }

    const effectiveMaxMb = Math.min(Math.max(Number(maxSizeMb) || 50, 1), 50);
    const maxBytes = effectiveMaxMb * 1024 * 1024;
    setUploadStage("Validating document...");
    setUploadPercent(0);
    setStatusMsg(null);

    if (uploadFile.size <= 0) {
      setUploadStage(null);
      setStatusMsg({ type: "error", text: "Uploaded file is empty." });
      return;
    }

    if (uploadFile.size > maxBytes) {
      setUploadStage(null);
      setStatusMsg({
        type: "error",
        text: `File exceeds the maximum allowed size of ${effectiveMaxMb} MB.`,
      });
      return;
    }

    setIsBusy(true);
    try {
      const fd = new FormData();
      fd.append("sourceId", source.id);
      fd.append("edition", uploadEdition);
      fd.append("changeSummary", changeSummary);
      fd.append("maxSizeMb", String(effectiveMaxMb));
      fd.append("maxPages", String(maxPages));
      fd.append("file", uploadFile);

      setUploadStage("Uploading document...");
      const data = await new Promise<any>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/admin/knowledge-library/upload");
        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable && evt.total > 0) {
            const pct = Math.min(100, Math.round((evt.loaded / evt.total) * 100));
            setUploadPercent(pct);
            if (pct >= 100) {
              setUploadStage("Saving document & extracting pages...");
            } else {
              setUploadStage(`Uploading document (${pct}%)...`);
            }
          }
        };
        xhr.onload = () => {
          setUploadStage("Processing document...");
          try {
            const parsed = JSON.parse(xhr.responseText || "{}");
            if (xhr.status >= 200 && xhr.status < 300 && parsed.success) {
              resolve(parsed);
            } else {
              const stagePrefix = parsed?.stage ? `[${parsed.stage}] ` : "";
              const codeSuffix = parsed?.code ? ` (${parsed.code})` : "";
              reject(new Error(`${stagePrefix}${parsed?.error || "Document upload failed."}${codeSuffix}`));
            }
          } catch {
            reject(new Error(`Server returned invalid response (HTTP ${xhr.status}).`));
          }
        };
        xhr.onerror = () => {
          reject(new Error("Network error while uploading document. Please check your connection and retry."));
        };
        xhr.send(fd);
      });

      setUploadStage("Completed");
      setUploadPercent(100);
      setStatusMsg({
        type: "success",
        text: `Version v${data.versionNumber} extracted (${data.job?.importedEntries || 0} entries, ${data.job?.duplicateEntries || 0} potential duplicates).${data.duplicateWarning ? ` Warning: ${data.duplicateWarning}` : ""}`,
      });
      setUploadFile(null);
      setActiveTab("REVIEW");
      router.refresh();
    } catch (err: any) {
      setUploadStage(null);
      setStatusMsg({ type: "error", text: err?.message || "Document upload failed." });
    } finally {
      setIsBusy(false);
    }
  };

  const handleEntryAction = async (entryId: string, action: "APPROVE" | "REJECT") => {
    setIsBusy(true);
    setStatusMsg(null);
    try {
      await reviewKnowledgeEntry(entryId, action);
      setStatusMsg({ type: "success", text: `Entry ${action.toLowerCase()}d.` });
      router.refresh();
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err?.message || "Action failed." });
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingEntry) return;
    setIsBusy(true);
    setStatusMsg(null);
    try {
      await reviewKnowledgeEntry(editingEntry.id, "EDIT", {
        symptom: editSymptom,
        categoryName: editCategory,
        originalText: editOriginalText,
        reviewNotes: editReviewNotes,
        remedyUpdates: editRemedies.map((r) => ({
          entryRemedyId: r.id,
          remedyName: r.remedyName,
          potency: r.potency,
          relationshipType: r.relationshipType,
          administrationNotes: r.administrationNotes,
        })),
      });
      setEditingEntry(null);
      setStatusMsg({ type: "success", text: "Entry updated." });
      router.refresh();
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err?.message || "Failed to update entry." });
    } finally {
      setIsBusy(false);
    }
  };

  const handleBulkApprove = async () => {
    if (!latestVersionId) return;
    setIsBusy(true);
    setStatusMsg(null);
    try {
      const res = await bulkApproveCleanEntries(source.id, latestVersionId);
      setStatusMsg({
        type: "success",
        text: `Approved ${res.approvedCount} verified entries (entries flagged for manual review were preserved for inspection).`,
      });
      router.refresh();
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err?.message || "Bulk approve failed." });
    } finally {
      setIsBusy(false);
    }
  };

  const handlePublish = async (versionId: string) => {
    setIsBusy(true);
    setStatusMsg(null);
    try {
      await publishKnowledgeSource(source.id, versionId);
      setStatusMsg({ type: "success", text: "Source published to doctor workspaces." });
      router.refresh();
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err?.message || "Publish failed." });
    } finally {
      setIsBusy(false);
    }
  };

  const handleCompareVersions = async () => {
    if (!compareA || !compareB) return;
    setIsBusy(true);
    try {
      const res = await compareKnowledgeVersionsAction(compareA, compareB);
      setDiffResult(res);
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err?.message || "Comparison failed." });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <Link
            href="/super-admin/knowledge-library"
            className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5 mr-1" />
            Back to Knowledge Library
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold text-slate-900">{source.name}</h1>
            <Badge variant={source.status === "PUBLISHED" ? "primary" : "default"}>
              {source.status}
            </Badge>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              {source.sourceType}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Title: {source.title} {source.edition ? `• ${source.edition}` : ""} • Copyright:{" "}
            {source.copyrightStatus} ({source.copyrightDeclared ? "Declared" : "Not Declared"})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!source.copyrightDeclared && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={async () => {
                await updateKnowledgeSourceCopyright(
                  source.id,
                  "PERMISSION_OBTAINED",
                  true
                );
                router.refresh();
              }}
              className="text-xs border-amber-300 text-amber-800"
            >
              <ShieldCheck className="h-3.5 w-3.5 mr-1" />
              Declare Copyright Permission
            </Button>
          )}
          {source.status !== "PUBLISHED" && latestVersionId && (
            <Button
              type="button"
              size="sm"
              variant="primary"
              disabled={isBusy}
              onClick={() => handlePublish(latestVersionId)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />
              Publish Source
            </Button>
          )}
          {latestVersionId && source.status !== "ARCHIVED" && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={async () => {
                setIsBusy(true);
                setStatusMsg(null);
                try {
                  const res = await reprocessKnowledgeDocumentStagingAction(source.id, latestVersionId);
                  setStatusMsg({
                    type: "success",
                    text: `Staging reprocessed (${res.job.totalPages} pages, ${res.job.importedEntries} structured candidates). Existing clinical repositories unchanged.`,
                  });
                  router.refresh();
                } catch (err: any) {
                  setStatusMsg({
                    type: "error",
                    text: err?.message || "Failed to reprocess document in staging.",
                  });
                } finally {
                  setIsBusy(false);
                }
              }}
              className="text-xs text-indigo-700 border-indigo-200"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Reprocess Extraction (Staging)
            </Button>
          )}
          {source.status === "PUBLISHED" && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={async () => {
                setIsBusy(true);
                setStatusMsg(null);
                try {
                  await unpublishKnowledgeSource(source.id);
                  setSource((prev: any) => ({ ...prev, status: "DRAFT" }));
                  setStatusMsg({ type: "success", text: "Knowledge source unpublished." });
                  router.refresh();
                } catch (err: any) {
                  setStatusMsg({
                    type: "error",
                    text: err?.message || "Failed to unpublish knowledge source.",
                  });
                } finally {
                  setIsBusy(false);
                }
              }}
              className="text-xs"
            >
              Unpublish
            </Button>
          )}
          {source.status !== "ARCHIVED" ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={isBusy}
              onClick={async () => {
                setIsBusy(true);
                setStatusMsg(null);
                try {
                  const res = await fetch(
                    `/api/admin/knowledge-library/sources/${encodeURIComponent(source.id)}/status`,
                    {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "ARCHIVE" }),
                    }
                  );
                  const data = await res.json();
                  if (!res.ok || !data?.success) {
                    setStatusMsg({
                      type: "error",
                      text: data?.error || "Failed to archive knowledge source.",
                    });
                    return;
                  }
                  setSource((prev: any) => ({ ...prev, status: data.status || "ARCHIVED" }));
                  setStatusMsg({
                    type: "success",
                    text: "Knowledge source archived.",
                  });
                  router.refresh();
                } catch (err: any) {
                  setStatusMsg({
                    type: "error",
                    text: err?.message || "Failed to archive knowledge source.",
                  });
                } finally {
                  setIsBusy(false);
                }
              }}
              className="text-xs text-slate-600"
            >
              <Archive className="h-3.5 w-3.5 mr-1" />
              Archive
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={async () => {
                setIsBusy(true);
                setStatusMsg(null);
                try {
                  const res = await fetch(
                    `/api/admin/knowledge-library/sources/${encodeURIComponent(source.id)}/status`,
                    {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "UNARCHIVE" }),
                    }
                  );
                  const data = await res.json();
                  if (!res.ok || !data?.success) {
                    setStatusMsg({
                      type: "error",
                      text: data?.error || "Failed to unarchive knowledge source.",
                    });
                    return;
                  }
                  setSource((prev: any) => ({ ...prev, status: data.status }));
                  setStatusMsg({
                    type: "success",
                    text: `Knowledge source unarchived (${data.status}). You can now upload documents.`,
                  });
                  router.refresh();
                } catch (err: any) {
                  setStatusMsg({
                    type: "error",
                    text: err?.message || "Failed to unarchive knowledge source.",
                  });
                } finally {
                  setIsBusy(false);
                }
              }}
              className="text-xs text-indigo-700 border-indigo-200"
            >
              <ArchiveRestore className="h-3.5 w-3.5 mr-1" />
              Unarchive
            </Button>
          )}
          {protectedSource ? (
            <span
              title="Protected core clinical source cannot be permanently deleted"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Protected Source
            </span>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isBusy}
              onClick={() => setShowDeleteModal(true)}
              className="text-xs text-rose-600 border-rose-200 hover:bg-rose-50 font-bold"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1" />
              Delete Source
            </Button>
          )}
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-medium ${
            statusMsg.type === "error"
              ? "bg-rose-50 border-rose-200 text-rose-700"
              : "bg-emerald-50 border-emerald-200 text-emerald-800"
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        {[
          { id: "REVIEW", label: `Extraction Review (${source.entries?.length || 0})` },
          { id: "UPLOAD", label: "Upload Document / New Edition" },
          { id: "PAGES", label: `Document Pages & OCR (${source.documents?.[0]?.pages?.length || 0})` },
          { id: "VERSIONS", label: `Versions & Diff (${source.versions?.length || 0})` },
          { id: "AUDIT", label: `Audit Logs (${source.auditLogs?.length || 0})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as any)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              activeTab === t.id
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: EXTRACTION REVIEW CENTER */}
      {activeTab === "REVIEW" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Review extracted symptoms, remedies, potencies, and potential duplicates before publishing.
            </p>
            <div className="flex items-center gap-2">
              {source.documents?.[0]?.id && (
                <a
                  href={`/api/admin/knowledge-library/documents/${source.documents[0].id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View Original PDF
                </a>
              )}
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={isBusy}
                onClick={handleBulkApprove}
                className="text-xs font-bold border-emerald-300 text-emerald-700"
              >
                Bulk Approve Verified Entries
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            {(source.entries || []).map((entry: any) => (
              <Card key={entry.id} className="border-slate-200">
                <CardContent className="p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={entry.verificationStatus === "APPROVED" ? "primary" : "default"}
                          className="text-[10px]"
                        >
                          {entry.verificationStatus}
                        </Badge>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {entry.categoryName} • Page {entry.sourcePage}
                        </span>
                        {entry.needsManualReview && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Manual Review Required
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{entry.symptom}</h3>
                      <p className="text-slate-500 flex items-start gap-1">
                        <FileText className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span>{entry.originalText}</span>
                      </p>
                      {entry.reviewNotes && (() => {
                        let parsedMeta: any = null;
                        if (entry.reviewNotes.startsWith("{")) {
                          try {
                            parsedMeta = JSON.parse(entry.reviewNotes);
                          } catch {
                            parsedMeta = null;
                          }
                        }
                        if (!parsedMeta) {
                          return <p className="text-amber-700 font-medium">{entry.reviewNotes}</p>;
                        }
                        return (
                          <div className="mt-1.5 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/80 p-2 text-[11px]">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {parsedMeta.existingMatchClassification && (
                                <span
                                  className={`px-2 py-0.5 rounded font-semibold ${
                                    parsedMeta.existingMatchClassification === "EXACT_EXISTING_MATCH"
                                      ? "bg-emerald-100 text-emerald-800"
                                      : parsedMeta.existingMatchClassification === "POSSIBLE_VARIANT"
                                        ? "bg-amber-100 text-amber-800"
                                        : "bg-indigo-100 text-indigo-800"
                                  }`}
                                >
                                  {parsedMeta.existingMatchClassification}
                                  {parsedMeta.matchedRecordName ? `: ${parsedMeta.matchedRecordName}` : ""}
                                </span>
                              )}
                              {typeof parsedMeta.confidence === "number" && (
                                <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                                  Confidence: {Math.round(parsedMeta.confidence * 100)}%
                                </span>
                              )}
                              {parsedMeta.frequencyDose && (
                                <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-800">
                                  Dose/Freq: {parsedMeta.frequencyDose}
                                </span>
                              )}
                            </div>
                            {Array.isArray(parsedMeta.aggravatingFactors) &&
                              parsedMeta.aggravatingFactors.length > 0 && (
                                <div className="flex flex-wrap gap-1 items-center">
                                  <span className="font-bold text-rose-700">Aggravating:</span>
                                  {parsedMeta.aggravatingFactors.map((a: string, i: number) => (
                                    <span key={i} className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200">
                                      {a}
                                    </span>
                                  ))}
                                </div>
                              )}
                            {Array.isArray(parsedMeta.relievingFactors) &&
                              parsedMeta.relievingFactors.length > 0 && (
                                <div className="flex flex-wrap gap-1 items-center">
                                  <span className="font-bold text-emerald-700">Relieving:</span>
                                  {parsedMeta.relievingFactors.map((r: string, i: number) => (
                                    <span key={i} className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                                      {r}
                                    </span>
                                  ))}
                                </div>
                              )}
                            {Array.isArray(parsedMeta.timeModalities) &&
                              parsedMeta.timeModalities.length > 0 && (
                                <div className="flex flex-wrap gap-1 items-center">
                                  <span className="font-bold text-violet-700">Time:</span>
                                  {parsedMeta.timeModalities.map((t: string, i: number) => (
                                    <span key={i} className="px-1.5 py-0.5 rounded bg-violet-50 text-violet-800 border border-violet-200">
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              )}
                            {Array.isArray(parsedMeta.warnings) && parsedMeta.warnings.length > 0 && (
                              <p className="text-amber-700 font-medium">
                                {parsedMeta.warnings.join(" ")}
                              </p>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingEntry(entry);
                          setEditSymptom(entry.symptom);
                          setEditCategory(entry.categoryName);
                          setEditOriginalText(entry.originalText);
                          setEditReviewNotes(entry.reviewNotes || "");
                          setEditRemedies(
                            (entry.remedies || []).map((r: any) => ({
                              id: r.id,
                              remedyName: r.remedy?.originalName || "",
                              potency: r.potency || "",
                              relationshipType: r.relationshipType || "single",
                              administrationNotes: r.administrationNotes || "",
                            }))
                          );
                        }}
                        className="h-7 px-2 text-[11px]"
                      >
                        <Edit3 className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      {entry.verificationStatus !== "APPROVED" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          disabled={isBusy}
                          onClick={() => handleEntryAction(entry.id, "APPROVE")}
                          className="h-7 px-2.5 text-[11px] bg-emerald-600 text-white"
                        >
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Approve
                        </Button>
                      )}
                      {entry.verificationStatus !== "REJECTED" && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={isBusy}
                          onClick={() => handleEntryAction(entry.id, "REJECT")}
                          className="h-7 px-2 text-[11px] text-rose-600"
                        >
                          <XCircle className="h-3 w-3 mr-1" />
                          Reject
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(entry.remedies || []).map((rem: any) => (
                      <span
                        key={rem.id}
                        className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-mono text-[11px]"
                      >
                        {rem.remedy?.originalName}
                        {rem.potency ? ` ${rem.potency}` : ""} • {rem.relationshipType}
                        {rem.administrationNotes ? ` (${rem.administrationNotes})` : ""}
                      </span>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: UPLOAD DOCUMENT / NEW EDITION */}
      {activeTab === "UPLOAD" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Upload className="h-4 w-4 text-emerald-600" />
              Upload Document or New Edition
            </CardTitle>
          </CardHeader>
          <CardContent>
            {source.status === "ARCHIVED" && (
              <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
                This knowledge source is currently <strong>ARCHIVED</strong>. Please click{" "}
                <strong>Unarchive</strong> above before uploading a new document or edition.
              </div>
            )}
            <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs max-w-xl">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Document File (PDF, DOCX, or TXT) *
                </label>
                <input
                  type="file"
                  disabled={source.status === "ARCHIVED" || isBusy}
                  accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white disabled:bg-slate-100 disabled:cursor-not-allowed"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Edition</label>
                  <input
                    value={uploadEdition}
                    onChange={(e) => setUploadEdition(e.target.value)}
                    placeholder="e.g. 2nd Revised Edition"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Change Summary</label>
                  <input
                    value={changeSummary}
                    onChange={(e) => setChangeSummary(e.target.value)}
                    placeholder="What changed in this edition?"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Max Size (MB)</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={maxSizeMb}
                    onChange={(e) => setMaxSizeMb(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Maximum file size: 50 MB
                  </p>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Max Pages</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={maxPages}
                    onChange={(e) => setMaxPages(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              {isBusy && uploadStage && (
                <div className="space-y-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-900">
                    <span>{uploadStage}</span>
                    {uploadPercent > 0 && uploadPercent < 100 && <span>{uploadPercent}%</span>}
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-indigo-200 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 transition-all duration-200"
                      style={{ width: `${Math.max(uploadPercent, 10)}%` }}
                    />
                  </div>
                </div>
              )}
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={isBusy || source.status === "ARCHIVED"}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                {isBusy ? uploadStage || "Processing Document..." : "Upload & Extract Document"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: PAGES & OCR REPROCESSING */}
      {activeTab === "PAGES" && (
        <div className="space-y-3">
          {(source.documents?.[0]?.pages || []).map((page: any) => (
            <Card key={page.id}>
              <CardContent className="p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    Page {page.pageNumber} — OCR: {page.ocrStatus} ({page.verificationStatus})
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isBusy}
                    onClick={async () => {
                      setIsBusy(true);
                      try {
                        await reprocessKnowledgePage(
                          page.id,
                          ocrDrafts[page.id] !== undefined ? ocrDrafts[page.id] : undefined
                        );
                        setStatusMsg({
                          type: "success",
                          text: `Page ${page.pageNumber} reprocessed.`,
                        });
                        router.refresh();
                      } finally {
                        setIsBusy(false);
                      }
                    }}
                    className="h-7 px-2.5 text-[11px]"
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Reprocess Page
                  </Button>
                </div>
                {page.errorMessage && (
                  <p className="text-amber-700 font-medium">{page.errorMessage}</p>
                )}
                <textarea
                  rows={4}
                  value={ocrDrafts[page.id] ?? page.extractedText}
                  onChange={(e) =>
                    setOcrDrafts((prev) => ({ ...prev, [page.id]: e.target.value }))
                  }
                  className="w-full p-2.5 border border-slate-200 rounded-lg font-mono text-[11px] bg-slate-50"
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* TAB 4: VERSIONS, COMPARISON & ROLLBACK */}
      {activeTab === "VERSIONS" && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <GitCompare className="h-4 w-4 text-indigo-600" />
                Compare Two Versions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={compareA}
                  onChange={(e) => setCompareA(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Select Base Version</option>
                  {(source.versions || []).map((v: any) => (
                    <option key={v.id} value={v.id}>
                      v{v.versionNumber} ({v.status})
                    </option>
                  ))}
                </select>
                <span>vs</span>
                <select
                  value={compareB}
                  onChange={(e) => setCompareB(e.target.value)}
                  className="px-3 py-1.5 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Select Target Version</option>
                  {(source.versions || []).map((v: any) => (
                    <option key={v.id} value={v.id}>
                      v{v.versionNumber} ({v.status})
                    </option>
                  ))}
                </select>
                <Button type="button" size="sm" variant="outline" onClick={handleCompareVersions}>
                  Compare Versions
                </Button>
              </div>
              {diffResult && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                  <p className="font-bold">
                    Added: {diffResult.added.length} • Modified: {diffResult.modified.length} •
                    Removed: {diffResult.removed.length} • Unchanged: {diffResult.unchangedCount}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent className="divide-y divide-slate-100 text-xs">
              {(source.versions || []).map((v: any) => (
                <div key={v.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">
                      Version v{v.versionNumber} {v.edition ? `— ${v.edition}` : ""}
                      {source.activeVersionId === v.id && (
                        <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Active Published
                        </span>
                      )}
                    </p>
                    <p className="text-slate-500">
                      {v.changeSummary} • {v._count?.entries || 0} entries
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={v.status === "PUBLISHED" ? "primary" : "default"}>
                      {v.status}
                    </Badge>
                    {source.activeVersionId !== v.id && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await rollbackKnowledgeSourceVersion(source.id, v.id);
                          router.refresh();
                        }}
                        className="h-7 px-2.5 text-[11px]"
                      >
                        <RotateCcw className="h-3 w-3 mr-1" />
                        Roll Back to v{v.versionNumber}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 5: AUDIT LOGS */}
      {activeTab === "AUDIT" && (
        <Card>
          <CardContent className="divide-y divide-slate-100 text-xs">
            {(source.auditLogs || []).map((log: any) => (
              <div key={log.id} className="py-2.5 flex items-start justify-between gap-4">
                <div>
                  <p className="font-bold text-slate-900">{log.action}</p>
                  {log.newValue && (
                    <p className="text-slate-500 font-mono text-[11px] break-all">
                      {log.newValue}
                    </p>
                  )}
                </div>
                <span className="text-slate-400 shrink-0">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Edit Entry Modal */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto p-5 space-y-3 text-xs">
            <h3 className="text-sm font-bold text-slate-900">Edit Extracted Entry</h3>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Symptom</label>
              <input
                value={editSymptom}
                onChange={(e) => setEditSymptom(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Category</label>
              <input
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Original Source Text</label>
              <textarea
                rows={2}
                value={editOriginalText}
                onChange={(e) => setEditOriginalText(e.target.value)}
                className="w-full px-3 py-1.5 border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-2">
              <label className="block font-bold text-slate-700">Remedies</label>
              {editRemedies.map((rem, idx) => (
                <div key={rem.id} className="grid grid-cols-3 gap-2">
                  <input
                    value={rem.remedyName}
                    onChange={(e) => {
                      const next = [...editRemedies];
                      next[idx] = { ...next[idx], remedyName: e.target.value };
                      setEditRemedies(next);
                    }}
                    placeholder="Remedy"
                    className="px-2 py-1 border border-slate-300 rounded"
                  />
                  <input
                    value={rem.potency}
                    onChange={(e) => {
                      const next = [...editRemedies];
                      next[idx] = { ...next[idx], potency: e.target.value };
                      setEditRemedies(next);
                    }}
                    placeholder="Potency"
                    className="px-2 py-1 border border-slate-300 rounded font-mono"
                  />
                  <input
                    value={rem.relationshipType}
                    onChange={(e) => {
                      const next = [...editRemedies];
                      next[idx] = { ...next[idx], relationshipType: e.target.value };
                      setEditRemedies(next);
                    }}
                    placeholder="Relationship"
                    className="px-2 py-1 border border-slate-300 rounded"
                  />
                </div>
              ))}
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" size="sm" variant="ghost" onClick={() => setEditingEntry(null)}>
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                variant="primary"
                disabled={isBusy}
                onClick={handleSaveEdit}
                className="bg-emerald-600 text-white font-bold"
              >
                Save Changes
              </Button>
            </div>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <DeleteKnowledgeSourceModal
          sourceId={source.id}
          initialSource={{
            name: source.name,
            sourceType: source.sourceType,
            status: source.status,
            versionsCount: source.versions?.length || 0,
            documentsCount: source.documents?.length || 0,
            entriesCount: source.entries?.length || 0,
          }}
          onClose={() => setShowDeleteModal(false)}
          onDeleted={() => {
            setShowDeleteModal(false);
            router.replace("/super-admin/knowledge-library");
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
