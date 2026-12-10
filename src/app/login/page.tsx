"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { startAuthentication } from "@simplewebauthn/browser";
import {
  signInWithGoogleSmart,
  resolveGoogleRedirectSession,
  waitForRestoredAuthUser,
  hasPendingGoogleRedirect,
  clearPendingGoogleRedirect,
  consumePendingRedirectDestination,
  formatFirebaseAuthError,
  signInWithEmail,
  sendFirebasePasswordReset,
  resendCurrentUserVerification,
  signOutFirebaseUser,
  isFirebaseConfigured,
} from "@/lib/firebase";
import {
  broadcastOAuthPopupLifecycle,
  getAuthStageLabel,
  isAuthCancelledErrorCode,
  recordAuthDiagnostic,
  sanitizePostLoginPath,
  withAuthTimeout,
  type AuthFlowStage,
  type AuthMethod,
  type AuthTransport,
} from "@/lib/auth-flow";
import {
  HeartPulse,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  Clock,
  Ban,
  CheckCircle2,
  Stethoscope,
  FileText,
  Globe,
  UserPlus,
  KeyRound,
  X,
  Fingerprint,
} from "lucide-react";

type MfaMethods = {
  passkey: boolean;
  totp: boolean;
  recovery: boolean;
};

type AuthGateState =
  | { type: "none" }
  | { type: "pending_approval"; message: string }
  | { type: "rejected"; message: string; reason?: string | null }
  | { type: "suspended"; message: string }
  | { type: "email_not_verified"; message: string }
  | { type: "no_profile"; message: string }
  | { type: "mfa_required"; methods: MfaMethods };

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authStage, setAuthStage] = useState<AuthFlowStage>("IDLE");
  const [authMethod, setAuthMethod] = useState<AuthMethod>("google-popup");
  const [error, setError] = useState<string | null>(null);
  const [gateState, setGateState] = useState<AuthGateState>({ type: "none" });
  const sessionExchangedRef = useRef(false);
  const authInFlightRef = useRef(false);
  const authStartedAtRef = useRef<number>(Date.now());

  const isAuthBusy =
    authStage === "AUTHENTICATING" ||
    authStage === "VERIFYING_ACCOUNT" ||
    authStage === "VERIFYING_SESSION" ||
    authStage === "LOADING_WORKSPACE" ||
    authStage === "SUCCESS";
  const isGoogleLoading = isAuthBusy && authMethod !== "email";
  const isLoading = isAuthBusy && authMethod === "email";

  // Forgot Password modal state
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetStatus, setResetStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [verificationSentMsg, setVerificationSentMsg] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaUseRecovery, setMfaUseRecovery] = useState(false);
  const [isMfaVerifying, setIsMfaVerifying] = useState(false);

  const exchangeTokenForSession = async (
    idToken: string,
    method: AuthMethod = authMethod,
    transport: AuthTransport = method === "email" ? "password" : method === "google-redirect" ? "redirect" : "popup",
    popupClosedAfterAuth?: boolean,
    stageTimings?: {
      popupOpenMs?: number;
      googleAuthMs?: number;
      tokenFetchMs?: number;
    }
  ) => {
    setAuthStage("VERIFYING_SESSION");
    const elapsed = () => Date.now() - authStartedAtRef.current;
    const sessionStartedAt = Date.now();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    let res: Response;
    try {
      res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
        signal: controller.signal,
      });
    } catch (err: any) {
      if (err?.name === "AbortError") {
        recordAuthDiagnostic({
          method,
          stage: "VERIFYING_SESSION",
          transport,
          elapsedMs: elapsed(),
          firebaseErrorCode: "session/timeout",
          firebaseSucceeded: true,
          backendSessionSucceeded: false,
          workspaceResolved: false,
          outcome: "error",
        });
        setAuthStage("ERROR");
        setError("Session verification timed out. Please try again.");
        return false;
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }

    let data: any = {};
    try {
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const text = await res.text();
        data = text && !res.ok ? { error: text.slice(0, 200) } : {};
      }
    } catch {
      data = {};
    }

    if (!res.ok) {
      broadcastOAuthPopupLifecycle("AUTH_ABORT");
      await signOutFirebaseUser().catch(() => {});
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});

      recordAuthDiagnostic({
        method,
        stage: "VERIFYING_SESSION",
        transport,
        elapsedMs: elapsed(),
        firebaseErrorCode: data?.code || `http_${res.status}`,
        firebaseSucceeded: true,
        backendSessionSucceeded: false,
        workspaceResolved: false,
        outcome: "error",
      });

      setAuthStage("ERROR");
      switch (data?.code) {
        case "PENDING_APPROVAL":
          setGateState({
            type: "pending_approval",
            message:
              data.error ||
              "Your registration has been submitted successfully. Your account is pending Super Admin approval. You will receive access once your application has been approved.",
          });
          return false;
        case "REJECTED":
          setGateState({
            type: "rejected",
            message: data.error || "Your registration request was declined.",
            reason: data.rejectionReason,
          });
          return false;
        case "SUSPENDED":
          setGateState({
            type: "suspended",
            message: data.error || "This account has been suspended by the Super Administrator.",
          });
          return false;
        case "EMAIL_NOT_VERIFIED":
          setGateState({
            type: "email_not_verified",
            message:
              data.error ||
              "Please verify your email address via the link sent to your inbox before signing in.",
          });
          return false;
        case "NO_PROFILE":
          setGateState({
            type: "no_profile",
            message:
              data.error ||
              "Access Denied: This Google account is not registered or authorized to access HomeoRx. Please contact the clinic administrator.",
          });
          return false;
        default:
          setError(data?.error || "Authentication verification failed. Please try again.");
          return false;
      }
    }

    if (data?.mfaRequired) {
      recordAuthDiagnostic({
        method,
        stage: "VERIFYING_SESSION",
        transport,
        elapsedMs: elapsed(),
        firebaseSucceeded: true,
        backendSessionSucceeded: true,
        workspaceResolved: false,
        outcome: "progress",
      });
      setGateState({
        type: "mfa_required",
        methods: data.mfaMethods || { passkey: false, totp: false, recovery: false },
      });
      setAuthStage("IDLE");
      authInFlightRef.current = false;
      return false;
    }

    const sessionVerifyMs = Date.now() - sessionStartedAt;
    setAuthStage("LOADING_WORKSPACE");
    const savedDest = consumePendingRedirectDestination();
    let queryDest: string | null = null;
    try {
      queryDest = new URLSearchParams(window.location.search).get("callbackUrl");
    } catch {
      queryDest = null;
    }
    const destination = sanitizePostLoginPath(
      savedDest || queryDest,
      data.redirectTo || "/dashboard"
    );

    // Notify any same-origin /__/auth/handler popup to close immediately
    broadcastOAuthPopupLifecycle("AUTH_COMPLETE");

    setAuthStage("SUCCESS");
    recordAuthDiagnostic({
      method,
      stage: "SUCCESS",
      transport,
      elapsedMs: elapsed(),
      firebaseSucceeded: true,
      backendSessionSucceeded: true,
      workspaceResolved: true,
      popupClosedAfterAuth,
      stageTimings: {
        ...stageTimings,
        sessionVerifyMs,
      },
      outcome: "success",
    });

    router.replace(destination);
    setTimeout(() => {
      if (typeof window !== "undefined" && window.location.pathname === "/login") {
        window.location.assign(destination);
      }
    }, 1200);
    return true;
  };

  const handlePasskeyMfaVerify = async () => {
    setIsMfaVerifying(true);
    setError(null);
    try {
      const optRes = await fetch("/api/auth/mfa/passkey/auth/options", { method: "POST" });
      const options = await optRes.json();
      if (!optRes.ok) throw new Error(options?.error || "Failed to start passkey verification.");

      const credential = await startAuthentication({ optionsJSON: options });
      const verRes = await fetch("/api/auth/mfa/passkey/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      const verData = await verRes.json();
      if (!verRes.ok) throw new Error(verData?.error || "Passkey verification failed.");

      const savedDest = consumePendingRedirectDestination();
      const params = new URLSearchParams(window.location.search);
      const cb = params.get("callbackUrl");
      const destination = sanitizePostLoginPath(
        savedDest || cb,
        verData.redirectTo || "/dashboard"
      );
      router.replace(destination);
      router.refresh();
    } catch (err: any) {
      setError(err?.message || "Passkey verification failed. Try again or use your authenticator code.");
      setIsMfaVerifying(false);
    }
  };

  const handleTotpMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsMfaVerifying(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/mfa/totp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: mfaCode,
          mode: mfaUseRecovery ? "recovery" : "totp",
        }),
      });
      let data: any = {};
    try {
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const text = await res.text();
        data = text && !res.ok ? { error: text.slice(0, 200) } : {};
      }
    } catch {
      data = {};
    }
      if (!res.ok) throw new Error(data?.error || "Invalid verification code.");

      const savedDest = consumePendingRedirectDestination();
      const params = new URLSearchParams(window.location.search);
      const cb = params.get("callbackUrl");
      const destination = sanitizePostLoginPath(
        savedDest || cb,
        data.redirectTo || "/dashboard"
      );
      router.replace(destination);
      router.refresh();
    } catch (err: any) {
      setError(err?.message || "Verification failed.");
      setIsMfaVerifying(false);
    }
  };

  // Centralized OAuth redirect callback & session restoration
  useEffect(() => {
    router.prefetch("/dashboard");
    if (!isFirebaseConfigured()) return;

    let isMounted = true;
    const pendingRedirect = hasPendingGoogleRedirect();
    const searchParams =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const isExplicitLogoutOrReauth =
      searchParams?.get("loggedOut") === "1" || searchParams?.get("reauth") === "1";

    if (isExplicitLogoutOrReauth && !pendingRedirect) {
      clearPendingGoogleRedirect();
      consumePendingRedirectDestination();
      void signOutFirebaseUser().catch(() => {});
      return;
    }

    if (pendingRedirect) {
      authInFlightRef.current = true;
      authStartedAtRef.current = Date.now();
      setAuthMethod("google-redirect");
      setAuthStage("VERIFYING_ACCOUNT");
    }

    const completeGoogleUserSession = async (
      user: NonNullable<Awaited<ReturnType<typeof resolveGoogleRedirectSession>>["user"]>,
      method: AuthMethod,
      transport: AuthTransport
    ) => {
      if (sessionExchangedRef.current || !isMounted) return;
      sessionExchangedRef.current = true;
      setAuthMethod(method);
      setAuthStage("VERIFYING_ACCOUNT");

      try {
        const idToken = await withAuthTimeout(
          user.getIdToken(true),
          12000,
          "Google account verification timed out. Please try again."
        );
        if (!isMounted) return;
        const ok = await exchangeTokenForSession(idToken, method, transport);
        if (!ok && isMounted) {
          sessionExchangedRef.current = false;
          authInFlightRef.current = false;
        }
      } catch (err: any) {
        if (!isMounted) return;
        sessionExchangedRef.current = false;
        authInFlightRef.current = false;
        setAuthStage("ERROR");
        recordAuthDiagnostic({
          method,
          stage: "VERIFYING_ACCOUNT",
          transport,
          elapsedMs: Date.now() - authStartedAtRef.current,
          firebaseErrorCode: err?.code ? String(err.code) : "token_error",
          firebaseSucceeded: true,
          backendSessionSucceeded: false,
          workspaceResolved: false,
          outcome: "error",
        });
        setError(
          formatFirebaseAuthError(
            err,
            "Unable to complete Google Sign-In. Please try again."
          )
        );
      }
    };

    const processRedirect = async () => {
      try {
        const { user, error: redirectError, errorCode } = await resolveGoogleRedirectSession();
        if (!isMounted) return;

        if (redirectError) {
          authInFlightRef.current = false;
          setAuthStage("ERROR");
          recordAuthDiagnostic({
            method: "google-redirect",
            stage: "VERIFYING_ACCOUNT",
            transport: "redirect",
            elapsedMs: Date.now() - authStartedAtRef.current,
            firebaseErrorCode: errorCode,
            firebaseSucceeded: false,
            backendSessionSucceeded: false,
            workspaceResolved: false,
            outcome: "error",
          });
          setError(redirectError);
          return;
        }

        if (user) {
          await completeGoogleUserSession(user, "google-redirect", "redirect");
          return;
        }

        if (pendingRedirect) {
          const restoredUser = await waitForRestoredAuthUser(3500);
          if (!isMounted) return;
          clearPendingGoogleRedirect();

          if (restoredUser) {
            await completeGoogleUserSession(restoredUser, "google-redirect", "redirect");
          } else {
            authInFlightRef.current = false;
            setAuthStage("ERROR");
            recordAuthDiagnostic({
              method: "google-redirect",
              stage: "VERIFYING_ACCOUNT",
              transport: "redirect",
              elapsedMs: Date.now() - authStartedAtRef.current,
              firebaseErrorCode: "redirect_empty_result",
              firebaseSucceeded: false,
              backendSessionSucceeded: false,
              workspaceResolved: false,
              outcome: "error",
            });
            setError(
              "Google Sign-In did not return a session (your browser may have blocked redirect storage). Please click Retry to sign in."
            );
          }
        }
      } catch (err: any) {
        if (!isMounted) return;
        authInFlightRef.current = false;
        clearPendingGoogleRedirect();
        setAuthStage("ERROR");
        setError(
          formatFirebaseAuthError(
            err,
            "Unable to complete Google Sign-In. Please try again."
          )
        );
      }
    };

    void processRedirect();

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGoogleSignIn = async () => {
    if (authInFlightRef.current || isAuthBusy) return;

    authInFlightRef.current = true;
    authStartedAtRef.current = Date.now();
    sessionExchangedRef.current = false;
    setAuthMethod("google-popup");
    setAuthStage("AUTHENTICATING");
    setError(null);
    setGateState({ type: "none" });

    recordAuthDiagnostic({
      method: "google-popup",
      stage: "AUTHENTICATING",
      transport: "popup",
      elapsedMs: 0,
      firebaseSucceeded: false,
      backendSessionSucceeded: false,
      workspaceResolved: false,
      outcome: "started",
    });

    let intendedDestination: string | null = null;
    try {
      intendedDestination = new URLSearchParams(window.location.search).get("callbackUrl");
    } catch {
      intendedDestination = null;
    }

    try {
      const outcome = await signInWithGoogleSmart(intendedDestination);
      // If user clicked Cancel while popup was open, ignore late resolution
      if (!authInFlightRef.current) return;
      if (outcome.transport === "redirect") {
        setAuthMethod("google-redirect");
        recordAuthDiagnostic({
          method: "google-redirect",
          stage: "AUTHENTICATING",
          transport: "redirect",
          elapsedMs: Date.now() - authStartedAtRef.current,
          firebaseSucceeded: false,
          backendSessionSucceeded: false,
          workspaceResolved: false,
          outcome: "fallback",
        });
        return;
      }

      if (!outcome.user) {
        throw new Error("Google sign-in did not return an authenticated user.");
      }

      setAuthStage("VERIFYING_ACCOUNT");
      const tokenStartedAt = Date.now();
      const idToken = await withAuthTimeout(
        outcome.user.getIdToken(false),
        10000,
        "Google account verification timed out. Please try again."
      );
      const tokenFetchMs = Date.now() - tokenStartedAt;
      if (sessionExchangedRef.current) return;
      sessionExchangedRef.current = true;
      const ok = await exchangeTokenForSession(
        idToken,
        "google-popup",
        "popup",
        outcome.popupClosed,
        {
          popupOpenMs: outcome.timings?.popupOpenMs,
          googleAuthMs: outcome.timings?.googleAuthMs,
          tokenFetchMs,
        }
      );
      if (!ok) {
        sessionExchangedRef.current = false;
        authInFlightRef.current = false;
      }
    } catch (err: any) {
      const code = err?.code ? String(err.code) : undefined;
      const cancelled = isAuthCancelledErrorCode(code);
      sessionExchangedRef.current = false;
      authInFlightRef.current = false;
      setAuthStage("ERROR");
      recordAuthDiagnostic({
        method: "google-popup",
        stage: "AUTHENTICATING",
        transport: "popup",
        elapsedMs: Date.now() - authStartedAtRef.current,
        firebaseErrorCode: code,
        firebaseSucceeded: false,
        backendSessionSucceeded: false,
        workspaceResolved: false,
        outcome: cancelled ? "cancelled" : "error",
      });
      setError(
        formatFirebaseAuthError(
          err,
          "Unable to complete Google Sign-In. Please try again."
        )
      );
    }
  };

  const handleCancelGoogleSignIn = () => {
    authInFlightRef.current = false;
    sessionExchangedRef.current = false;
    broadcastOAuthPopupLifecycle("AUTH_ABORT");
    setAuthStage("IDLE");
    setError(null);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authInFlightRef.current || isAuthBusy) return;

    authInFlightRef.current = true;
    authStartedAtRef.current = Date.now();
    setAuthMethod("email");
    setAuthStage("AUTHENTICATING");
    setError(null);
    setGateState({ type: "none" });

    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanPassword = password;

      if (!cleanEmail || !cleanPassword) {
        setError("Please enter both your professional email address and password.");
        setAuthStage("ERROR");
        authInFlightRef.current = false;
        return;
      }

      const user = await signInWithEmail(cleanEmail, cleanPassword);
      if (!user.emailVerified) {
        setGateState({
          type: "email_not_verified",
          message:
            "Your email address is not yet verified. Please click the verification link in your inbox, or resend verification below.",
        });
        setAuthStage("ERROR");
        authInFlightRef.current = false;
        return;
      }

      setAuthStage("VERIFYING_ACCOUNT");
      const idToken = await withAuthTimeout(
        user.getIdToken(true),
        12000,
        "Account verification timed out. Please try again."
      );
      const ok = await exchangeTokenForSession(idToken, "email", "password");
      if (!ok) {
        authInFlightRef.current = false;
      }
    } catch (err: any) {
      const code = err?.code || "";
      authInFlightRef.current = false;
      setAuthStage("ERROR");
      recordAuthDiagnostic({
        method: "email",
        stage: "AUTHENTICATING",
        transport: "password",
        elapsedMs: Date.now() - authStartedAtRef.current,
        firebaseErrorCode: code || "email_error",
        firebaseSucceeded: false,
        backendSessionSucceeded: false,
        workspaceResolved: false,
        outcome: "error",
      });
      setError(
        formatFirebaseAuthError(
          err,
          "Sign-in failed. Please verify your credentials."
        )
      );
    }
  };

  const handleResendVerification = async () => {
    setVerificationSentMsg(null);
    try {
      await resendCurrentUserVerification();
      setVerificationSentMsg("Verification email sent. Please check your inbox and spam folder.");
    } catch (err: any) {
      setError(err?.message || "Please sign in with your email and password first to resend verification.");
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetStatus(null);
    if (!resetEmail.trim() || !resetEmail.includes("@")) {
      setResetStatus({ type: "error", text: "Please enter a valid email address." });
      return;
    }

    setIsResetting(true);
    try {
      await sendFirebasePasswordReset(resetEmail.trim());
      setResetStatus({
        type: "success",
        text: "If an account matches this email, a password reset link has been sent to your inbox.",
      });
    } catch (err: any) {
      setResetStatus({
        type: "error",
        text: err?.message || "Unable to send password reset email at this moment.",
      });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <main className="min-h-screen relative overflow-x-hidden bg-[#070F1E] text-slate-800 flex items-center justify-center selection:bg-blue-500 selection:text-white">
      {/* Architectural Clinical Hospital Backdrop */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <Image
          src="/images/clinic-bg.jpg"
          alt="Modern Hospital Clinic Interior"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center filter brightness-[0.72] contrast-[1.15]"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#050C1A]/95 via-[#091832]/88 to-[#0E284E]/82 backdrop-blur-[2px]" />
        <div className="absolute top-1/4 -left-20 w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[130px] pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-[550px] h-[550px] bg-teal-500/15 rounded-full blur-[140px] pointer-events-none" />
      </div>

      {/* Main Viewport Container */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 relative z-10 flex items-center justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center w-full">
          {/* LEFT COLUMN: Elite Clinical Healthcare Showcase */}
          <div className="hidden lg:flex lg:col-span-7 flex-col justify-center space-y-6 text-white pr-2">
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-blue-200 text-xs font-semibold shadow-lg w-fit">
              <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Enterprise Clinical Security • Role-Verified Workspace</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-4xl xl:text-5xl font-black tracking-tight text-white leading-[1.18]">
                Precision Healthcare for <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-sky-200 to-teal-200">
                  Modern Homeopathy
                </span>
              </h1>
              <p className="text-sm xl:text-base text-slate-300 font-medium max-w-xl leading-relaxed">
                The smart clinical operating system for homeopathic practitioners. Effortless consultation, smart repertory, and single-page A4 prescriptions.
              </p>
            </div>

            {/* Doctor Showcase Visual Card */}
            <div className="relative rounded-3xl overflow-hidden border border-white/20 shadow-2xl bg-white/5 backdrop-blur-xl group max-w-xl">
              <div className="relative h-60 xl:h-68 w-full overflow-hidden">
                <Image
                  src="/images/doctor-consultation.jpg"
                  alt="HomeoRx Clinical Doctor Consultation"
                  fill
                  priority
                  sizes="(min-width: 1280px) 576px, (min-width: 1024px) 50vw, 100vw"
                  className="object-cover object-top group-hover:scale-105 transition-transform duration-700 filter brightness-95"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060D1A]/95 via-[#060D1A]/40 to-transparent" />

                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3 bg-slate-900/85 backdrop-blur-md border border-white/15 px-3.5 py-2 rounded-2xl shadow-lg">
                    <div className="h-8 w-8 rounded-xl bg-blue-500/20 border border-blue-400/40 flex items-center justify-center text-blue-300 shrink-0">
                      <Stethoscope className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white">Verified Practitioners Only</p>
                      <p className="text-[10px] text-blue-200/80">Super Admin Approved Workspaces</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 bg-emerald-500/20 border border-emerald-400/30 px-3 py-1.5 rounded-2xl backdrop-blur-md text-emerald-300 text-xs font-bold shrink-0">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Zero-Trust Auth</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Feature Badges */}
            <div className="grid grid-cols-2 gap-3 max-w-xl">
              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
                <div className="flex items-center gap-2 text-sky-300 font-bold text-xs mb-1">
                  <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
                  <span>769+ Master Remedies</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Verified single remedies with decimal & centesimal potencies
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
                <div className="flex items-center gap-2 text-teal-300 font-bold text-xs mb-1">
                  <FileText className="h-4 w-4 text-teal-300 shrink-0" />
                  <span>Single-Page A4 Print</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Strict single-page A4 PDF with clinic seal & letterhead
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
                <div className="flex items-center gap-2 text-indigo-300 font-bold text-xs mb-1">
                  <Lock className="h-4 w-4 text-indigo-300 shrink-0" />
                  <span>Tenant Data Isolation</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Strict clinic-level database isolation and audit trails
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10">
                <div className="flex items-center gap-2 text-blue-300 font-bold text-xs mb-1">
                  <Globe className="h-4 w-4 text-blue-300 shrink-0" />
                  <span>Bilingual Prescription Engine</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">
                  Dual Urdu Nastaliq & English clinical dosage directions
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Luminous Glass Clinical Login Card */}
          <div className="w-full lg:col-span-5 max-w-[480px] mx-auto space-y-4">
            <div className="text-center space-y-1.5 lg:hidden mb-2">
              <div className="inline-flex items-center justify-center h-14 w-14 rounded-2xl bg-gradient-to-tr from-[#1E50DE] to-blue-500 text-white shadow-xl shadow-blue-500/25 mb-1">
                <HeartPulse className="h-7 w-7" />
              </div>
              <p className="text-2xl font-extrabold tracking-tight text-white">
                Homeo<span className="text-sky-400">Rx</span> Clinical Suite
              </p>
            </div>

            <div className="bg-white/95 backdrop-blur-2xl rounded-[32px] p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.4)] border border-white/80 space-y-5">
              <div className="hidden lg:flex items-center justify-between border-b border-slate-100 pb-3.5">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-[#1E50DE] to-blue-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
                    <HeartPulse className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-[#2B3674] tracking-tight">
                      Clinic Workspace Login
                    </h2>
                    <p className="text-[11px] text-slate-400 font-medium">
                      Verified practitioner sign in required
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold tracking-wide uppercase">
                  <ShieldCheck className="h-3 w-3" />
                  Secured
                </span>
              </div>

              {/* Approval / Gate Status Panels */}
              {gateState.type === "pending_approval" && (
                <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-200 text-amber-950 space-y-2">
                  <div className="flex items-center gap-2 font-extrabold text-xs text-amber-800">
                    <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>Account Pending Super Admin Approval</span>
                  </div>
                  <p className="text-xs leading-relaxed text-amber-900">{gateState.message}</p>
                </div>
              )}

              {gateState.type === "rejected" && (
                <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-200 text-rose-950 space-y-1.5">
                  <div className="flex items-center gap-2 font-extrabold text-xs text-rose-800">
                    <Ban className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>Application Declined</span>
                  </div>
                  <p className="text-xs leading-relaxed text-rose-900">{gateState.message}</p>
                </div>
              )}

              {gateState.type === "suspended" && (
                <div className="p-4 rounded-2xl bg-rose-50 border-2 border-rose-300 text-rose-950 space-y-1.5">
                  <div className="flex items-center gap-2 font-extrabold text-xs text-rose-800">
                    <Ban className="h-4 w-4 text-rose-600 shrink-0" />
                    <span>Account Suspended</span>
                  </div>
                  <p className="text-xs leading-relaxed text-rose-900">{gateState.message}</p>
                </div>
              )}

              {gateState.type === "email_not_verified" && (
                <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-blue-950 space-y-2">
                  <div className="flex items-center gap-2 font-extrabold text-xs text-blue-800">
                    <Mail className="h-4 w-4 text-blue-600 shrink-0" />
                    <span>Email Verification Required</span>
                  </div>
                  <p className="text-xs leading-relaxed text-blue-900">{gateState.message}</p>
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    className="text-xs font-bold text-[#1E50DE] hover:underline"
                  >
                    Resend Verification Email
                  </button>
                  {verificationSentMsg && (
                    <p className="text-[11px] font-semibold text-emerald-700">{verificationSentMsg}</p>
                  )}
                </div>
              )}

              {gateState.type === "no_profile" && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-900 space-y-2">
                  <div className="flex items-center gap-2 font-extrabold text-xs">
                    <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                    <span>Access Denied</span>
                  </div>
                  <p className="text-xs leading-relaxed text-red-800">{gateState.message}</p>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E50DE] hover:underline"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Complete New Doctor Registration</span>
                  </Link>
                </div>
              )}

              {gateState.type === "mfa_required" && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-3">
                  <div className="flex items-center gap-2 font-extrabold text-xs">
                    <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                    <span>Second-Factor Verification Required</span>
                  </div>
                  <p className="text-xs text-emerald-900 leading-relaxed">
                    Google identity verified. Complete your enrolled second factor to unlock your clinical workspace.
                  </p>

                  {gateState.methods.passkey && (
                    <button
                      type="button"
                      disabled={isMfaVerifying}
                      onClick={handlePasskeyMfaVerify}
                      className="w-full py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-xs"
                    >
                      <Fingerprint className="h-4 w-4" />
                      <span>{isMfaVerifying ? "Verifying Passkey..." : "Verify with Device Passkey"}</span>
                    </button>
                  )}

                  {(gateState.methods.totp || gateState.methods.recovery) && (
                    <form onSubmit={handleTotpMfaSubmit} className="space-y-2 pt-1">
                      <input
                        type="text"
                        required
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value)}
                        placeholder={
                          mfaUseRecovery
                            ? "Enter recovery code (e.g. A1B2C-D3E4F)"
                            : "Enter 6-digit authenticator code"
                        }
                        className="w-full h-10 px-3 rounded-xl border border-emerald-300 bg-white text-xs font-mono text-slate-900"
                      />
                      <div className="flex items-center justify-between gap-2">
                        {gateState.methods.recovery && gateState.methods.totp && (
                          <button
                            type="button"
                            onClick={() => {
                              setMfaUseRecovery(!mfaUseRecovery);
                              setMfaCode("");
                            }}
                            className="text-[11px] font-semibold text-emerald-800 hover:underline"
                          >
                            {mfaUseRecovery ? "Use Authenticator Code" : "Use Recovery Code"}
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={isMfaVerifying}
                          className="ml-auto px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
                        >
                          {isMfaVerifying ? "Verifying..." : "Verify Code"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {error && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <p className="font-medium leading-relaxed">{error}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={isGoogleLoading || isLoading}
                    className="shrink-0 font-bold text-[#1E50DE] hover:underline"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Google Sign-In Button */}
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isAuthBusy}
                  className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-slate-50 border-2 border-[#1E50DE]/20 hover:border-[#1E50DE] text-slate-800 font-extrabold text-xs sm:text-sm shadow-md shadow-blue-500/5 transition-all flex items-center justify-center gap-3 cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed"
                >
                  <svg width="20" height="20" className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>
                    {isGoogleLoading
                      ? getAuthStageLabel(authStage, authMethod)
                      : "Sign in with Google"}
                  </span>
                  <ShieldCheck className="h-4 w-4 text-[#1E50DE] ml-auto" />
                </button>
                {isGoogleLoading && authStage === "AUTHENTICATING" && (
                  <div className="flex items-center justify-between px-1 pt-0.5 text-[11px] text-slate-500">
                    <span>Complete sign-in in the Google window.</span>
                    <button
                      type="button"
                      onClick={handleCancelGoogleSignIn}
                      className="font-semibold text-slate-700 hover:text-rose-600 underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              {/* OR Divider */}
              <div className="relative flex items-center justify-center my-1">
                <div className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  OR SIGN IN WITH EMAIL
                </span>
              </div>

              {/* Email & Password Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700">Professional Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="doctor@clinic.com"
                      className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] focus:ring-2 focus:ring-blue-100 transition-all outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setResetEmail(email);
                        setResetStatus(null);
                        setShowResetModal(true);
                      }}
                      className="text-[11px] font-bold text-[#1E50DE] hover:underline cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-[#F8FAFC] border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] focus:ring-2 focus:ring-blue-100 transition-all outline-none font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label="Toggle password visibility"
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || isGoogleLoading}
                  className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{isLoading ? "Verifying Credentials..." : "Sign In to Clinic Workspace"}</span>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </button>
              </form>

              {/* Prominent Register as a New Doctor CTA */}
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <p className="text-[11px] text-center text-slate-500 font-medium">
                  New to HomeoRX Clinical Suite? Applications are reviewed by the Super Administrator.
                </p>
                <Link
                  href="/register"
                  className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#1E50DE] to-blue-600 hover:from-blue-700 hover:to-blue-800 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Register as a New Doctor</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Password Reset Modal */}
      {showResetModal && (
        <div className="fixed inset-0 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="h-9 w-9 rounded-xl bg-blue-50 text-[#1E50DE] flex items-center justify-center">
                  <KeyRound className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Reset Password</h3>
                  <p className="text-[11px] text-slate-500">Firebase verified password recovery</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {resetStatus && (
              <div
                className={`p-3 rounded-xl text-xs flex items-start gap-2 ${
                  resetStatus.type === "success"
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
                    : "bg-rose-50 border border-rose-200 text-rose-800"
                }`}
              >
                {resetStatus.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                )}
                <span>{resetStatus.text}</span>
              </div>
            )}

            <form onSubmit={handlePasswordReset} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Account Email Address</label>
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="doctor@clinic.com"
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E50DE] focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isResetting}
                  className="flex-1 py-2.5 rounded-xl bg-[#1E50DE] hover:bg-blue-700 text-white text-xs font-bold"
                >
                  {isResetting ? "Sending..." : "Send Reset Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
