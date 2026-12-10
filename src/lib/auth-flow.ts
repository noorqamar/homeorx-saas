/**
 * Centralized Authentication State Machine & Safe Structured Diagnostics.
 * Never logs tokens, passwords, or sensitive credentials.
 */

export type AuthFlowStage =
  | "IDLE"
  | "AUTHENTICATING"
  | "VERIFYING_ACCOUNT"
  | "VERIFYING_SESSION"
  | "LOADING_WORKSPACE"
  | "SUCCESS"
  | "ERROR";

export type AuthMethod = "google-popup" | "google-redirect" | "email";
export type AuthTransport = "popup" | "redirect" | "password";

export interface AuthDiagnosticEvent {
  method: AuthMethod;
  stage: AuthFlowStage;
  transport: AuthTransport;
  timestamp: string;
  elapsedMs: number;
  firebaseErrorCode?: string;
  firebaseSucceeded: boolean;
  backendSessionSucceeded: boolean;
  workspaceResolved: boolean;
  popupClosedAfterAuth?: boolean;
  stageTimings?: {
    popupOpenMs?: number;
    googleAuthMs?: number;
    tokenFetchMs?: number;
    sessionVerifyMs?: number;
  };
  outcome: "started" | "progress" | "fallback" | "cancelled" | "success" | "error";
}

const MAX_DIAGNOSTIC_HISTORY = 25;
const diagnosticHistory: AuthDiagnosticEvent[] = [];

export function getAuthStageLabel(stage: AuthFlowStage, method?: AuthMethod): string {
  switch (stage) {
    case "AUTHENTICATING":
      return method === "email" ? "Verifying Credentials..." : "Connecting to Google...";
    case "VERIFYING_ACCOUNT":
      return "Verifying Google account...";
    case "VERIFYING_SESSION":
      return "Securing your session...";
    case "LOADING_WORKSPACE":
      return "Loading your clinic workspace...";
    case "SUCCESS":
      return "Login successful.";
    case "ERROR":
      return "Sign-in interrupted";
    case "IDLE":
    default:
      return "Sign in with Google";
  }
}

export function recordAuthDiagnostic(event: Omit<AuthDiagnosticEvent, "timestamp">): AuthDiagnosticEvent {
  const entry: AuthDiagnosticEvent = {
    ...event,
    timestamp: new Date().toISOString(),
  };

  diagnosticHistory.push(entry);
  if (diagnosticHistory.length > MAX_DIAGNOSTIC_HISTORY) {
    diagnosticHistory.shift();
  }

  if (typeof console !== "undefined" && process.env.NODE_ENV !== "test") {
    console.info("[HomeoRX Auth]", JSON.stringify(entry));
  }

  return entry;
}

export function getRecentAuthDiagnostics(): readonly AuthDiagnosticEvent[] {
  return diagnosticHistory;
}

export function clearAuthDiagnostics(): void {
  diagnosticHistory.length = 0;
}

/**
 * Wraps an async authentication step with a strict timeout.
 * Never falsely reports success; rejects with a typed timeout error.
 */
export async function withAuthTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const err: any = new Error(timeoutMessage);
      err.code = "auth/timeout";
      reject(err);
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function isPopupFallbackErrorCode(code?: string): boolean {
  return (
    code === "auth/popup-blocked" ||
    code === "auth/operation-not-supported-in-this-environment"
  );
}

export function isAuthCancelledErrorCode(code?: string): boolean {
  return (
    code === "auth/user-cancelled" ||
    code === "auth/redirect-cancelled-by-user" ||
    code === "auth/popup-closed-by-user" ||
    code === "auth/cancelled-popup-request"
  );
}

export function sanitizePostLoginPath(
  candidate?: string | null,
  fallback = "/dashboard"
): string {
  if (
    candidate &&
    candidate.startsWith("/") &&
    !candidate.startsWith("//") &&
    !candidate.startsWith("/login") &&
    !candidate.startsWith("/register") &&
    !candidate.startsWith("/api/")
  ) {
    return candidate;
  }
  return fallback;
}

/**
 * Notifies any same-origin /__/auth/handler popup window via BroadcastChannel
 * that authentication completed or was aborted, so the popup closes immediately
 * even when accounts.google.com COOP severed window.opener.
 */
export function broadcastOAuthPopupLifecycle(
  type: "AUTH_COMPLETE" | "AUTH_ABORT"
): void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return;
  }
  try {
    const channel = new BroadcastChannel("homeorx_oauth_lifecycle");
    channel.postMessage({ type, at: Date.now() });
    channel.close();
  } catch {
    // Ignore restricted storage / unsupported browser environments
  }
}

function buildLifecycleCloseScript(nonce: string): string {
  const safeNonce = nonce.replace(/[^a-zA-Z0-9+/_=-]/g, "");
  const nonceAttr = safeNonce ? ` nonce="${safeNonce}"` : "";
  return `<script${nonceAttr}>
(function () {
  try {
    if (typeof BroadcastChannel !== "undefined") {
      var ch = new BroadcastChannel("homeorx_oauth_lifecycle");
      ch.onmessage = function (ev) {
        if (ev && ev.data && (ev.data.type === "AUTH_COMPLETE" || ev.data.type === "AUTH_ABORT")) {
          try { ch.close(); } catch (e) {}
          try { window.close(); } catch (e) {}
        }
      };
    }
  } catch (e) {}
})();
</script>`;
}

export function injectOAuthPopupLifecycleScript(
  html: string,
  nonce = "firebase-auth-helper"
): string {
  if (!html.includes("fireauth.oauthhelper.widget.initialize")) {
    return html;
  }
  if (html.includes("homeorx_oauth_lifecycle")) {
    return html;
  }
  const upstreamNonce = html.match(/<script[^>]+nonce=["']([^"']+)["']/i)?.[1];
  const effectiveNonce =
    nonce !== "firebase-auth-helper" ? nonce : upstreamNonce || nonce;
  const script = buildLifecycleCloseScript(effectiveNonce);
  if (html.includes("</body>")) {
    return html.replace("</body>", `${script}\n</body>`);
  }
  return `${html}\n${script}`;
}
