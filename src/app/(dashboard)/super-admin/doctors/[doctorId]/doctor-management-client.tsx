"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShieldCheck,
  Users,
  FileText,
  CreditCard,
  Lock,
  History,
  Activity,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Clock,
  Search,
  Sparkles,
  UserCheck,
  UserX,
  RotateCcw,
  KeyRound,
  Ban,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";
import { PLAN_CATALOG, type PlanCode } from "@/lib/subscription-plans";
import {
  getDoctorScopedPatients,
  getDoctorScopedPrescriptions,
  activateDoctorSubscription,
  extendDoctorSubscription,
  changeDoctorPlan,
  setDoctorSubscriptionExpiry,
  revokeDoctorPaidAccess,
  revokeDoctorSessions,
  setDoctorTemporaryLoginLock,
  setDoctorPaidFeatureRestriction,
} from "@/app/actions/super-admin-doctors";
import { suspendDoctorAccount, reinstateDoctorAccount } from "@/app/actions/admin";

type TabId =
  | "overview"
  | "patients"
  | "prescriptions"
  | "subscription"
  | "access"
  | "audit";

export function DoctorManagementClient({
  initialDetail,
  initialPatients,
  initialPrescriptions,
}: {
  initialDetail: any;
  initialPatients: any;
  initialPrescriptions: any;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const { doctor, statistics, subscription, subscriptionHistory, auditLogs } = initialDetail;

  // Patients tab state
  const [patientData, setPatientData] = useState(initialPatients);
  const [patientQuery, setPatientQuery] = useState("");
  const [patientPage, setPatientPage] = useState(1);

  // Prescriptions tab state
  const [rxData, setRxData] = useState(initialPrescriptions);
  const [rxQuery, setRxQuery] = useState("");
  const [rxPage, setRxPage] = useState(1);

  // Subscription controls state
  const [selectedPlan, setSelectedPlan] = useState<PlanCode>(
    (subscription.planCode as PlanCode) || "PRO_MONTHLY"
  );
  const [extendDays, setExtendDays] = useState(30);
  const [customExpiryDate, setCustomExpiryDate] = useState(
    subscription.expiryAt ? new Date(subscription.expiryAt).toISOString().slice(0, 10) : ""
  );
  const [lockHours, setLockHours] = useState(24);

  const runAction = async (fn: () => Promise<{ message?: string }>) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fn();
      setFeedback({ type: "success", text: res.message || "Action completed." });
      router.refresh();
    } catch (err: any) {
      setFeedback({ type: "error", text: err?.message || "Operation failed." });
    } finally {
      setBusy(false);
    }
  };

  const loadPatients = async (q: string, p: number) => {
    setBusy(true);
    try {
      const res = await getDoctorScopedPatients(doctor.id, q, p, 15);
      setPatientData(res);
      setPatientPage(p);
    } finally {
      setBusy(false);
    }
  };

  const loadPrescriptions = async (q: string, p: number) => {
    setBusy(true);
    try {
      const res = await getDoctorScopedPrescriptions(doctor.id, q, p, 15);
      setRxData(res);
      setRxPage(p);
    } finally {
      setBusy(false);
    }
  };

  const isSuper = doctor.role === "SUPER_ADMIN";

  const statusBadge =
    doctor.accountStatus === "active" ? (
      <Badge variant="success">ACTIVE</Badge>
    ) : doctor.accountStatus === "suspended" ? (
      <Badge variant="danger">SUSPENDED</Badge>
    ) : doctor.accountStatus === "rejected" ? (
      <Badge variant="danger">REJECTED</Badge>
    ) : (
      <Badge variant="warning">PENDING</Badge>
    );

  const subBadge =
    subscription.effectiveStatus === "SUSPENDED" ? (
      <Badge variant="danger">Suspended</Badge>
    ) : subscription.effectiveStatus === "EXPIRED" ? (
      <Badge variant="danger">Expired</Badge>
    ) : subscription.effectiveStatus === "EXPIRING_SOON" ? (
      <Badge variant="warning">Expiring Soon ({subscription.daysRemaining}d)</Badge>
    ) : (
      <Badge variant="success">Active</Badge>
    );

  return (
    <div className="space-y-6 pb-12">
      {/* Top Breadcrumb + Header */}
      <div className="space-y-3">
        <Link
          href="/admin"
          className="inline-flex items-center text-xs font-bold text-[#1E50DE] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5 mr-1.5" />
          Back to All Practitioners
        </Link>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div className="h-14 w-14 rounded-2xl bg-[#1E50DE] text-white font-black text-lg flex items-center justify-center shrink-0">
              {doctor.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-[#2B3674] truncate">
                  {doctor.name}
                </h1>
                {statusBadge}
                {doctor.emailVerified ? (
                  <Badge variant="success">Email Verified</Badge>
                ) : (
                  <Badge variant="warning">Unverified</Badge>
                )}
                {subBadge}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                {doctor.clinicName} • <span className="font-mono text-xs">{doctor.id}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
              {subscription.planName} ({subscription.planType})
            </span>
            {subscription.paidFeaturesRestricted && (
              <Badge variant="danger">Paid Features Restricted</Badge>
            )}
            {doctor.loginDisabledUntil && new Date(doctor.loginDisabledUntil) > new Date() && (
              <Badge variant="warning">Login Locked</Badge>
            )}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            feedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : "bg-rose-50 border-rose-200 text-rose-900"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 overflow-x-auto pb-1">
        {(
          [
            { id: "overview", label: "Overview", icon: Activity },
            { id: "patients", label: `Patients (${statistics.totalPatients})`, icon: Users },
            { id: "prescriptions", label: `Prescriptions (${statistics.totalPrescriptions})`, icon: FileText },
            { id: "subscription", label: "Subscription & Plans", icon: CreditCard },
            { id: "access", label: "Access Control", icon: Lock },
            { id: "audit", label: "Activity & Audit History", icon: History },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all min-h-[42px] ${
                active
                  ? "bg-[#1E50DE] text-white shadow-xs"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & CLINICAL STATISTICS */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: "Total Patients", value: statistics.totalPatients, tone: "blue" },
              { label: "Total Prescriptions", value: statistics.totalPrescriptions, tone: "emerald" },
              { label: "Total Visits", value: statistics.totalVisits, tone: "indigo" },
              { label: "Active Patients (90d)", value: statistics.activePatients, tone: "teal" },
              { label: "Rx This Month", value: statistics.prescriptionsThisMonth, tone: "amber" },
              { label: "New Patients (Mo)", value: statistics.newPatientsThisMonth, tone: "slate" },
            ].map((stat) => (
              <Card key={stat.label} className="border-slate-200">
                <CardContent className="p-4">
                  <p className="text-[11px] font-bold uppercase text-slate-500">{stat.label}</p>
                  <p className="text-2xl font-black text-[#2B3674] mt-1">{stat.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-[#2B3674]">
                Practitioner & Clinic Profile
              </CardTitle>
              <CardDescription className="text-xs">
                Verified identity, clinic metadata, and timestamps
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Doctor Name</span>
                <p className="font-bold text-slate-900 mt-0.5">{doctor.name}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Clinic Name</span>
                <p className="font-bold text-slate-900 mt-0.5">{doctor.clinicName}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Email</span>
                <p className="text-slate-800 mt-0.5 break-all">{doctor.email}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Phone</span>
                <p className="text-slate-800 mt-0.5">{doctor.phone || "—"}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Registration Number</span>
                <p className="font-mono text-slate-800 mt-0.5">{doctor.registrationNumber || "—"}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Qualifications</span>
                <p className="text-slate-800 mt-0.5">{doctor.qualification || "—"}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Account Created</span>
                <p className="text-slate-800 mt-0.5">{formatDate(doctor.createdAt)}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Last Login</span>
                <p className="text-slate-800 mt-0.5">
                  {doctor.lastLoginAt ? new Date(doctor.lastLoginAt).toLocaleString() : "Never"}
                </p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400">Last Activity</span>
                <p className="text-slate-800 mt-0.5">
                  {doctor.lastActivityAt ? new Date(doctor.lastActivityAt).toLocaleString() : "—"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: DOCTOR-SCOPED PATIENTS */}
      {activeTab === "patients" && (
        <Card className="border-slate-200">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-bold text-[#2B3674]">
                Doctor-Scoped Patients ({patientData.total})
              </CardTitle>
              <CardDescription className="text-xs">
                Strictly isolated to {doctor.name}&apos;s workspace — never mixed into Super Admin clinical records.
              </CardDescription>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadPatients(patientQuery, 1);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={patientQuery}
                  onChange={(e) => setPatientQuery(e.target.value)}
                  placeholder="Search patient..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50"
                />
              </div>
              <Button type="submit" size="sm" variant="secondary" disabled={busy}>
                Search
              </Button>
            </form>
          </CardHeader>
          <CardContent className="p-0">
            {patientData.patients.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No patients found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-y border-slate-200 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="py-2.5 px-4">Patient Name</th>
                      <th className="py-2.5 px-4">Patient ID</th>
                      <th className="py-2.5 px-4">Registration Date</th>
                      <th className="py-2.5 px-4">Total Visits</th>
                      <th className="py-2.5 px-4">Prescriptions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {patientData.patients.map((p: any) => (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-bold text-slate-900">{p.name}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-600">{p.patientNumber}</td>
                        <td className="py-2.5 px-4 text-slate-600">{formatDate(p.createdAt)}</td>
                        <td className="py-2.5 px-4 text-slate-700">{p.totalVisits}</td>
                        <td className="py-2.5 px-4 font-semibold text-emerald-700">{p.prescriptionCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {patientData.totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-slate-100 text-xs">
                <span>
                  Page {patientPage} of {patientData.totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={patientPage <= 1 || busy}
                    onClick={() => loadPatients(patientQuery, patientPage - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={patientPage >= patientData.totalPages || busy}
                    onClick={() => loadPatients(patientQuery, patientPage + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 3: DOCTOR-SCOPED PRESCRIPTIONS */}
      {activeTab === "prescriptions" && (
        <Card className="border-slate-200">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-sm font-bold text-[#2B3674]">
                Doctor-Scoped Prescriptions ({rxData.total})
              </CardTitle>
              <CardDescription className="text-xs">
                Administrative metadata view scoped strictly to {doctor.name} (audit-logged).
              </CardDescription>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadPrescriptions(rxQuery, 1);
              }}
              className="flex items-center gap-2"
            >
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={rxQuery}
                  onChange={(e) => setRxQuery(e.target.value)}
                  placeholder="Search Rx or patient..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50"
                />
              </div>
              <Button type="submit" size="sm" variant="secondary" disabled={busy}>
                Search
              </Button>
            </form>
          </CardHeader>
          <CardContent className="p-0">
            {rxData.prescriptions.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No prescriptions found.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-y border-slate-200 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="py-2.5 px-4">Prescription No</th>
                      <th className="py-2.5 px-4">Patient Name</th>
                      <th className="py-2.5 px-4">Created</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Last Updated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rxData.prescriptions.map((rx: any) => (
                      <tr key={rx.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono font-bold text-slate-900">
                          {rx.prescriptionNumber}
                        </td>
                        <td className="py-2.5 px-4 text-slate-800">{rx.patientName}</td>
                        <td className="py-2.5 px-4 text-slate-600">{formatDate(rx.createdAt)}</td>
                        <td className="py-2.5 px-4">
                          <Badge variant="default">{rx.status}</Badge>
                        </td>
                        <td className="py-2.5 px-4 text-slate-500">{formatDate(rx.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {rxData.totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-slate-100 text-xs">
                <span>
                  Page {rxPage} of {rxData.totalPages}
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={rxPage <= 1 || busy}
                    onClick={() => loadPrescriptions(rxQuery, rxPage - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={rxPage >= rxData.totalPages || busy}
                    onClick={() => loadPrescriptions(rxQuery, rxPage + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 4: SUBSCRIPTION & PLANS */}
      {activeTab === "subscription" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 border-slate-200">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-[#2B3674]">
                Current Subscription & Entitlements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Current Plan</span>
                  <p className="font-bold text-slate-900 mt-0.5">{subscription.planName}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Plan Type</span>
                  <p className="font-bold text-slate-900 mt-0.5">{subscription.planType}</p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Status</span>
                  <div className="mt-1">{subBadge}</div>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Days Remaining</span>
                  <p className="font-bold text-slate-900 mt-0.5">
                    {subscription.daysRemaining !== null ? `${subscription.daysRemaining} days` : "Unlimited (Free)"}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Start Date</span>
                  <p className="text-slate-800 mt-0.5">
                    {subscription.startAt ? formatDate(subscription.startAt) : "—"}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Expiry Date</span>
                  <p className="text-slate-800 mt-0.5">
                    {subscription.expiryAt ? formatDate(subscription.expiryAt) : "No expiry"}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-slate-400">Server-Enforced Features</span>
                <ul className="space-y-1">
                  <li>Daily Prescriptions: {subscription.dailyPrescriptionLimit ?? "Unlimited"}</li>
                  <li>Clean Letterhead: {subscription.features.cleanLetterhead ? "Enabled" : "Watermarked"}</li>
                  <li>QR Verification: {subscription.features.qrVerification ? "Enabled" : "Disabled"}</li>
                  <li>Custom Themes: {subscription.features.customThemes ? "Enabled" : "Disabled"}</li>
                  <li>Export Records: {subscription.features.exportRecords ? "Enabled" : "Disabled"}</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7 border-slate-200">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-[#2B3674]">
                Subscription Administrative Actions
              </CardTitle>
              <CardDescription className="text-xs">
                Clinical records are always preserved across plan changes or expiry.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-600 block">Select Plan</label>
                  <select
                    value={selectedPlan}
                    onChange={(e) => setSelectedPlan(e.target.value as PlanCode)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  >
                    {Object.values(PLAN_CATALOG).map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name} ({p.planType})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    disabled={busy}
                    onClick={() =>
                      runAction(() =>
                        activateDoctorSubscription({
                          doctorId: doctor.id,
                          planCode: selectedPlan,
                        })
                      )
                    }
                    className="bg-[#1E50DE] text-white font-bold"
                  >
                    Activate / Renew
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      runAction(() =>
                        changeDoctorPlan({
                          doctorId: doctor.id,
                          planCode: selectedPlan,
                        })
                      )
                    }
                  >
                    Change Plan
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-600 block">Extend by Days</label>
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={extendDays}
                    onChange={(e) => setExtendDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
                <div className="flex items-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      runAction(() =>
                        extendDoctorSubscription({
                          doctorId: doctor.id,
                          additionalDays: extendDays,
                        })
                      )
                    }
                  >
                    Extend Subscription
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-600 block">Set Exact Expiry Date</label>
                  <input
                    type="date"
                    value={customExpiryDate}
                    onChange={(e) => setCustomExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
                <div className="flex items-end">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy || !customExpiryDate}
                    onClick={() =>
                      runAction(() =>
                        setDoctorSubscriptionExpiry({
                          doctorId: doctor.id,
                          expiryDateIso: new Date(`${customExpiryDate}T23:59:59Z`).toISOString(),
                        })
                      )
                    }
                  >
                    Set Expiry Date
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    if (!confirm(`Move ${doctor.name} to Free Plan?`)) return;
                    runAction(() =>
                      changeDoctorPlan({
                        doctorId: doctor.id,
                        planCode: "FREE",
                        reason: "Moved to Free Plan by Super Admin",
                      })
                    );
                  }}
                >
                  Move to Free Plan
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  disabled={busy}
                  onClick={() => {
                    const reason = prompt(`Enter reason for revoking paid access for ${doctor.name}:`);
                    if (!reason?.trim()) return;
                    runAction(() =>
                      revokeDoctorPaidAccess({
                        doctorId: doctor.id,
                        reason: reason.trim(),
                      })
                    );
                  }}
                >
                  Revoke Paid Access
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 5: ACCESS CONTROL */}
      {activeTab === "access" && (
        <Card className="border-slate-200">
          <CardHeader>
            <CardTitle className="text-sm font-bold text-[#2B3674]">
              Account Access Control
            </CardTitle>
            <CardDescription className="text-xs">
              Suspension blocks clinical access without deleting or modifying any clinical records.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            {isSuper ? (
              <p className="text-slate-500 italic">Primary Super Admin account is protected from suspension or lockouts.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900">Account Suspension & Reactivation</h4>
                  <div className="flex flex-wrap gap-2">
                    {doctor.accountStatus === "active" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        disabled={busy}
                        onClick={() => {
                          const reason = prompt(`Enter suspension reason for ${doctor.name}:`);
                          if (!reason?.trim()) return;
                          runAction(() => suspendDoctorAccount(doctor.id, reason.trim()));
                        }}
                      >
                        <UserX className="h-3.5 w-3.5 mr-1.5" />
                        Suspend Account
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="primary"
                        disabled={busy}
                        onClick={() => {
                          if (!confirm(`Reactivate ${doctor.name}? Access will reflect current subscription.`)) return;
                          runAction(() => reinstateDoctorAccount(doctor.id));
                        }}
                        className="bg-emerald-600 text-white font-bold"
                      >
                        <UserCheck className="h-3.5 w-3.5 mr-1.5" />
                        Reactivate Account
                      </Button>
                    )}

                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        if (!confirm(`Revoke all active sessions for ${doctor.name}?`)) return;
                        runAction(() => revokeDoctorSessions(doctor.id));
                      }}
                    >
                      <KeyRound className="h-3.5 w-3.5 mr-1.5" />
                      Revoke Active Sessions
                    </Button>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                  <h4 className="font-bold text-slate-900">Temporary Login Lock & Paid Feature Gate</h4>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={720}
                      value={lockHours}
                      onChange={(e) => setLockHours(Number(e.target.value))}
                      className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <span className="text-slate-500">hours</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        const reason = prompt(`Reason to temporarily disable login for ${doctor.name}:`);
                        if (!reason?.trim()) return;
                        runAction(() =>
                          setDoctorTemporaryLoginLock({
                            doctorId: doctor.id,
                            lockHours,
                            reason: reason.trim(),
                          })
                        );
                      }}
                    >
                      <Ban className="h-3.5 w-3.5 mr-1.5" />
                      Temporarily Disable Login
                    </Button>
                    {doctor.loginDisabledUntil && new Date(doctor.loginDisabledUntil) > new Date() && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        onClick={() =>
                          runAction(() =>
                            setDoctorTemporaryLoginLock({
                              doctorId: doctor.id,
                              lockHours: null,
                              reason: "Login restored by Super Admin",
                            })
                          )
                        }
                      >
                        Restore Login
                      </Button>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
                    {doctor.paidFeaturesRestricted ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        disabled={busy}
                        onClick={() =>
                          runAction(() =>
                            setDoctorPaidFeatureRestriction({
                              doctorId: doctor.id,
                              restricted: false,
                            })
                          )
                        }
                      >
                        Restore Access (Paid Features)
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => {
                          const reason = prompt(`Reason to restrict paid features for ${doctor.name}:`);
                          if (!reason?.trim()) return;
                          runAction(() =>
                            setDoctorPaidFeatureRestriction({
                              doctorId: doctor.id,
                              restricted: true,
                              reason: reason.trim(),
                            })
                          );
                        }}
                      >
                        Restrict Paid Features
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 6: ACTIVITY & AUDIT HISTORY */}
      {activeTab === "audit" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-[#2B3674]">
                Subscription History ({subscriptionHistory.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0 text-xs">
              {subscriptionHistory.length === 0 ? (
                <div className="p-6 text-center text-slate-400">No subscription changes recorded.</div>
              ) : (
                subscriptionHistory.map((item: any) => (
                  <div key={item.id} className="p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900">{item.action}</span>
                      <span className="text-[11px] text-slate-500">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-700">
                      {item.previousPlan || "—"} ({item.previousStatus || "—"}) →{" "}
                      <strong>
                        {item.newPlan} ({item.newStatus})
                      </strong>
                    </p>
                    {item.reason && <p className="text-slate-500">Reason: {item.reason}</p>}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle className="text-sm font-bold text-[#2B3674]">
                Immutable Audit History ({auditLogs.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-slate-100 p-0 text-xs">
              {auditLogs.length === 0 ? (
                <div className="p-6 text-center text-slate-400">No audit entries for this doctor.</div>
              ) : (
                auditLogs.map((log: any) => (
                  <div key={log.id} className="p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-slate-900">{log.eventType}</span>
                      <Badge variant={log.outcome === "SUCCESS" ? "success" : "danger"}>
                        {log.outcome}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {new Date(log.createdAt).toLocaleString()} • Actor: {log.actorUid}
                    </p>
                    {log.metadata && (
                      <p className="font-mono text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded break-all">
                        {log.metadata}
                      </p>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
