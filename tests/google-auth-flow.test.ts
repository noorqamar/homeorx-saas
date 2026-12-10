import assert from "node:assert/strict";
import {
  broadcastOAuthPopupLifecycle,
  clearAuthDiagnostics,
  getAuthStageLabel,
  getRecentAuthDiagnostics,
  injectOAuthPopupLifecycleScript,
  isAuthCancelledErrorCode,
  isPopupFallbackErrorCode,
  recordAuthDiagnostic,
  sanitizePostLoginPath,
  withAuthTimeout,
} from "../src/lib/auth-flow";
import {
  createCoopSafePopupProxy,
  formatFirebaseAuthError,
} from "../src/lib/firebase";

let passed = 0;

async function runTest(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`✅ PASS: ${name}`);
  } catch (err) {
    console.error(`❌ FAIL: ${name}`);
    throw err;
  }
}

async function main() {
  await runTest("1. Auth stage labels cover complete lifecycle without indefinite loading copy", () => {
    assert.equal(getAuthStageLabel("IDLE"), "Sign in with Google");
    assert.equal(getAuthStageLabel("AUTHENTICATING", "google-popup"), "Connecting to Google...");
    assert.equal(getAuthStageLabel("VERIFYING_ACCOUNT", "google-popup"), "Verifying Google account...");
    assert.equal(getAuthStageLabel("VERIFYING_SESSION", "google-popup"), "Securing your session...");
    assert.equal(getAuthStageLabel("LOADING_WORKSPACE", "google-popup"), "Loading your clinic workspace...");
    assert.equal(getAuthStageLabel("SUCCESS", "google-popup"), "Login successful.");
    assert.equal(getAuthStageLabel("AUTHENTICATING", "email"), "Verifying Credentials...");
  });

  await runTest("2. Popup-blocked & unsupported environment trigger redirect fallback", () => {
    assert.equal(isPopupFallbackErrorCode("auth/popup-blocked"), true);
    assert.equal(isPopupFallbackErrorCode("auth/operation-not-supported-in-this-environment"), true);
    assert.equal(isPopupFallbackErrorCode("auth/popup-closed-by-user"), false);
    assert.equal(isPopupFallbackErrorCode("auth/network-request-failed"), false);
  });

  await runTest("3. Popup closed & OAuth cancellation handled cleanly", () => {
    assert.equal(isAuthCancelledErrorCode("auth/popup-closed-by-user"), true);
    assert.equal(isAuthCancelledErrorCode("auth/user-cancelled"), true);
    assert.equal(isAuthCancelledErrorCode("auth/cancelled-popup-request"), true);
    assert.equal(isAuthCancelledErrorCode("auth/unauthorized-domain"), false);

    const msg = formatFirebaseAuthError({ code: "auth/popup-closed-by-user" });
    assert.ok(msg.toLowerCase().includes("cancelled"));
    assert.ok(!msg.includes("auth/"));
  });

  await runTest("4. Unauthorized domain, network failure, and expired session errors map cleanly", () => {
    const domainMsg = formatFirebaseAuthError({ code: "auth/unauthorized-domain" });
    assert.ok(domainMsg.toLowerCase().includes("authorized"));
    assert.ok(!domainMsg.includes("auth/"));

    const netMsg = formatFirebaseAuthError({ code: "auth/network-request-failed" });
    assert.ok(netMsg.toLowerCase().includes("network"));

    const expMsg = formatFirebaseAuthError({ code: "auth/expired-action-code" });
    assert.ok(expMsg.toLowerCase().includes("expired"));

    const timeoutMsg = formatFirebaseAuthError({ code: "auth/timeout" });
    assert.ok(timeoutMsg.toLowerCase().includes("retry"));
  });

  await runTest("5. withAuthTimeout prevents infinite hangs and never falsely reports success", async () => {
    const fast = await withAuthTimeout(Promise.resolve("ok"), 500, "timed out");
    assert.equal(fast, "ok");

    const neverResolves = new Promise<string>(() => {});
    await assert.rejects(
      () => withAuthTimeout(neverResolves, 40, "Google redirect verification timed out."),
      (err: any) => err?.code === "auth/timeout" && /timed out/i.test(err?.message)
    );
  });

  await runTest("6. Post-login destination sanitization blocks open redirects & login loops", () => {
    assert.equal(sanitizePostLoginPath("/patients/new"), "/patients/new");
    assert.equal(sanitizePostLoginPath("/admin"), "/admin");
    assert.equal(sanitizePostLoginPath("https://evil.example.com"), "/dashboard");
    assert.equal(sanitizePostLoginPath("//evil.example.com"), "/dashboard");
    assert.equal(sanitizePostLoginPath("/login?foo=1"), "/dashboard");
    assert.equal(sanitizePostLoginPath("/api/auth/session"), "/dashboard");
    assert.equal(sanitizePostLoginPath(null, "/admin"), "/admin");
  });

  await runTest("7. Structured diagnostics log stage & timing without leaking tokens or secrets", () => {
    clearAuthDiagnostics();
    const evt = recordAuthDiagnostic({
      method: "google-popup",
      stage: "SUCCESS",
      transport: "popup",
      elapsedMs: 412,
      firebaseSucceeded: true,
      backendSessionSucceeded: true,
      workspaceResolved: true,
      popupClosedAfterAuth: true,
      outcome: "success",
    });

    assert.equal(evt.method, "google-popup");
    assert.equal(evt.stage, "SUCCESS");
    assert.equal(evt.elapsedMs, 412);
    assert.equal(evt.popupClosedAfterAuth, true);
    assert.ok(evt.timestamp);
    assert.equal(getRecentAuthDiagnostics().length, 1);

    const serialized = JSON.stringify(evt);
    assert.ok(!serialized.includes("idToken"));
    assert.ok(!serialized.includes("password"));
    assert.ok(!serialized.includes("refreshToken"));
  });

  await runTest("8. COOP-safe popup proxy prevents false 8s cancellation while preserving close/focus", () => {
    let closedCalled = false;
    let focusedCalled = false;
    const mockCoopSeveredWin = {
      closed: true, // Chromium sets this to true when accounts.google.com sends COOP: same-origin
      close() {
        closedCalled = true;
      },
      focus() {
        focusedCalled = true;
      },
    } as unknown as Window;

    const proxyWin = createCoopSafePopupProxy(mockCoopSeveredWin);
    assert.equal(proxyWin.closed, false);
    proxyWin.focus();
    proxyWin.close();
    assert.equal(focusedCalled, true);
    assert.equal(closedCalled, true);
  });

  await runTest("9. /__/auth/handler lifecycle script injection & safe BroadcastChannel cleanup", () => {
    const sampleFirebaseHandlerHtml = `<!DOCTYPE html><html><head><script nonce="firebase-auth-helper">fireauth.oauthhelper.widget.initialize();</script></head><body></body></html>`;
    const injected = injectOAuthPopupLifecycleScript(sampleFirebaseHandlerHtml);
    assert.ok(injected.includes("homeorx_oauth_lifecycle"));
    assert.ok(injected.includes("AUTH_COMPLETE"));
    assert.ok(injected.includes("window.close()"));

    // Idempotent & ignores non-handler HTML
    assert.equal(injectOAuthPopupLifecycleScript(injected), injected);
    assert.equal(injectOAuthPopupLifecycleScript("<html><body>plain</body></html>"), "<html><body>plain</body></html>");

    // SSR/Node safe no-op
    broadcastOAuthPopupLifecycle("AUTH_COMPLETE");
  });

  await runTest("10. Distinct cancellation, redirect-cancel, internal-error & operation-not-allowed mappings", () => {
    assert.equal(isAuthCancelledErrorCode("auth/redirect-cancelled-by-user"), true);
    const userCancelMsg = formatFirebaseAuthError({ code: "auth/user-cancelled" });
    const popupClosedMsg = formatFirebaseAuthError({ code: "auth/popup-closed-by-user" });
    const supersededMsg = formatFirebaseAuthError({ code: "auth/cancelled-popup-request" });
    assert.notEqual(popupClosedMsg, supersededMsg);
    assert.ok(userCancelMsg.toLowerCase().includes("cancelled"));
    assert.ok(popupClosedMsg.toLowerCase().includes("cancelled"));

    const internalMsg = formatFirebaseAuthError({ code: "auth/internal-error" });
    assert.ok(internalMsg.toLowerCase().includes("configuration") || internalMsg.toLowerCase().includes("server"));
    assert.ok(!internalMsg.includes("auth/"));

    const notAllowedMsg = formatFirebaseAuthError({ code: "auth/operation-not-allowed" });
    assert.ok(notAllowedMsg.toLowerCase().includes("enabled"));
    assert.ok(!notAllowedMsg.includes("auth/"));
  });

  await runTest("11. COOP-safe popup proxy tracks explicit close() & reuses dynamic upstream nonce", () => {
    let closedCalled = false;
    const mockWin = {
      closed: true,
      close() {
        closedCalled = true;
      },
    } as unknown as Window;
    const proxyWin = createCoopSafePopupProxy(mockWin);
    assert.equal(proxyWin.closed, false);
    proxyWin.close();
    assert.equal(closedCalled, true);
    assert.equal(proxyWin.closed, true);

    const dynamicNonceHtml = `<!DOCTYPE html><html><head><script nonce="dyn-nonce-xyz">fireauth.oauthhelper.widget.initialize();</script></head><body></body></html>`;
    const injectedDynamic = injectOAuthPopupLifecycleScript(dynamicNonceHtml);
    assert.ok(injectedDynamic.includes('nonce="dyn-nonce-xyz"'));
  });

  console.log(`\n🎉 All ${passed} Google Auth Flow & Reliability tests passed!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
