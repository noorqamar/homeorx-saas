import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  EmailAuthProvider,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  linkWithPopup,
  reauthenticateWithPopup,
  reauthenticateWithCredential,
  updateProfile,
  signOut,
  User,
  Auth,
} from "firebase/auth";
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from "firebase/app-check";
import {
  broadcastOAuthPopupLifecycle,
  isPopupFallbackErrorCode,
  sanitizePostLoginPath,
  withAuthTimeout,
} from "./auth-flow";

export interface FirebaseClientConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

/**
 * Retrieve active configuration strictly from NEXT_PUBLIC_FIREBASE_* environment variables.
 * Never reads or persists configuration secrets in localStorage.
 */
export function getActiveFirebaseConfig(): FirebaseClientConfig {
  const envAuthDomain = (process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "").trim();
  const projectId = (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "").trim();
  const browserHost =
    typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
  const resolvedAuthDomain =
    browserHost === "clinic.noorulqamar.com"
      ? "clinic.noorulqamar.com"
      : envAuthDomain || (projectId ? `${projectId}.firebaseapp.com` : "");

  return {
    apiKey: (process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "").trim(),
    authDomain: resolvedAuthDomain,
    projectId,
    storageBucket: (process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "").trim(),
    messagingSenderId: (process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "").trim(),
    appId: (process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "").trim(),
  };
}

/**
 * Checks if a live Firebase Web Configuration is present in environment variables.
 */
export function isFirebaseConfigured(): boolean {
  const config = getActiveFirebaseConfig();
  if (!config.apiKey || !config.projectId || !config.authDomain) return false;
  if (
    config.apiKey === "NEXT_PUBLIC_FIREBASE_KEY_NOT_SET" ||
    config.apiKey.includes("DummyKey") ||
    config.apiKey.length < 20
  ) {
    return false;
  }
  return true;
}

let appCheckInstance: AppCheck | null = null;

/**
 * Initialize or retrieve the active Firebase App singleton
 */
export function getOrInitFirebaseApp(): FirebaseApp {
  if (getApps().length > 0) {
    return getApp();
  }

  const config = getActiveFirebaseConfig();
  const appInstance = initializeApp({
    apiKey: config.apiKey || "NEXT_PUBLIC_FIREBASE_KEY_NOT_SET",
    authDomain: config.authDomain || "unconfigured.firebaseapp.com",
    projectId: config.projectId || "unconfigured",
    storageBucket: config.storageBucket || undefined,
    messagingSenderId: config.messagingSenderId || undefined,
    appId: config.appId || undefined,
  });

  // Initialize Firebase App Check in browser when reCAPTCHA v3 site key is configured
  const recaptchaSiteKey = (process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_KEY || "").trim();
  if (typeof window !== "undefined" && recaptchaSiteKey && !appCheckInstance) {
    try {
      appCheckInstance = initializeAppCheck(appInstance, {
        provider: new ReCaptchaV3Provider(recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (err) {
      console.warn("Firebase App Check initialization notice:", err);
    }
  }

  return appInstance;
}

let authInstanceCache: Auth | null = null;
let persistencePromise: Promise<void> | null = null;
let redirectResultPromise: Promise<{
  user: User | null;
  error?: string;
  errorCode?: string;
  timedOut?: boolean;
}> | null = null;

const PENDING_REDIRECT_STORAGE_KEY = "homeorx_google_redirect_pending";
const PENDING_REDIRECT_DEST_KEY = "homeorx_google_redirect_dest";

export function getFirebaseAuth(): Auth {
  if (authInstanceCache) return authInstanceCache;
  const appInstance = getOrInitFirebaseApp();
  authInstanceCache = getAuth(appInstance);
  return authInstanceCache;
}

/**
 * Ensures Firebase Auth persistence is configured safely across standard and
 * private/restricted browser modes without throwing on storage restrictions.
 */
export async function ensureFirebaseAuthPersistence(authInstance: Auth): Promise<void> {
  if (typeof window === "undefined") return;
  if (!persistencePromise) {
    persistencePromise = (async () => {
      try {
        await setPersistence(authInstance, browserLocalPersistence);
      } catch {
        try {
          await setPersistence(authInstance, browserSessionPersistence);
        } catch {
          // In-memory persistence remains active if browser storage is blocked
        }
      }
    })();
  }
  await persistencePromise;
}

export function hasPendingGoogleRedirect(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(PENDING_REDIRECT_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function markPendingGoogleRedirect(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(PENDING_REDIRECT_STORAGE_KEY, "1");
  } catch {
    // Ignore storage quota / private mode restrictions
  }
}

export function clearPendingGoogleRedirect(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(PENDING_REDIRECT_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export function savePendingRedirectDestination(dest?: string | null): void {
  if (typeof window === "undefined" || !dest) return;
  try {
    const safe = sanitizePostLoginPath(dest, "");
    if (safe) {
      window.sessionStorage.setItem(PENDING_REDIRECT_DEST_KEY, safe);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function consumePendingRedirectDestination(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const val = window.sessionStorage.getItem(PENDING_REDIRECT_DEST_KEY);
    window.sessionStorage.removeItem(PENDING_REDIRECT_DEST_KEY);
    return val ? sanitizePostLoginPath(val, "") || null : null;
  } catch {
    return null;
  }
}

/**
 * Maps internal Firebase Auth error codes to concise, user-friendly messages
 * without exposing raw internal error codes to clients.
 */
export function formatFirebaseAuthError(
  err: unknown,
  fallback = "Authentication failed. Please try again."
): string {
  const code = (err as any)?.code ? String((err as any).code) : "";
  const message = (err as any)?.message ? String((err as any).message) : "";

  switch (code) {
    case "auth/user-cancelled":
    case "auth/redirect-cancelled-by-user":
      return "Google sign-in was cancelled. Please try again when ready.";
    case "auth/popup-closed-by-user":
      return "The Google sign-in window was closed before completing sign-in (cancelled). Please try again.";
    case "auth/cancelled-popup-request":
      return "A previous Google sign-in window was superseded or closed. Please click Sign in with Google again.";
    case "auth/internal-error":
      return "Google sign-in encountered a configuration or server error. Please verify your connection and try again.";
    case "auth/operation-not-allowed":
      return "Google sign-in is not currently enabled for this Firebase project. Please contact support.";
    case "auth/popup-blocked":
      return "Popup was blocked by your browser. Switching to redirect sign-in or please allow popups.";
    case "auth/timeout":
      return "Google sign-in took too long to respond. Please check your connection and retry.";
    case "auth/network-request-failed":
      return "Network error while contacting Google. Please check your connection and try again.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized for Google Sign-In. Please contact support.";
    case "auth/web-storage-unsupported":
    case "auth/operation-not-supported-in-this-environment":
      return "Your browser is blocking required sign-in storage. Please enable site cookies/storage or try another browser.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email address or password.";
    case "auth/too-many-requests":
      return "Too many sign-in attempts. Please wait a moment and try again.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists with this email using another sign-in method.";
    case "auth/expired-action-code":
    case "auth/invalid-action-code":
      return "This sign-in session expired. Please try signing in again.";
    default:
      if (message && !message.includes("auth/")) {
        return message;
      }
      return fallback;
  }
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account",
});

/**
 * Sign in with Google Popup via Firebase (retained for explicit popup-only callers)
 */
export async function signInWithGooglePopup(): Promise<User> {
  if (!isFirebaseConfigured()) {
    const error: any = new Error("Firebase Authentication is not configured.");
    error.code = "auth/api-key-not-configured";
    throw error;
  }
  const authInstance = getFirebaseAuth();
  await ensureFirebaseAuthPersistence(authInstance);
  const result = await signInWithPopup(authInstance, googleProvider);
  return result.user;
}

export function createCoopSafePopupProxy(win: Window): Window {
  let explicitlyClosed = false;
  try {
    return new Proxy(win, {
      get(target, prop) {
        if (prop === "closed") {
          // Chromium's COOP: same-origin on accounts.google.com severs WindowProxy for the
          // entire OAuth consent duration, causing win.closed to read true immediately and
          // triggering Firebase's false auth/popup-closed-by-user cancellation.
          return explicitlyClosed;
        }
        if (prop === "close") {
          return () => {
            explicitlyClosed = true;
            try {
              target.close();
            } catch {
              // Ignore COOP cross-origin close restrictions
            }
          };
        }
        const value = Reflect.get(target, prop, target);
        if (typeof value === "function") {
          return value.bind(target);
        }
        return value;
      },
    });
  } catch {
    return win;
  }
}

function closePopupWindowSafely(popupWin: Window | null): boolean {
  if (!popupWin) return true;
  try {
    if (!popupWin.closed) {
      popupWin.close();
    }
    return Boolean(popupWin.closed);
  } catch {
    return false;
  }
}

/**
 * Sign in with Google using Popup first (immune to third-party storage partitioning),
 * with automatic full-page Redirect fallback when popups are blocked or unsupported.
 * Captures the Firebase-opened popup handle without interfering with Firebase's internal
 * communication, and guarantees popup cleanup once Firebase resolves or rejects.
 */
export async function signInWithGoogleSmart(
  intendedDestination?: string | null
): Promise<{
  transport: "popup" | "redirect";
  user: User | null;
  popupClosed?: boolean;
  timings?: { popupOpenMs: number; googleAuthMs: number };
}> {
  if (!isFirebaseConfigured()) {
    const error: any = new Error("Firebase Authentication is not configured.");
    error.code = "auth/api-key-not-configured";
    throw error;
  }

  const authInstance = getFirebaseAuth();
  await ensureFirebaseAuthPersistence(authInstance);

  const startedAt = Date.now();
  let popupOpenedAt = startedAt;
  let capturedPopup: Window | null = null;
  const canHookWindowOpen = typeof window !== "undefined" && typeof window.open === "function";
  const originalWindowOpen = canHookWindowOpen ? window.open.bind(window) : null;

  if (canHookWindowOpen && originalWindowOpen) {
    window.open = ((...args: Parameters<typeof window.open>) => {
      const win = originalWindowOpen(...args);
      if (win && !capturedPopup) {
        popupOpenedAt = Date.now();
        capturedPopup = win;
        return createCoopSafePopupProxy(win);
      }
      return win;
    }) as typeof window.open;
  }

  try {
    let popupPromise: ReturnType<typeof signInWithPopup>;
    try {
      popupPromise = signInWithPopup(authInstance, googleProvider);
    } finally {
      // Always restore window.open immediately after signInWithPopup synchronously opens the popup
      if (canHookWindowOpen && originalWindowOpen) {
        window.open = originalWindowOpen;
      }
    }

    const result = await popupPromise;
    const finishedAt = Date.now();
    clearPendingGoogleRedirect();

    const popupClosed = closePopupWindowSafely(capturedPopup);

    return {
      transport: "popup",
      user: result.user,
      popupClosed,
      timings: {
        popupOpenMs: Math.max(0, popupOpenedAt - startedAt),
        googleAuthMs: Math.max(0, finishedAt - popupOpenedAt),
      },
    };
  } catch (err: any) {
    closePopupWindowSafely(capturedPopup);
    broadcastOAuthPopupLifecycle("AUTH_ABORT");

    const code = err?.code ? String(err.code) : "";
    if (isPopupFallbackErrorCode(code)) {
      savePendingRedirectDestination(intendedDestination);
      markPendingGoogleRedirect();
      try {
        await signInWithRedirect(authInstance, googleProvider);
        return { transport: "redirect", user: null };
      } catch (redirectErr) {
        clearPendingGoogleRedirect();
        consumePendingRedirectDestination();
        throw redirectErr;
      }
    }
    throw err;
  }
}

/**
 * Sign in with Google using full-page OAuth Redirect
 */
export async function signInWithGoogleRedirect(
  intendedDestination?: string | null
): Promise<void> {
  if (!isFirebaseConfigured()) {
    const error: any = new Error("Firebase Authentication is not configured.");
    error.code = "auth/api-key-not-configured";
    throw error;
  }
  const authInstance = getFirebaseAuth();
  await ensureFirebaseAuthPersistence(authInstance);
  savePendingRedirectDestination(intendedDestination);
  markPendingGoogleRedirect();
  try {
    await signInWithRedirect(authInstance, googleProvider);
  } catch (err) {
    clearPendingGoogleRedirect();
    consumePendingRedirectDestination();
    throw err;
  }
}

/**
 * Centralized, bounded OAuth redirect callback resolver.
 * Clears in-flight promise on settle so StrictMode remounts or retries never hang.
 */
export async function resolveGoogleRedirectSession(): Promise<{
  user: User | null;
  error?: string;
  errorCode?: string;
  timedOut?: boolean;
}> {
  if (!isFirebaseConfigured()) return { user: null };
  if (redirectResultPromise) return redirectResultPromise;

  redirectResultPromise = (async () => {
    try {
      const wasPendingRedirect = hasPendingGoogleRedirect();
      const authInstance = getFirebaseAuth();
      await ensureFirebaseAuthPersistence(authInstance);
      const result = await withAuthTimeout(
        getRedirectResult(authInstance),
        12000,
        "Google redirect verification timed out. Please try again."
      );
      clearPendingGoogleRedirect();
      return {
        user: result?.user || (wasPendingRedirect ? authInstance.currentUser : null),
      };
    } catch (err: any) {
      clearPendingGoogleRedirect();
      const code = err?.code ? String(err.code) : undefined;
      return {
        user: null,
        errorCode: code,
        timedOut: code === "auth/timeout",
        error: formatFirebaseAuthError(
          err,
          "Unable to complete Google Sign-In. Please try again."
        ),
      };
    } finally {
      redirectResultPromise = null;
    }
  })();

  return redirectResultPromise;
}

/**
 * Bounded auth-state wait for redirect restoration when getRedirectResult returns null.
 */
export async function waitForRestoredAuthUser(timeoutMs = 3500): Promise<User | null> {
  if (!isFirebaseConfigured()) return null;
  const authInstance = getFirebaseAuth();
  if (authInstance.currentUser) return authInstance.currentUser;

  return new Promise<User | null>((resolve) => {
    let settled = false;
    let unsubscribe: (() => void) | null = null;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (unsubscribe) unsubscribe();
      resolve(authInstance.currentUser || null);
    }, timeoutMs);

    unsubscribe = onAuthStateChanged(authInstance, (user) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (unsubscribe) unsubscribe();
      resolve(user);
    });
  });
}

/**
 * Check returning redirect authentication result from Google OAuth
 */
export async function checkRedirectLoginResult(): Promise<User | null> {
  const { user } = await resolveGoogleRedirectSession();
  return user;
}

/**
 * Subscribe to Firebase Auth state changes using the shared Auth singleton.
 */
export function subscribeToAuthState(callback: (user: User | null) => void): () => void {
  if (!isFirebaseConfigured()) return () => {};
  const authInstance = getFirebaseAuth();
  return onAuthStateChanged(authInstance, callback);
}

/**
 * Sign in with Email and Password via Firebase
 */
export async function signInWithEmail(email: string, pass: string): Promise<User> {
  if (!isFirebaseConfigured()) {
    const error: any = new Error("Firebase Authentication is not configured.");
    error.code = "auth/api-key-not-configured";
    throw error;
  }
  const authInstance = getFirebaseAuth();
  const result = await signInWithEmailAndPassword(authInstance, email, pass);
  return result.user;
}

/**
 * Sign up with Email and Password via Firebase and immediately send verification email
 */
export async function signUpWithEmail(
  email: string,
  pass: string,
  displayName?: string
): Promise<User> {
  if (!isFirebaseConfigured()) {
    const error: any = new Error("Firebase Authentication is not configured.");
    error.code = "auth/api-key-not-configured";
    throw error;
  }
  const authInstance = getFirebaseAuth();
  const result = await createUserWithEmailAndPassword(authInstance, email, pass);
  if (displayName && result.user) {
    await updateProfile(result.user, { displayName });
  }
  if (result.user && !result.user.emailVerified) {
    await sendEmailVerification(result.user);
  }
  return result.user;
}

/**
 * Resend Firebase email verification link for current user
 */
export async function resendCurrentUserVerification(): Promise<void> {
  const authInstance = getFirebaseAuth();
  if (!authInstance.currentUser) {
    throw new Error("No active authentication session to verify.");
  }
  await sendEmailVerification(authInstance.currentUser);
}

/**
 * Send password reset email via Firebase Authentication
 */
export async function sendFirebasePasswordReset(email: string): Promise<void> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase Authentication is not configured.");
  }
  const authInstance = getFirebaseAuth();
  await sendPasswordResetEmail(authInstance, email.trim().toLowerCase());
}

/**
 * Link Google OAuth provider to the currently signed-in email/password Firebase user
 */
export async function linkGoogleToCurrentUser(): Promise<User> {
  const authInstance = getFirebaseAuth();
  if (!authInstance.currentUser) {
    throw new Error("Please sign in first before linking a Google account.");
  }
  const res = await linkWithPopup(authInstance.currentUser, googleProvider);
  return res.user;
}

/**
 * Reauthenticate current Firebase user prior to sensitive administrative actions
 */
export async function reauthenticateCurrentUser(password?: string): Promise<string> {
  const authInstance = getFirebaseAuth();
  const user = authInstance.currentUser;
  if (!user) {
    throw new Error("No active Firebase session.");
  }
  const usesPassword = user.providerData.some((p) => p.providerId === "password");
  if (usesPassword && password && user.email) {
    const cred = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, cred);
  } else {
    await reauthenticateWithPopup(user, googleProvider);
  }
  return user.getIdToken(true);
}

/**
 * Retrieve fresh Firebase ID token for backend verification
 */
export async function getCurrentIdToken(forceRefresh = true): Promise<string | null> {
  if (!isFirebaseConfigured()) return null;
  const authInstance = getFirebaseAuth();
  const user = authInstance.currentUser;
  if (!user) return null;
  return user.getIdToken(forceRefresh);
}

/**
 * Sign out of Firebase Auth
 */
export async function signOutFirebaseUser(): Promise<void> {
  try {
    if (isFirebaseConfigured()) {
      const authInstance = getFirebaseAuth();
      await signOut(authInstance);
    }
  } catch (error) {
    console.error("Firebase signOut note:", error);
  }
}
