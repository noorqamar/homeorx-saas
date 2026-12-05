"use client";

import { useState } from "react";
import {
  ShieldCheck,
  UserCheck,
  UserX,
  Trash2,
  Users,
  Clock,
  Search,
  CheckCircle2,
  AlertTriangle,
  Crown,
  AlertCircle,
  Eye,
  FileCheck,
  Activity,
  RotateCcw,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import {
  approveDoctorUpgrade,
  rejectDoctorUpgrade,
  suspendDoctorAccount,
  reinstateDoctorAccount,
  deleteDoctorAccount,
  getDoctorAdministrativeOverview,
} from "@/app/actions/admin";

export function AdminPortalClient({
  initialDoctors,
  initialRequests,
  initialAuditLogs,
  metrics,
}: {
  initialDoctors: any[];
  initialRequests: any[];
  initialAuditLogs: any[];
  metrics: {
    totalDoctors: number;
    pendingUpgrades?: number;
    rejectedDoctors?: number;
    suspendedDoctors?: number;
    activeDoctors?: number;
    totalClinics: number;
    totalPrescriptions: number;
    totalPatients: number;
  };
}) {
  const [doctors, setDoctors] = useState<any[]>(initialDoctors);
  const [requests, setRequests] = useState<any[]>(initialRequests);
  const [auditLogs] = useState<any[]>(initialAuditLogs);
  const [activeTab, setActiveTab] = useState<"REGISTRATION_REQUESTS" | "ALL_DOCTORS" | "AUDIT_LOGS">(
    "REGISTRATION_REQUESTS"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [viewApplication, setViewApplication] = useState<any | null>(null);
  const [doctorOverview, setDoctorOverview] = useState<any | null>(null);
  const [rejectModalData, setRejectModalData] = useState<{ doctorId: string; doctorName: string } | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState("");
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleViewDoctorOverview = async (doctorId: string) => {
    setLoadingId(doctorId);
    try {
      const overview = await getDoctorAdministrativeOverview(doctorId);
      setDoctorOverview(overview);
    } catch (err: any) {
      setMessage({ type: "error", text: err?.message || "Failed to load doctor overview." });
    } finally {
      setLoadingId(null);
    }
  };

  const pendingCount = requests.filter((r) => r.status === "PENDING").length;

  const filteredDoctors = doctors.filter((doc) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      doc.name.toLowerCase().includes(q) ||
      doc.email.toLowerCase().includes(q) ||
      (doc.clinicName && doc.clinicName.toLowerCase().includes(q)) ||
      (doc.registrationNumber && doc.registrationNumber.toLowerCase().includes(q));

    const matchesStatus =
      statusFilter === "ALL" || doc.accountStatus === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleApprove = async (doctorId: string, doctorName: string) => {
    setLoadingId(doctorId);
    setMessage(null);
    try {
      const res = await approveDoctorUpgrade(doctorId, "Approved by Super Admin");
      if (res.success) {
        setDoctors((prev) =>
          prev.map((d) =>
            d.id === doctorId
              ? { ...d, accountStatus: "active", status: "APPROVED", active: true }
              : d
          )
        );
        setRequests((prev) =>
          prev.map((r) =>
            r.doctorId === doctorId
              ? { ...r, status: "APPROVED", accountStatus: "active", doctorActive: true }
              : r
          )
        );
        setMessage({
          type: "success",
          text: `Doctor ${doctorName} approved and assigned DOCTOR privileges.`,
        });
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err?.message || "Failed to approve registration." });
    } finally {
      setLoadingId(null);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectModalData || !rejectionReasonInput.trim()) return;

    setLoadingId(rejectModalData.doctorId);
    setMessage(null);
    try {
      const reason = rejectionReasonInput.trim();
      const res = await rejectDoctorUpgrade(rejectModalData.doctorId, reason);
      if (res.success) {
        setDoctors((prev) =>
          prev.map((d) =>
            d.id === rejectModalData.doctorId
              ? { ...d, accountStatus: "rejected", status: "REJECTED", active: false, rejectionReason: reason }
              : d
          )
        );
        setRequests((prev) =>
          prev.map((r) =>
            r.doctorId === rejectModalData.doctorId
              ? { ...r, status: "REJECTED", accountStatus: "rejected", rejectionReason: reason }
              : r
          )
        );
        setMessage({
          type: "success",
          text: `Application for ${rejectModalData.doctorName} rejected.`,
        });
        setRejectModalData(null);
        setRejectionReasonInput("");
      }
    } catch (err: any) {
      setMessage({ type: "error", text: err?.message || "Failed to reject application." });
    } finally {
      setLoadingId(null);
    }
  };

  const handleSuspend = async (doctorId: string, doctorName: string) => {
    if (!confirm(`Suspend ${doctorName}? Active sessions and refresh tokens will be revoked immediately.`)) return;

    setLoadingId(doctorId);
    setMessage(null);
    try {
      await suspendDoctorAccount(doctorId, "Suspended by Super Admin");
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === doctorId
            ? { ...d, accountStatus: "suspended", status: "SUSPENDED", active: false }
            : d
        )
      );
      setRequests((prev) =>
        prev.map((r) =>
          r.doctorId === doctorId
            ? { ...r, status: "SUSPENDED", accountStatus: "suspended", doctorActive: false }
            : r
        )
      );
      setMessage({ type: "success", text: `${doctorName} suspended and sessions revoked.` });
    } catch (err: any) {
      setMessage({ type: "error", text: err?.message || "Failed to suspend account." });
    } finally {
      setLoadingId(null);
    }
  };

  const handleReactivate = async (doctorId: string, doctorName: string) => {
    setLoadingId(doctorId);
    setMessage(null);
    try {
      await reinstateDoctorAccount(doctorId);
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === doctorId
            ? { ...d, accountStatus: "active", status: "APPROVED", active: true }
            : d
        )
      );
      setRequests((prev) =>
        prev.map((r) =>
          r.doctorId === doctorId
            ? { ...r, status: "APPROVED", accountStatus: "active", doctorActive: true }
            : r
        )
      );
      setMessage({ type: "success", text: `Account for ${doctorName} reactivated.` });
    } catch (err: any) {
      setMessage({ type: "error", text: err?.message || "Failed to reactivate account." });
    } finally {
      setLoadingId(null);
    }
  };

  const handleDelete = async (doctorId: string, doctorName: string) => {
    if (!confirm(`Permanently delete ${doctorName} and their clinic records?`)) return;

    setLoadingId(doctorId);
    setMessage(null);
    try {
      await deleteDoctorAccount(doctorId);
      setDoctors((prev) => prev.filter((d) => d.id !== doctorId));
      setRequests((prev) => prev.filter((r) => r.doctorId !== doctorId));
      setMessage({ type: "success", text: `Account "${doctorName}" removed.` });
    } catch (err: any) {
      setMessage({ type: "error", text: err?.message || "Delete failed." });
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-12">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
            <Crown className="h-6 w-6 text-amber-500 shrink-0" />
            Super Admin Governance Center
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Doctor Registration Requests, RBAC Claims Control, Session Revocation &amp; Immutable Audit Trail
          </p>
        </div>

        <Badge variant="warning" className="px-3 py-1.5 text-xs font-bold shadow-xs self-start sm:self-auto">
          Super Admin Verified
        </Badge>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium flex items-center gap-2 border shadow-xs ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          {message.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div
          onClick={() => setActiveTab("REGISTRATION_REQUESTS")}
          className="p-3.5 rounded-xl border bg-amber-50/70 border-amber-200 hover:bg-amber-50 cursor-pointer shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">Pending Requests</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <strong className="text-2xl font-black text-amber-900 mt-1 block">{pendingCount}</strong>
          <span className="text-[10px] text-amber-700 block mt-0.5">Awaiting approval</span>
        </div>

        <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">Approved Active</span>
          <strong className="text-2xl font-black text-emerald-900 mt-1 block">
            {doctors.filter((d) => d.accountStatus === "active").length}
          </strong>
          <span className="text-[10px] text-emerald-700 block mt-0.5">Active workspaces</span>
        </div>

        <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/40 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 block">Suspended / Rejected</span>
          <strong className="text-2xl font-black text-rose-900 mt-1 block">
            {doctors.filter((d) => d.accountStatus === "suspended" || d.accountStatus === "rejected").length}
          </strong>
          <span className="text-[10px] text-rose-700 block mt-0.5">Access revoked</span>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Total Clinics</span>
          <strong className="text-2xl font-black text-slate-900 mt-1 block">{metrics.totalClinics}</strong>
          <span className="text-[10px] text-slate-500 block mt-0.5">Isolated tenants</span>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Prescriptions</span>
          <strong className="text-2xl font-black text-emerald-700 mt-1 block">{metrics.totalPrescriptions}</strong>
          <span className="text-[10px] text-slate-500 block mt-0.5">Clinical records</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveTab("REGISTRATION_REQUESTS")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[42px] ${
            activeTab === "REGISTRATION_REQUESTS"
              ? "bg-amber-500 text-slate-950 shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <FileCheck className="h-4 w-4" />
          <span>Doctor Registration Requests ({requests.length})</span>
          {pendingCount > 0 && (
            <span className="px-1.5 py-0.5 bg-rose-600 text-white rounded-full text-[10px] font-black">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("ALL_DOCTORS")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[42px] ${
            activeTab === "ALL_DOCTORS"
              ? "bg-slate-900 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>All Practitioners ({doctors.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("AUDIT_LOGS")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[42px] ${
            activeTab === "AUDIT_LOGS"
              ? "bg-indigo-700 text-white shadow-xs"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
          }`}
        >
          <Activity className="h-4 w-4" />
          <span>Immutable Audit Logs ({auditLogs.length})</span>
        </button>
      </div>

      {/* TAB 1: DOCTOR REGISTRATION REQUESTS */}
      {activeTab === "REGISTRATION_REQUESTS" && (
        <Card className="border-slate-200 shadow-xs overflow-hidden">
          <CardHeader className="py-3.5 px-4 sm:px-5 border-b border-slate-100 bg-amber-50/40">
            <CardTitle className="text-sm sm:text-base font-bold text-slate-900">
              Doctor Registration Requests
            </CardTitle>
            <CardDescription className="text-xs text-slate-600">
              Review practitioner credentials, verification status, and approve or decline access atomically.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-0">
            {requests.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
                <h4 className="text-sm font-bold text-slate-800">No registration requests submitted yet</h4>
              </div>
            ) : (
              <>
                {/* Mobile Cards (< md) */}
                <div className="md:hidden divide-y divide-slate-100 bg-white">
                  {requests.map((req) => {
                    const isLoading = loadingId === req.doctorId;
                    return (
                      <div key={req.id} className="p-4 space-y-2.5 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <strong className="font-bold text-slate-900 block">{req.fullName}</strong>
                            <span className="text-[11px] text-slate-600 block">{req.clinicName}</span>
                          </div>
                          {req.status === "APPROVED" ? (
                            <Badge variant="success" className="text-[10px] shrink-0">APPROVED</Badge>
                          ) : req.status === "REJECTED" ? (
                            <Badge variant="danger" className="text-[10px] shrink-0">REJECTED</Badge>
                          ) : req.status === "SUSPENDED" ? (
                            <Badge variant="secondary" className="text-[10px] shrink-0">SUSPENDED</Badge>
                          ) : (
                            <Badge variant="warning" className="text-[10px] shrink-0">PENDING</Badge>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 space-y-0.5 break-all">
                          <p>{req.email}</p>
                          <p className="text-slate-500">Google: {req.googleEmail || "Email/Password signup"}</p>
                          <p className="text-slate-500">{req.phone || "—"} • {req.registrationNumber || "—"}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setViewApplication(req)}
                            className="text-[11px] min-h-[38px]"
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            View
                          </Button>
                          {(req.status === "PENDING" || req.status === "REJECTED") && (
                            <Button
                              type="button"
                              variant="primary"
                              size="sm"
                              disabled={isLoading}
                              onClick={() => handleApprove(req.doctorId, req.fullName)}
                              className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold min-h-[38px]"
                            >
                              <UserCheck className="h-3.5 w-3.5 mr-1" />
                              Approve
                            </Button>
                          )}
                          {req.status === "PENDING" && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isLoading}
                              onClick={() =>
                                setRejectModalData({ doctorId: req.doctorId, doctorName: req.fullName })
                              }
                              className="text-rose-700 border-rose-200 hover:bg-rose-50 text-[11px] font-bold min-h-[38px]"
                            >
                              <UserX className="h-3.5 w-3.5 mr-1" />
                              Reject
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table (>= md) */}
                <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 text-slate-600 font-semibold uppercase border-b border-slate-200 text-[10.5px]">
                    <tr>
                      <th className="py-2.5 px-3">Doctor &amp; Clinic</th>
                      <th className="py-2.5 px-3">Emails (Prof / Google)</th>
                      <th className="py-2.5 px-3">Phone &amp; Reg. No</th>
                      <th className="py-2.5 px-3">Verification</th>
                      <th className="py-2.5 px-3">Submitted</th>
                      <th className="py-2.5 px-3">Approval Status</th>
                      <th className="py-2.5 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {requests.map((req) => {
                      const isLoading = loadingId === req.doctorId;
                      return (
                        <tr key={req.id} className="hover:bg-slate-50/60">
                          <td className="py-3 px-3">
                            <strong className="font-bold text-slate-900 block">{req.fullName}</strong>
                            <span className="text-[11px] text-slate-600 block">{req.clinicName}</span>
                            <span className="text-[10px] text-slate-400 block">{req.qualifications || "—"}</span>
                          </td>
                          <td className="py-3 px-3 space-y-0.5">
                            <p className="text-[11px] font-medium text-slate-800">{req.email}</p>
                            <p className="text-[10px] text-slate-500">
                              Google: {req.googleEmail || "Email/Password signup"}
                            </p>
                          </td>
                          <td className="py-3 px-3 space-y-0.5">
                            <p className="text-[11px] text-slate-700">{req.phone || "—"}</p>
                            <p className="text-[10px] font-mono text-slate-500">{req.registrationNumber || "—"}</p>
                          </td>
                          <td className="py-3 px-3">
                            {req.emailVerified ? (
                              <Badge variant="success" className="text-[10px]">Email Verified</Badge>
                            ) : (
                              <Badge variant="warning" className="text-[10px]">Unverified</Badge>
                            )}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap text-[11px] text-slate-500">
                            {formatDate(req.submittedAt)}
                          </td>
                          <td className="py-3 px-3">
                            {req.status === "APPROVED" ? (
                              <Badge variant="success" className="text-[10px]">APPROVED</Badge>
                            ) : req.status === "REJECTED" ? (
                              <Badge variant="danger" className="text-[10px]">REJECTED</Badge>
                            ) : req.status === "SUSPENDED" ? (
                              <Badge variant="secondary" className="text-[10px]">SUSPENDED</Badge>
                            ) : (
                              <Badge variant="warning" className="text-[10px]">PENDING</Badge>
                            )}
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setViewApplication(req)}
                                className="text-[11px] py-1 px-2"
                              >
                                <Eye className="h-3.5 w-3.5 mr-1" />
                                View
                              </Button>

                              {req.status === "PENDING" || req.status === "REJECTED" ? (
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="sm"
                                  disabled={isLoading}
                                  onClick={() => handleApprove(req.doctorId, req.fullName)}
                                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] py-1 px-2 font-bold"
                                >
                                  <UserCheck className="h-3.5 w-3.5 mr-1" />
                                  Approve
                                </Button>
                              ) : null}

                              {req.status === "PENDING" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={isLoading}
                                  onClick={() =>
                                    setRejectModalData({ doctorId: req.doctorId, doctorName: req.fullName })
                                  }
                                  className="text-rose-700 border-rose-200 hover:bg-rose-50 text-[11px] py-1 px-2 font-bold"
                                >
                                  <UserX className="h-3.5 w-3.5 mr-1" />
                                  Reject
                                </Button>
                              ) : null}

                              {req.status === "APPROVED" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={isLoading}
                                  onClick={() => handleSuspend(req.doctorId, req.fullName)}
                                  className="text-amber-700 hover:bg-amber-50 text-[11px] py-1 px-2"
                                >
                                  Suspend
                                </Button>
                              ) : null}

                              {req.status === "SUSPENDED" ? (
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="sm"
                                  disabled={isLoading}
                                  onClick={() => handleReactivate(req.doctorId, req.fullName)}
                                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] py-1 px-2 font-bold"
                                >
                                  <RotateCcw className="h-3.5 w-3.5 mr-1" />
                                  Reactivate
                                </Button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 2: ALL DOCTORS & CLINICS */}
      {activeTab === "ALL_DOCTORS" && (
        <Card className="border-slate-200 shadow-xs overflow-hidden">
          <CardHeader className="py-3 px-4 border-b border-slate-100 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-bold text-slate-900">
                All Practitioners ({filteredDoctors.length})
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Complete tenant lifecycle management and RBAC status enforcement
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search doctor, email, clinic..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                />
              </div>

              <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
                {[
                  { key: "ALL", label: "All" },
                  { key: "active", label: "Active" },
                  { key: "pending_approval", label: "Pending" },
                  { key: "rejected", label: "Rejected" },
                  { key: "suspended", label: "Suspended" },
                ].map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => setStatusFilter(st.key)}
                    className={`px-2 py-1 rounded-md font-semibold text-[11px] ${
                      statusFilter === st.key ? "bg-slate-900 text-white" : "text-slate-600"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {/* Mobile Doctor Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100 bg-white">
              {filteredDoctors.map((doc) => {
                const isSuper = doc.role === "SUPER_ADMIN";
                const isLoading = loadingId === doc.id;
                return (
                  <div key={doc.id} className="p-4 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <strong className="font-bold text-slate-900 block">{doc.name}</strong>
                        <span className="text-[11px] text-slate-500 block">{doc.clinicName}</span>
                      </div>
                      {isSuper ? (
                        <Badge variant="warning" className="text-[10px] shrink-0">SUPER_ADMIN</Badge>
                      ) : doc.accountStatus === "active" ? (
                        <Badge variant="success" className="text-[10px] shrink-0">APPROVED • ACTIVE</Badge>
                      ) : doc.accountStatus === "rejected" ? (
                        <Badge variant="danger" className="text-[10px] shrink-0">REJECTED</Badge>
                      ) : doc.accountStatus === "suspended" ? (
                        <Badge variant="secondary" className="text-[10px] shrink-0">SUSPENDED</Badge>
                      ) : (
                        <Badge variant="warning" className="text-[10px] shrink-0">PENDING</Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-600 break-all">
                      <p>{doc.email}</p>
                      <p className="text-slate-500">{doc.totalPatients} Patients • {doc.totalPrescriptions} Rx</p>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isLoading}
                        onClick={() => handleViewDoctorOverview(doc.id)}
                        className="text-[11px] min-h-[38px]"
                      >
                        <Eye className="h-3.5 w-3.5 mr-1" />
                        Overview
                      </Button>
                      {!isSuper && (
                        doc.accountStatus === "active" ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isLoading}
                            onClick={() => handleSuspend(doc.id, doc.name)}
                            className="text-amber-700 text-[11px] min-h-[38px]"
                          >
                            Suspend
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="primary"
                            size="sm"
                            disabled={isLoading}
                            onClick={() => handleReactivate(doc.id, doc.name)}
                            className="bg-emerald-600 text-white text-[11px] min-h-[38px]"
                          >
                            Activate
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold uppercase border-b border-slate-200 text-[11px]">
                <tr>
                  <th className="py-2.5 px-3">Doctor</th>
                  <th className="py-2.5 px-3">Clinic</th>
                  <th className="py-2.5 px-3">Email &amp; Reg No</th>
                  <th className="py-2.5 px-3">Role / Status</th>
                  <th className="py-2.5 px-3">Activity</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredDoctors.map((doc) => {
                  const isSuper = doc.role === "SUPER_ADMIN";
                  const isLoading = loadingId === doc.id;
                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-3">
                        <strong className="font-bold text-slate-900 block">{doc.name}</strong>
                        <span className="text-[11px] text-slate-500 block">{doc.qualification || "Physician"}</span>
                      </td>
                      <td className="py-3 px-3">{doc.clinicName}</td>
                      <td className="py-3 px-3">
                        <p className="text-slate-800">{doc.email}</p>
                        <p className="text-[10px] text-slate-400 font-mono">{doc.registrationNumber || "—"}</p>
                      </td>
                      <td className="py-3 px-3">
                        {isSuper ? (
                          <Badge variant="warning" className="text-[10px]">SUPER_ADMIN</Badge>
                        ) : doc.accountStatus === "active" ? (
                          <Badge variant="success" className="text-[10px]">APPROVED • ACTIVE</Badge>
                        ) : doc.accountStatus === "rejected" ? (
                          <Badge variant="danger" className="text-[10px]">REJECTED</Badge>
                        ) : doc.accountStatus === "suspended" ? (
                          <Badge variant="secondary" className="text-[10px]">SUSPENDED</Badge>
                        ) : (
                          <Badge variant="warning" className="text-[10px]">PENDING</Badge>
                        )}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-slate-600">
                        {doc.totalPatients} Patients • {doc.totalPrescriptions} Rx
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isLoading}
                            onClick={() => handleViewDoctorOverview(doc.id)}
                            className="text-[11px] py-1 px-2"
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            Overview
                          </Button>
                          {isSuper ? (
                            <span className="text-[11px] text-slate-400 italic">Protected Super Admin</span>
                          ) : (
                            <>
                              {doc.accountStatus === "active" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={isLoading}
                                  onClick={() => handleSuspend(doc.id, doc.name)}
                                  className="text-amber-700 text-[11px] py-1 px-2"
                                >
                                  Suspend
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  variant="primary"
                                  size="sm"
                                  disabled={isLoading}
                                  onClick={() => handleReactivate(doc.id, doc.name)}
                                  className="bg-emerald-600 text-white text-[11px] py-1 px-2"
                                >
                                  Activate
                                </Button>
                              )}
                              <button
                                type="button"
                                disabled={isLoading}
                                onClick={() => handleDelete(doc.id, doc.name)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                title="Delete Practitioner"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: IMMUTABLE AUDIT LOGS */}
      {activeTab === "AUDIT_LOGS" && (
        <Card className="border-slate-200 shadow-xs overflow-hidden">
          <CardHeader className="py-3 px-4 border-b border-slate-100 bg-slate-50/70">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-indigo-600" />
              Immutable Security Audit Log
            </CardTitle>
            <CardDescription className="text-xs text-slate-500">
              Append-only trail of authentication, bootstrap, registration approvals, suspensions, and access denials.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {/* Mobile Audit Log Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100 bg-white">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[11px] text-slate-900 break-all">
                      {log.eventType}
                    </span>
                    <Badge
                      variant={log.outcome === "SUCCESS" ? "success" : "danger"}
                      className="text-[10px] shrink-0"
                    >
                      {log.outcome}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </p>
                  <p className="font-mono text-[10.5px] text-slate-700 break-all">
                    Actor: {log.actorUid}
                  </p>
                  {log.targetUid && (
                    <p className="font-mono text-[10.5px] text-slate-500 break-all">
                      Target: {log.targetUid}
                    </p>
                  )}
                  {log.metadata && (
                    <p className="font-mono text-[10px] text-slate-500 break-all bg-slate-50 rounded p-1.5">
                      {log.metadata}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-slate-50 text-slate-600 font-semibold uppercase border-b border-slate-200 text-[10.5px]">
                <tr>
                  <th className="py-2.5 px-3">Timestamp</th>
                  <th className="py-2.5 px-3">Event Type</th>
                  <th className="py-2.5 px-3">Outcome</th>
                  <th className="py-2.5 px-3">Actor UID</th>
                  <th className="py-2.5 px-3">Target UID</th>
                  <th className="py-2.5 px-3">Metadata</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50">
                    <td className="py-2.5 px-3 whitespace-nowrap text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-[11px] text-slate-900">
                      {log.eventType}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge
                        variant={log.outcome === "SUCCESS" ? "success" : "danger"}
                        className="text-[10px]"
                      >
                        {log.outcome}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[10.5px] text-slate-700">{log.actorUid}</td>
                    <td className="py-2.5 px-3 font-mono text-[10.5px] text-slate-500">{log.targetUid || "—"}</td>
                    <td className="py-2.5 px-3 font-mono text-[10px] text-slate-500 max-w-xs truncate">
                      {log.metadata || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* VIEW APPLICATION MODAL */}
      {viewApplication && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900">Doctor Application Details</h3>
              <button
                type="button"
                onClick={() => setViewApplication(null)}
                className="text-slate-400 hover:text-slate-700 font-bold min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Full Name</span>
                <p className="font-bold text-slate-900">{viewApplication.fullName}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Qualifications</span>
                <p className="font-semibold text-slate-800">{viewApplication.qualifications || "—"}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Professional Email</span>
                <p className="text-slate-800">{viewApplication.email}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Google Account</span>
                <p className="text-slate-800">{viewApplication.googleEmail || "Not Linked"}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Phone</span>
                <p className="text-slate-800">{viewApplication.phone || "—"}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Registration Number</span>
                <p className="font-mono text-slate-800">{viewApplication.registrationNumber || "—"}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Clinic Name</span>
                <p className="font-semibold text-slate-900">{viewApplication.clinicName}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Country</span>
                <p className="text-slate-800">{viewApplication.country || "—"}</p>
              </div>
              <div className="col-span-2">
                <span className="text-[10px] uppercase font-bold text-slate-400">Clinic Address</span>
                <p className="text-slate-800">{viewApplication.clinicAddress || "—"}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button variant="outline" size="sm" onClick={() => setViewApplication(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* REJECTION MODAL */}
      {rejectModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="text-sm font-bold text-rose-900 flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-600" />
                Decline Doctor Application
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalData(null)}
                className="text-slate-400 hover:text-slate-600 text-sm font-bold p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleReject} className="space-y-3">
              <p className="text-xs text-slate-600">
                Provide an audit-recorded rejection reason for <strong>{rejectModalData.doctorName}</strong>:
              </p>
              <textarea
                rows={3}
                required
                value={rejectionReasonInput}
                onChange={(e) => setRejectionReasonInput(e.target.value)}
                placeholder="e.g. Medical registration number could not be verified."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:border-rose-500 outline-none"
              />
              <div className="pt-2 flex items-center justify-end gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setRejectModalData(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="danger" size="sm" className="font-bold">
                  Confirm Rejection
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* DOCTOR ADMINISTRATIVE OVERVIEW MODAL */}
      {doctorOverview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900">Doctor Overview Card</h3>
                <p className="text-[11px] text-slate-500">Aggregate administrative statistics only</p>
              </div>
              <button
                type="button"
                onClick={() => setDoctorOverview(null)}
                className="text-slate-400 hover:text-slate-700 font-bold min-h-[36px] min-w-[36px] flex items-center justify-center"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Doctor Name</span>
                <p className="font-bold text-slate-900">{doctorOverview.doctorName}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Doctor ID</span>
                <p className="font-mono text-[11px] text-slate-700 break-all">{doctorOverview.doctorId}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Account Status</span>
                <p className="font-semibold text-slate-800 uppercase">{doctorOverview.accountStatus}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Clinic</span>
                <p className="text-slate-800">{doctorOverview.clinicName}</p>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-100">
                <span className="text-[10px] uppercase font-bold text-blue-600">Total Patients</span>
                <p className="text-xl font-black text-blue-900">{doctorOverview.totalPatients}</p>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                <span className="text-[10px] uppercase font-bold text-emerald-700">Total Prescriptions</span>
                <p className="text-xl font-black text-emerald-900">{doctorOverview.totalPrescriptions}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Registration Date</span>
                <p className="text-slate-800">{formatDate(doctorOverview.registrationDate)}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Last Activity</span>
                <p className="text-slate-800">
                  {doctorOverview.lastActivityAt ? formatDate(doctorOverview.lastActivityAt) : "No activity recorded"}
                </p>
              </div>
            </div>
            <div className="pt-2 flex justify-end border-t border-slate-100">
              <Button type="button" variant="outline" size="sm" onClick={() => setDoctorOverview(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
