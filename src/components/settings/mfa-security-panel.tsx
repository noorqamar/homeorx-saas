"use client";

import { useEffect, useState } from "react";
import { startRegistration } from "@simplewebauthn/browser";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Fingerprint,
  KeyRound,
  ShieldCheck,
  Trash2,
  Plus,
  CheckCircle2,
  AlertCircle,
  Copy,
  RefreshCw,
} from "lucide-react";

interface PasskeyItem {
  id: string;
  label: string | null;
  deviceType: string | null;
  backedUp: boolean;
  createdAt: string;
  lastUsedAt: string | null;
}

export function MfaSecurityPanel() {
  const [loading, setLoading] = useState(true);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [recoveryRemaining, setRecoveryRemaining] = useState(0);
  const [passkeys, setPasskeys] = useState<PasskeyItem[]>([]);
  const [passkeyLabel, setPasskeyLabel] = useState("My Trusted Device");
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // TOTP enrollment state
  const [totpSetup, setTotpSetup] = useState<{
    secret: string;
    otpauthUri: string;
    qrCodeDataUrl: string;
  } | null>(null);
  const [totpCode, setTotpCode] = useState("");
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/mfa/status");
      if (res.ok) {
        const data = await res.json();
        setMfaEnabled(Boolean(data.mfaEnabled));
        setTotpEnabled(Boolean(data.totpEnabled));
        setRecoveryRemaining(data.recoveryCodesRemaining || 0);
        setPasskeys(data.passkeys || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  const handleEnrollPasskey = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const optRes = await fetch("/api/auth/mfa/passkey/register/options", {
        method: "POST",
      });
      const options = await optRes.json();
      if (!optRes.ok) throw new Error(options?.error || "Unable to start passkey registration.");

      const credential = await startRegistration({ optionsJSON: options });

      const verRes = await fetch("/api/auth/mfa/passkey/register/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential, label: passkeyLabel }),
      });
      const verData = await verRes.json();
      if (!verRes.ok) throw new Error(verData?.error || "Passkey verification failed.");

      setStatusMsg({ type: "ok", text: "Passkey enrolled successfully! MFA is now active on login." });
      await loadStatus();
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Passkey enrollment cancelled or failed." });
    } finally {
      setBusy(false);
    }
  };

  const handleDeletePasskey = async (id: string) => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/auth/mfa/passkey/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data?.error || "Failed to remove passkey.");
      }
      setStatusMsg({ type: "ok", text: "Passkey removed." });
      await loadStatus();
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Failed to remove passkey." });
    } finally {
      setBusy(false);
    }
  };

  const handleStartTotp = async () => {
    setBusy(true);
    setStatusMsg(null);
    setRecoveryCodes(null);
    setCopiedSecret(false);
    setTotpCode("");
    try {
      const res = await fetch("/api/auth/mfa/totp/setup", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to start authenticator setup.");
      setTotpSetup({
        secret: data.secret,
        otpauthUri: data.otpauthUri,
        qrCodeDataUrl: data.qrCodeDataUrl,
      });
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Failed to initialize TOTP." });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/auth/mfa/totp/enable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Invalid authenticator code.");
      setTotpSetup(null);
      setTotpCode("");
      setRecoveryCodes(data.recoveryCodes || []);
      setStatusMsg({
        type: "ok",
        text: "Authenticator App (TOTP) enabled! Save your one-time recovery codes below.",
      });
      await loadStatus();
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Failed to verify code." });
    } finally {
      setBusy(false);
    }
  };

  const handleDisableTotp = async () => {
    const code = window.prompt("Enter your current 6-digit authenticator code (or recovery code) to disable TOTP:");
    if (!code || !code.trim()) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch("/api/auth/mfa/totp/disable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to disable TOTP.");
      setRecoveryCodes(null);
      setStatusMsg({ type: "ok", text: "Authenticator App (TOTP) disabled." });
      await loadStatus();
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err?.message || "Failed to disable TOTP." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="border-slate-200">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              Free Multi-Factor Authentication (Passkeys &amp; Authenticator App)
            </CardTitle>
            <CardDescription className="mt-1">
              Zero-cost device Passkeys (Windows Hello, Touch ID, Face ID, Security Keys) &amp; standard TOTP Authenticator backup.
            </CardDescription>
          </div>
          <Badge variant={mfaEnabled ? "success" : "secondary"}>
            {loading ? "Checking..." : mfaEnabled ? "MFA Active" : "Not Enrolled"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {statusMsg && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              statusMsg.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-red-50 border-red-200 text-red-900"
            }`}
          >
            {statusMsg.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Section 1: WebAuthn Passkeys */}
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Fingerprint className="h-4 w-4 text-emerald-700" />
                Device Passkeys (WebAuthn — Free)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Sign in with your device biometric, Windows Hello PIN, or USB security key after Google authentication.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={passkeyLabel}
                onChange={(e) => setPasskeyLabel(e.target.value)}
                placeholder="Device label"
                className="h-8 px-2.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-800 w-36"
              />
              <Button
                type="button"
                size="sm"
                variant="primary"
                disabled={busy}
                onClick={handleEnrollPasskey}
                className="h-8 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                <Plus className="h-3.5 w-3.5 mr-1" />
                Enroll Passkey
              </Button>
            </div>
          </div>

          {passkeys.length > 0 && (
            <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
              {passkeys.map((pk) => (
                <div key={pk.id} className="px-3 py-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold text-slate-900">{pk.label || "Device Passkey"}</span>
                    <span className="text-slate-400 ml-2">
                      ({pk.deviceType || "passkey"})
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeletePasskey(pk.id)}
                    className="text-red-600 hover:text-red-700 p-1 rounded hover:bg-red-50"
                    title="Remove passkey"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 2: Free Self-Hosted TOTP Authenticator */}
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-emerald-700" />
                Authenticator App (TOTP + Recovery Codes — Free)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Works with Google Authenticator, Authy, or Microsoft Authenticator without any paid Firebase upgrade.
              </p>
            </div>
            {totpEnabled ? (
              <div className="flex items-center gap-2">
                <Badge variant="success">Enabled ({recoveryRemaining} recovery codes left)</Badge>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={handleDisableTotp}
                  className="h-8 text-xs text-red-700 border-red-200 hover:bg-red-50"
                >
                  Disable TOTP
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={handleStartTotp}
                className="h-8 text-xs font-bold"
              >
                Setup Authenticator
              </Button>
            )}
          </div>

          {totpSetup && (
            <form onSubmit={handleConfirmTotp} className="p-4 rounded-xl bg-white border border-slate-200 space-y-4">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                {/* Prominent Local QR Code */}
                <div className="flex flex-col items-center shrink-0">
                  <div className="p-2.5 rounded-xl bg-white border-2 border-slate-200 shadow-xs">
                    <img
                      src={totpSetup.qrCodeDataUrl}
                      alt="TOTP Authenticator QR Code"
                      width={192}
                      height={192}
                      className="w-44 h-44 sm:w-48 sm:h-48 object-contain"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleStartTotp}
                    className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 hover:text-emerald-700 transition-colors"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Regenerate QR Code</span>
                  </button>
                </div>

                {/* Instructions, Manual Fallback & 6-Digit Verification */}
                <div className="flex-1 min-w-0 w-full space-y-3">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900">
                      Scan this QR Code with your Authenticator App.
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Open Google Authenticator, Microsoft Authenticator, or Authy, tap <strong>+</strong> → <strong>Scan a QR code</strong>, and point your camera at the code.
                    </p>
                  </div>

                  {/* Manual Setup Key Fallback */}
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider">
                      Manual Setup Key (Fallback)
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="px-2.5 py-1 rounded bg-white border border-slate-300 font-mono text-xs font-bold text-slate-900 select-all break-all">
                        {totpSetup.secret}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(totpSetup.secret);
                          setCopiedSecret(true);
                          setTimeout(() => setCopiedSecret(false), 2000);
                        }}
                        className="px-2.5 py-1 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 transition-colors"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedSecret ? "Copied!" : "Copy Setup Key"}</span>
                      </button>
                    </div>
                  </div>

                  {/* 6-Digit Verification Input */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-1">
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      required
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="Enter 6-digit code"
                      className="h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono tracking-widest w-full sm:w-44 focus:border-emerald-600 focus:outline-none"
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={busy || totpCode.length !== 6}
                      className="h-10 px-4 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white"
                    >
                      Verify &amp; Enable
                    </Button>
                  </div>
                </div>
              </div>
            </form>
          )}

          {recoveryCodes && recoveryCodes.length > 0 && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
              <p className="text-xs font-bold text-amber-900">
                Save these one-time Recovery Codes in a safe place (shown once):
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 font-mono text-xs text-amber-950">
                {recoveryCodes.map((c) => (
                  <div key={c} className="bg-white px-2 py-1 rounded border border-amber-200 text-center">
                    {c}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
