"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  signInWithGooglePopup,
  signInWithEmail,
  signUpWithEmail,
  signOutFirebaseUser,
} from "@/lib/firebase";
import {
  Crown,
  ShieldCheck,
  Lock,
  Mail,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  User,
} from "lucide-react";

export default function SetupSuperAdminPage() {
  const router = useRouter();
  const [statusLoading, setStatusLoading] = useState(true);
  const [initialized, setInitialized] = useState<boolean>(true);
  const [secretConfigured, setSecretConfigured] = useState<boolean>(false);

  const [authMode, setAuthMode] = useState<"google" | "email">("google");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [bootstrapSecret, setBootstrapSecret] = useState("");

  const [verifiedIdentity, setVerifiedIdentity] = useState<{
    email: string;
    idToken: string;
    name?: string | null;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/bootstrap-super-admin")
      .then((r) => r.json())
      .then((d) => {
        setInitialized(Boolean(d.initialized));
        setSecretConfigured(Boolean(d.bootstrapSecretConfigured));
      })
      .catch(() => setInitialized(true))
      .finally(() => setStatusLoading(false));
  }, []);

  const handleGoogleAuth = async () => {
    setError(null);
    try {
      const user = await signInWithGooglePopup();
      if (!user.emailVerified) {
        throw new Error("Google email verification is required.");
      }
      const idToken = await user.getIdToken(true);
      setVerifiedIdentity({ email: user.email || "", idToken, name: user.displayName });
      if (!fullName && user.displayName) setFullName(user.displayName);
    } catch (err: any) {
      setError(err?.message || "Google authentication failed.");
    }
  };

  const handleEmailAuth = async () => {
    setError(null);
    setInfo(null);
    try {
      if (!email || !password) {
        throw new Error("Enter administrator email and password first.");
      }
      let user;
      try {
        user = await signInWithEmail(email.trim().toLowerCase(), password);
      } catch (e: any) {
        if (e?.code === "auth/user-not-found" || e?.code === "auth/invalid-credential") {
          user = await signUpWithEmail(email.trim().toLowerCase(), password, fullName.trim() || "Super Admin");
          setInfo("Account created and verification email dispatched. Verify your inbox, then re-authenticate.");
          return;
        }
        throw e;
      }

      if (!user.emailVerified) {
        setInfo("Please verify your email link in your inbox before completing bootstrap.");
        return;
      }

      const idToken = await user.getIdToken(true);
      setVerifiedIdentity({ email: user.email || "", idToken, name: user.displayName });
    } catch (err: any) {
      setError(err?.message || "Email authentication failed.");
    }
  };

  const handleBootstrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedIdentity?.idToken) {
      setError("Please verify your Google or Email identity first.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/bootstrap-super-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken: verifiedIdentity.idToken,
          bootstrapSecret: bootstrapSecret.trim(),
          fullName: fullName.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Bootstrap rejected.");
      }

      router.push(data.redirectTo || "/admin");
      router.refresh();
    } catch (err: any) {
      await signOutFirebaseUser().catch(() => {});
      setError(err?.message || "Super Admin initialization failed.");
      setSubmitting(false);
    }
  };

  if (statusLoading) {
    return (
      <div className="min-h-screen bg-[#070F1E] text-white flex items-center justify-center p-4">
        <p className="text-sm text-slate-300">Checking initialization state...</p>
      </div>
    );
  }

  if (initialized) {
    return (
      <div className="min-h-screen bg-[#070F1E] text-slate-800 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-7 shadow-2xl space-y-4 text-center">
          <div className="h-14 w-14 rounded-2xl bg-slate-100 text-slate-700 mx-auto flex items-center justify-center">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-black text-slate-900">Bootstrap Permanently Disabled</h1>
          <p className="text-xs text-slate-600 leading-relaxed">
            An initial Super Administrator has already been initialized for HomeoRX. Public bootstrap endpoints are permanently locked.
          </p>
          <Link href="/login" className="block">
            <button
              type="button"
              className="w-full py-3 rounded-xl bg-slate-900 text-white text-xs font-bold"
            >
              Return to Sign In
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070F1E] text-slate-800 flex items-center justify-center p-4">
      <div className="max-w-lg w-full bg-white rounded-[32px] p-7 shadow-2xl border border-slate-200 space-y-5">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="h-11 w-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Crown className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900">
              One-Time Super Admin Bootstrap
            </h1>
            <p className="text-xs text-slate-500">
              Requires a verified Firebase account &amp; server bootstrap secret
            </p>
          </div>
        </div>

        {!secretConfigured && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            Server variable <code className="font-mono font-bold">SUPER_ADMIN_BOOTSTRAP_SECRET</code> must be configured in your deployment environment before initializing.
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {info && (
          <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs">
            {info}
          </div>
        )}

        {/* Step 1: Verify Identity */}
        <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-800">
              1. Verify Administrator Identity
            </span>
            <div className="flex gap-1 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setAuthMode("google")}
                className={`px-2 py-1 rounded-lg ${authMode === "google" ? "bg-slate-900 text-white" : "text-slate-600"}`}
              >
                Google
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("email")}
                className={`px-2 py-1 rounded-lg ${authMode === "email" ? "bg-slate-900 text-white" : "text-slate-600"}`}
              >
                Verified Email
              </button>
            </div>
          </div>

          {verifiedIdentity ? (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl text-xs font-bold text-emerald-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Verified: {verifiedIdentity.email}</span>
            </div>
          ) : authMode === "google" ? (
            <button
              type="button"
              onClick={handleGoogleAuth}
              className="w-full py-2.5 px-4 rounded-xl bg-white border border-slate-300 hover:border-blue-500 text-xs font-bold text-slate-800 flex items-center justify-center gap-2"
            >
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              <span>Authenticate Super Admin with Google</span>
            </button>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@domain.com"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
                />
              </div>
              <button
                type="button"
                onClick={handleEmailAuth}
                className="w-full py-2 rounded-xl bg-slate-800 text-white text-xs font-bold"
              >
                Authenticate / Verify Email
              </button>
            </div>
          )}
        </div>

        {/* Step 2: Bootstrap Secret */}
        <form onSubmit={handleBootstrapSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">Administrator Display Name</label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. Noor ul Qamar"
                className="w-full pl-10 pr-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700">
              One-Time Server Bootstrap Secret <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={bootstrapSecret}
                onChange={(e) => setBootstrapSecret(e.target.value)}
                placeholder="Enter SUPER_ADMIN_BOOTSTRAP_SECRET"
                className="w-full pl-10 pr-3 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !verifiedIdentity || !secretConfigured}
            className="w-full py-3 px-4 rounded-xl bg-[#1E50DE] hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-2"
          >
            <span>{submitting ? "Initializing Super Admin..." : "Initialize First Super Admin"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
