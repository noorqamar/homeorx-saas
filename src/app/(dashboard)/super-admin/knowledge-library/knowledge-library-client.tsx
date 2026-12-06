"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Plus,
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileText,
  Activity,
  ChevronRight,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { createKnowledgeSource } from "@/app/actions/knowledge-library";
import { SUPPORTED_SOURCE_TYPES } from "@/lib/knowledge-constants";

export function KnowledgeLibraryClient({
  initialSources,
  initialJobs,
  initialAuditLogs,
}: {
  initialSources: any[];
  initialJobs: any[];
  initialAuditLogs: any[];
}) {
  const router = useRouter();
  const [sources, setSources] = useState(initialSources);
  const [activeTab, setActiveTab] = useState<"SOURCES" | "JOBS" | "AUDIT">("SOURCES");
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: "",
    sourceType: "BOOK",
    title: "",
    author: "",
    publisher: "",
    edition: "",
    publicationYear: "",
    language: "English",
    description: "",
    category: "",
    copyrightStatus: "PERMISSION_OBTAINED",
    copyrightDeclared: false,
    internalNotes: "",
  });

  const publishedCount = sources.filter((s) => s.status === "PUBLISHED").length;
  const totalEntries = sources.reduce((acc, s) => acc + (s._count?.entries || 0), 0);
  const totalPendingReview = sources.reduce(
    (acc, s) => acc + (s.pendingReviewCount || 0),
    0
  );

  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    try {
      const created = await createKnowledgeSource({
        ...form,
        publicationYear: form.publicationYear ? Number(form.publicationYear) : null,
      });
      setShowAddModal(false);
      router.push(`/super-admin/knowledge-library/${created.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err?.message || "Failed to create knowledge source.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin"
            className="inline-flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5 mr-1" />
            Back to Super Admin Portal
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5">
            <BookOpen className="h-6 w-6 text-emerald-600" />
            HomeoRX Knowledge Library Manager
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Upload, extract, review, version, and publish homoeopathic books, repertories, and clinical references.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => setShowAddModal(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Add New Source
        </Button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-bold uppercase text-slate-500">Total Sources</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{sources.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-bold uppercase text-emerald-700">Published Sources</p>
            <p className="text-2xl font-black text-emerald-700 mt-1">{publishedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-bold uppercase text-indigo-700">Total Reference Entries</p>
            <p className="text-2xl font-black text-indigo-700 mt-1">{totalEntries}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] font-bold uppercase text-amber-700">Pending Review</p>
            <p className="text-2xl font-black text-amber-700 mt-1">{totalPendingReview}</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        {[
          { id: "SOURCES", label: `Sources (${sources.length})` },
          { id: "JOBS", label: `Import Queue & History (${initialJobs.length})` },
          { id: "AUDIT", label: `Audit Logs (${initialAuditLogs.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap min-h-[38px] transition-colors ${
              activeTab === tab.id
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "SOURCES" && (
        <div className="grid grid-cols-1 gap-3">
          {sources.map((src) => (
            <Card key={src.id} className="hover:border-emerald-300 transition-all">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={src.status === "PUBLISHED" ? "primary" : "default"}
                      className="text-[10px]"
                    >
                      {src.status}
                    </Badge>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {src.sourceType}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {src.versions?.length || 0}{" "}
                      {(src.versions?.length || 0) === 1 ? "Version" : "Versions"} •{" "}
                      {src._count?.entries || 0} Entries
                    </span>
                    {src.pendingReviewCount > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {src.pendingReviewCount} Pending Review
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-bold text-slate-900">{src.name}</h2>
                  {src.description && (
                    <p className="text-xs text-slate-500 line-clamp-2">{src.description}</p>
                  )}
                </div>

                <Link href={`/super-admin/knowledge-library/${src.id}`}>
                  <Button variant="outline" size="sm" className="text-xs font-bold shrink-0">
                    Manage &amp; Review
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {activeTab === "JOBS" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-600" />
              Document Ingestion Queue &amp; History
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 text-xs">
            {initialJobs.length === 0 ? (
              <p className="py-8 text-center text-slate-400">No document import jobs yet.</p>
            ) : (
              initialJobs.map((job) => (
                <div key={job.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">
                      {job.source?.name} (v{job.version?.versionNumber})
                    </p>
                    <p className="text-slate-500">
                      Pages: {job.processedPages}/{job.totalPages} • Extracted: {job.extractedEntries} • Imported: {job.importedEntries} • Duplicates: {job.duplicateEntries}
                    </p>
                    {job.errorSummary && (
                      <p className="text-rose-600 font-medium">{job.errorSummary}</p>
                    )}
                  </div>
                  <Badge variant={job.status === "COMPLETED" ? "primary" : "default"}>
                    {job.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "AUDIT" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-600" />
              Knowledge Library Audit Logs
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 text-xs">
            {initialAuditLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-start justify-between gap-4">
                <div>
                  <p className="font-bold text-slate-900">
                    {log.action} — <span className="text-emerald-700">{log.source?.name}</span>
                  </p>
                  {log.newValue && (
                    <p className="text-slate-500 font-mono text-[11px] break-all">
                      {log.newValue}
                    </p>
                  )}
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Add New Source Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Add New Knowledge Source</h2>
              <button type="button" onClick={() => setShowAddModal(false)}>
                <X className="h-4 w-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreateSource} className="p-5 space-y-3.5 text-xs">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Source Display Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Boericke Materia Medica"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Source Type *</label>
                  <select
                    value={form.sourceType}
                    onChange={(e) => setForm({ ...form, sourceType: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {SUPPORTED_SOURCE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Book Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Full title of book or reference"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Author / Publisher (Internal Metadata)
                  </label>
                  <input
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    placeholder="Internal attribution only"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Edition</label>
                  <input
                    value={form.edition}
                    onChange={(e) => setForm({ ...form, edition: e.target.value })}
                    placeholder="e.g. 9th Edition"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Publication Year
                  </label>
                  <input
                    type="number"
                    value={form.publicationYear}
                    onChange={(e) => setForm({ ...form, publicationYear: e.target.value })}
                    placeholder="e.g. 1927"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Language</label>
                  <input
                    value={form.language}
                    onChange={(e) => setForm({ ...form, language: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Source Category</label>
                  <input
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. Materia Medica / Repertory"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                <label className="block font-bold text-amber-950">
                  Copyright / Usage Permission Status
                </label>
                <select
                  value={form.copyrightStatus}
                  onChange={(e) => setForm({ ...form, copyrightStatus: e.target.value })}
                  className="w-full px-3 py-2 border border-amber-300 rounded-lg bg-white"
                >
                  <option value="PUBLIC_DOMAIN">Public Domain</option>
                  <option value="PERMISSION_OBTAINED">Licensed / Permission Obtained</option>
                  <option value="INTERNAL_REFERENCE_VERIFIED">Internal Reference Verified</option>
                  <option value="UNVERIFIED">Unverified (Cannot Publish Until Declared)</option>
                </select>
                <label className="flex items-start gap-2 text-amber-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.copyrightDeclared}
                    onChange={(e) =>
                      setForm({ ...form, copyrightDeclared: e.target.checked })
                    }
                    className="mt-0.5"
                  />
                  <span>
                    I declare that this reference source is authorized for internal clinical
                    indexing in HomeoRX and will not be redistributed publicly.
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={isSubmitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  {isSubmitting ? "Creating..." : "Create Source & Continue to Upload"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
