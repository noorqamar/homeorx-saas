"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, ShieldAlert, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  deleteKnowledgeSource,
  getKnowledgeSourceDeletePreview,
  type KnowledgeSourceDeletePreview,
} from "@/app/actions/knowledge-library";

export function DeleteKnowledgeSourceModal({
  sourceId,
  initialSource,
  onClose,
  onDeleted,
}: {
  sourceId: string;
  initialSource?: {
    name: string;
    sourceType: string;
    status: string;
    versionsCount?: number;
    documentsCount?: number;
    entriesCount?: number;
  };
  onClose: () => void;
  onDeleted: (result: {
    deletedSourceId: string;
    deletedSourceName: string;
    deletedCounts: {
      versions: number;
      documents: number;
      pages: number;
      entries: number;
    };
  }) => void;
}) {
  const [preview, setPreview] = useState<KnowledgeSourceDeletePreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [confirmName, setConfirmName] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingPreview(true);
    setError(null);
    getKnowledgeSourceDeletePreview(sourceId)
      .then((res) => {
        if (active) {
          setPreview(res);
          setLoadingPreview(false);
        }
      })
      .catch((err: any) => {
        if (active) {
          setError(err?.message || "Failed to load deletion impact summary.");
          setLoadingPreview(false);
        }
      });
    return () => {
      active = false;
    };
  }, [sourceId]);

  const displayName = preview?.name ?? initialSource?.name ?? "";
  const displayType = preview?.sourceType ?? initialSource?.sourceType ?? "";
  const versionsCount = preview?.versionsCount ?? initialSource?.versionsCount ?? 0;
  const documentsCount = preview?.documentsCount ?? initialSource?.documentsCount ?? 0;
  const entriesCount = preview?.entriesCount ?? initialSource?.entriesCount ?? 0;
  const pagesCount = preview?.pagesCount ?? 0;

  const isEmptyDummySource =
    versionsCount === 0 && documentsCount === 0 && entriesCount === 0 && pagesCount === 0;

  const canConfirm =
    !loadingPreview &&
    !isDeleting &&
    Boolean(preview?.canDelete) &&
    confirmName.trim() === displayName.trim() &&
    displayName.trim().length > 0;

  const handleConfirmDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm) return;
    setIsDeleting(true);
    setError(null);
    try {
      const res = await deleteKnowledgeSource({
        sourceId,
        confirmSourceName: confirmName.trim(),
      });
      onDeleted(res);
    } catch (err: any) {
      setError(err?.message || "Failed to delete source. Source was preserved.");
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-source-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 bg-rose-950 text-white flex items-center justify-between">
          <h3
            id="delete-source-title"
            className="text-sm font-bold flex items-center gap-2"
          >
            <Trash2 className="h-4 w-4 text-rose-300" />
            Permanently Delete Knowledge Source
          </h3>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            aria-label="Close delete confirmation"
            className="p-1 text-rose-200 hover:text-white disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirmDelete} className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">
                Are you sure you want to permanently delete this source and its associated
                imported reference data?
              </p>
              <p className="text-rose-700">
                This action only removes records owned by this source. Quick Prescriber, Kent
                Repertory, patients, prescriptions, and medicines remain untouched.
              </p>
            </div>
          </div>

          {/* Deletion Impact Summary */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Source Name
                </p>
                <p className="font-bold text-slate-900 text-sm">{displayName}</p>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                {displayType}
              </span>
            </div>

            {loadingPreview ? (
              <div className="flex items-center gap-2 py-2 text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                <span>Checking database relationships and storage files...</span>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="bg-white rounded-lg border border-slate-200 p-2 text-center">
                    <p className="text-[10px] text-slate-400 font-semibold">Versions</p>
                    <p className="text-sm font-black text-slate-900">{versionsCount}</p>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-200 p-2 text-center">
                    <p className="text-[10px] text-slate-400 font-semibold">Documents</p>
                    <p className="text-sm font-black text-slate-900">{documentsCount}</p>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-200 p-2 text-center">
                    <p className="text-[10px] text-slate-400 font-semibold">Entries</p>
                    <p className="text-sm font-black text-slate-900">{entriesCount}</p>
                  </div>
                  <div className="bg-white rounded-lg border border-slate-200 p-2 text-center">
                    <p className="text-[10px] text-slate-400 font-semibold">Pages</p>
                    <p className="text-sm font-black text-slate-900">{pagesCount}</p>
                  </div>
                </div>

                <p className="text-[11px] text-slate-600">
                  {isEmptyDummySource
                    ? "This is an empty source with no uploaded documents, versions, or extracted entries."
                    : `Deleting this source will transactionally remove ${versionsCount} version(s), ${documentsCount} document(s), ${pagesCount} page(s), and ${entriesCount} reference entry/entries owned by this source.${
                        preview && preview.sharedStorageFilesCount > 0
                          ? ` (${preview.sharedStorageFilesCount} shared file hash/object(s) referenced by other sources will be preserved.)`
                          : ""
                      }`}
                </p>
              </>
            )}
          </div>

          {preview && !preview.canDelete && preview.blockReason && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{preview.blockReason}</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {error}
            </div>
          )}

          {(!preview || preview.canDelete) && (
            <div className="space-y-1.5">
              <label
                htmlFor="confirm-source-name-input"
                className="block text-xs font-bold text-slate-700"
              >
                Type <span className="font-mono text-rose-700">{displayName}</span> to
                confirm permanent deletion:
              </label>
              <input
                id="confirm-source-name-input"
                type="text"
                autoComplete="off"
                disabled={isDeleting || loadingPreview}
                value={confirmName}
                onChange={(e) => setConfirmName(e.target.value)}
                placeholder={displayName}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:border-rose-500"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isDeleting}
              onClick={onClose}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!canConfirm}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs disabled:opacity-50"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                  Permanently Delete Source
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
