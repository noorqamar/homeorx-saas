"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  signInWithGooglePopup,
  signInWithGoogleRedirect,
  checkRedirectLoginResult,
  signUpWithEmail,
  signOutFirebaseUser,
  isFirebaseConfigured,
} from "@/lib/firebase";
import {
  HeartPulse,
  Lock,
  Mail,
  User,
  Building2,
  Phone,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  Clock,
  LogIn,
  Eye,
  EyeOff,
  GraduationCap,
  MapPin,
  Globe,
} from "lucide-react";

interface GoogleIdentityState {
  uid: string;
  email: string;
  displayName?: string | null;
  idToken: string;
}

export default function RegisterPage() {
  const [authMethod, setAuthMethod] = useState<"email" | "google">("email");
  const [googleIdentity, setGoogleIdentity] = useState<GoogleIdentityState | null>(null);

  const [formData, setFormData] = useState({
    fullName: "",
    professionalEmail: "",
    phone: "",
    qualification: "",
    registrationNumber: "",
    clinicName: "",
    clinicAddress: "",
    country: "Pakistan",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleConnecting, setIsGoogleConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [popupBlocked, setPopupBlocked] = useState(false);

  // Restore Google Sign-In identity after redirect flow
  useEffect(() => {
    let isMounted = true;
    const restoreGoogle = async () => {
      if (!isFirebaseConfigured()) return;
      try {
        const user = await checkRedirectLoginResult();
        if (user && user.email && isMounted) {
          const idToken = await user.getIdToken(true);
          setAuthMethod("google");
          setGoogleIdentity({
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            idToken,
          });
          setFormData((prev) => ({
            ...prev,
            fullName: prev.fullName || user.displayName || "",
            professionalEmail: prev.professionalEmail || user.email || "",
          }));
        }
      } catch (err: any) {
        if (isMounted) setError(err?.message || "Failed to retrieve Google sign-in result.");
      }
    };
    restoreGoogle();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleConnectGoogle = async () => {
    setIsGoogleConnecting(true);
    setError(null);
    setPopupBlocked(false);

    try {
      const user = await signInWithGooglePopup();
      if (!user.email) {
        throw new Error("Could not retrieve a verified email from Google.");
      }
      const idToken = await user.getIdToken(true);
      setAuthMethod("google");
      setGoogleIdentity({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        idToken,
      });
      setFormData((prev) => ({
        ...prev,
        fullName: prev.fullName || user.displayName || "",
        professionalEmail: prev.professionalEmail || user.email || "",
      }));
    } catch (err: any) {
      const code = err?.code || "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request" ||
        err?.message?.includes("popup-blocked")
      ) {
        setPopupBlocked(true);
        setError("Google popup was blocked or interrupted. Click below to verify your Google account directly.");
      } else {
        setError(err?.message || "Google authentication failed.");
      }
    } finally {
      setIsGoogleConnecting(false);
    }
  };

  const handleGoogleRedirect = async () => {
    setIsGoogleConnecting(true);
    setError(null);
    try {
      await signInWithGoogleRedirect();
    } catch (err: any) {
      setError(err?.message || "Failed to redirect to Google sign-in.");
      setIsGoogleConnecting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      let idToken = "";

      if (authMethod === "google") {
        if (!googleIdentity?.idToken) {
          throw new Error("Please connect and verify your Google account first.");
        }
        idToken = googleIdentity.idToken;
      } else {
        if (!formData.password || formData.password.length < 8) {
          throw new Error("Password must be at least 8 characters long.");
        }
        const user = await signUpWithEmail(
          formData.professionalEmail.trim().toLowerCase(),
          formData.password,
          formData.fullName.trim()
        );
        idToken = await user.getIdToken(true);
      }

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idToken,
          fullName: formData.fullName.trim(),
          professionalEmail: formData.professionalEmail.trim().toLowerCase(),
          phone: formData.phone.trim(),
          qualification: formData.qualification.trim(),
          registrationNumber: formData.registrationNumber.trim(),
          clinicName: formData.clinicName.trim(),
          clinicAddress: formData.clinicAddress.trim(),
          country: formData.country.trim(),
        }),
      });

      const data = await res.json();

      // Always sign out pending user from Firebase client so no active session remains
      await signOutFirebaseUser().catch(() => {});

      if (!res.ok) {
        throw new Error(data?.error || "Registration submission failed.");
      }

      setSubmittedMessage(
        data.message ||
          "Your registration has been submitted successfully. Your account is pending Super Admin approval. You will receive access once your application has been approved."
      );
    } catch (err: any) {
      if (err?.code === "auth/email-already-in-use") {
        setError("An authentication account already exists with this email. Please sign in or link Google.");
      } else if (err?.code === "auth/weak-password") {
        setError("Please choose a stronger password (minimum 8 characters recommended).");
      } else {
        setError(err?.message || "Unable to complete registration. Please check all fields.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (submittedMessage) {
    return (
      <div className="min-h-screen relative overflow-x-hidden bg-[#070F1E] text-slate-800 flex items-center justify-center p-4">
        <div className="fixed inset-0 z-0 pointer-events-none">
          <img
            src="/images/clinic-bg.jpg"
            alt="Modern Hospital Clinic Interior"
            className="w-full h-full object-cover object-center filter brightness-[0.72] contrast-[1.15]"
          />
          <div className="absolute inset-0 bg-gradient-to-tr from-[#050C1A]/95 via-[#091832]/88 to-[#0E284E]/82 backdrop-blur-[2px]" />
        </div>

        <div className="w-full max-w-lg relative z-10 text-center">
          <div className="bg-white/95 backdrop-blur-2xl rounded-[32px] p-8 shadow-[0_20px_60px_rgba(0,0,0,0.4)] border border-white/80 space-y-5">
            <div className="inline-flex h-20 w-20 rounded-full bg-emerald-50 text-emerald-600 items-center justify-center border border-emerald-200 shadow-md mx-auto">
              <CheckCircle2 className="h-10 w-10 text-emerald-600" />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl font-extrabold tracking-tight text-[#2B3674]">
                Registration Submitted Successfully
              </h1>
              <p className="text-xs font-bold text-amber-700 uppercase tracking-wide flex items-center justify-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                <span>Pending Super Admin Approval</span>
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-100 text-slate-700 text-xs sm:text-sm leading-relaxed space-y-2.5 text-left">
              <p className="font-semibold text-slate-900">{submittedMessage}</p>
              <p className="text-xs text-slate-600">
                Clinic Registered: <strong>{formData.clinicName}</strong> ({formData.country})
              </p>
              {authMethod === "email" && (
                <p className="text-xs text-[#1E50DE] font-medium">
                  A verification email was sent to <strong>{formData.professionalEmail}</strong>. Please verify your email inbox so your account can be activated immediately after approval.
                </p>
              )}
            </div>

            <Link href="/login" className="block">
              <button
                type="button"
                className="w-full py-3.5 px-4 rounded-xl font-bold bg-[#1E50DE] hover:bg-blue-700 text-white shadow-md transition-all flex items-center justify-center gap-2"
              >
                <LogIn className="h-4 w-4" />
                <span>Return to Sign In</span>
              </button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-x-hidden bg-[#070F1E] text-slate-800 flex items-center justify-center selection:bg-blue-500 selection:text-white">
      <div className="fixed inset-0 z-0 pointer-events-none">
        <img
          src="/images/clinic-bg.jpg"
          alt="Modern Hospital Clinic Interior"
          className="w-full h-full object-cover object-center filter brightness-[0.72] contrast-[1.15]"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#050C1A]/95 via-[#091832]/88 to-[#0E284E]/82 backdrop-blur-[2px]" />
      </div>

      <div className="w-full max-w-2xl relative z-10 space-y-5 my-8 px-4 sm:px-6">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-gradient-to-tr from-[#1E50DE] to-blue-500 text-white shadow-xl shadow-blue-500/25 mb-1">
            <HeartPulse className="h-7 w-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Doctor & Clinic Registration
          </h1>
          <p className="text-xs text-slate-300 font-medium max-w-md mx-auto">
            Apply for a verified practitioner workspace on HomeoRX Clinical Operating System
          </p>
        </div>

        <div className="bg-white/95 backdrop-blur-2xl rounded-[32px] p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.4)] border border-white/80 space-y-5">
          {/* Auth Mode Selector */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setAuthMethod("email")}
              className={`py-2.5 px-3 rounded-xl transition-all cursor-pointer ${
                authMethod === "email"
                  ? "bg-white text-[#1E50DE] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Email & Password Registration
            </button>
            <button
              type="button"
              onClick={() => setAuthMethod("google")}
              className={`py-2.5 px-3 rounded-xl transition-all cursor-pointer ${
                authMethod === "google"
                  ? "bg-white text-[#1E50DE] shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Google Verified Registration
            </button>
          </div>

          {error && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="font-medium leading-relaxed">{error}</p>
            </div>
          )}

          {popupBlocked && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 space-y-2">
              <p className="text-xs">Popup blocked. Verify Google identity directly:</p>
              <button
                type="button"
                onClick={handleGoogleRedirect}
                className="w-full py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold"
              >
                Continue Direct Google Verification
              </button>
            </div>
          )}

          {/* Google Account Verification Block */}
          {authMethod === "google" && (
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#2B3674]">
                  Verified Google Account
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-[#1E50DE]">
                  Identity Captured from OAuth
                </span>
              </div>

              {googleIdentity ? (
                <div className="flex items-center justify-between gap-2 bg-white p-3 rounded-xl border border-emerald-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {googleIdentity.email}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleConnectGoogle}
                    className="text-[11px] font-bold text-[#1E50DE] hover:underline shrink-0"
                  >
                    Switch Account
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  disabled={isGoogleConnecting}
                  className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-50 border-2 border-[#1E50DE]/25 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4 text-[#1E50DE]" />
                  <span>
                    {isGoogleConnecting ? "Connecting Google Account..." : "Verify & Connect Google Account"}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Required Registration Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    name="fullName"
                    required
                    value={formData.fullName}
                    onChange={handleChange}
                    placeholder="Dr. Tariq Mahmood"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Professional Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="email"
                    name="professionalEmail"
                    required
                    value={formData.professionalEmail}
                    onChange={handleChange}
                    placeholder="doctor@clinic.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="tel"
                    name="phone"
                    required
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+92 300 1234567"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Professional Qualification <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    name="qualification"
                    required
                    value={formData.qualification}
                    onChange={handleChange}
                    placeholder="D.H.M.S, B.H.M.S, M.D (Hom)"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Medical Registration Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <FileCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    name="registrationNumber"
                    required
                    value={formData.registrationNumber}
                    onChange={handleChange}
                    placeholder="e.g. NCH-REG-2026-1049"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Clinic Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    name="clinicName"
                    required
                    value={formData.clinicName}
                    onChange={handleChange}
                    placeholder="Al-Shifa Homeopathic Clinic"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Clinic Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    name="clinicAddress"
                    required
                    value={formData.clinicAddress}
                    onChange={handleChange}
                    placeholder="Street, Sector / Avenue, City"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Country <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    name="country"
                    required
                    value={formData.country}
                    onChange={handleChange}
                    placeholder="Pakistan"
                    className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] outline-none"
                  />
                </div>
              </div>
            </div>

            {authMethod === "email" && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  Create Password (minimum 8 characters) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    required
                    minLength={8}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="At least 8 characters"
                    className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || (authMethod === "google" && !googleIdentity)}
              className="w-full py-3.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-extrabold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-2 mt-2 cursor-pointer"
            >
              <span>
                {isLoading ? "Submitting Application..." : "Submit Doctor Registration for Approval"}
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-500 font-medium">
              Already have an approved clinic?{" "}
              <Link href="/login" className="font-bold text-[#1E50DE] hover:underline ml-1">
                Sign In to Workspace
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
