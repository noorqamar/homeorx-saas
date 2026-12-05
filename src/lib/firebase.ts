import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  EmailAuthProvider,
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
  return {
    apiKey: (process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "").trim(),
    authDomain: (process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "").trim(),
    projectId: (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "").trim(),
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

export function getFirebaseAuth(): Auth {
  const appInstance = getOrInitFirebaseApp();
  return getAuth(appInstance);
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account",
});

/**
 * Sign in with Google Popup via Firebase
 */
export async function signInWithGooglePopup(): Promise<User> {
  if (!isFirebaseConfigured()) {
    const error: any = new Error("Firebase Authentication is not configured.");
    error.code = "auth/api-key-not-configured";
    throw error;
  }
  const authInstance = getFirebaseAuth();
  const result = await signInWithPopup(authInstance, googleProvider);
  return result.user;
}

/**
 * Sign in with Google Redirect (Fallback when browser blocks popups)
 */
export async function signInWithGoogleRedirect(): Promise<void> {
  if (!isFirebaseConfigured()) {
    const error: any = new Error("Firebase Authentication is not configured.");
    error.code = "auth/api-key-not-configured";
    throw error;
  }
  const authInstance = getFirebaseAuth();
  await signInWithRedirect(authInstance, googleProvider);
}

/**
 * Check returning redirect authentication result from Google OAuth
 */
export async function checkRedirectLoginResult(): Promise<User | null> {
  if (!isFirebaseConfigured()) return null;
  try {
    const authInstance = getFirebaseAuth();
    const result = await getRedirectResult(authInstance);
    return result?.user || null;
  } catch (err: any) {
    console.warn("getRedirectResult note:", err?.code || err?.message);
    return null;
  }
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
