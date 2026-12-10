import { NextResponse, type NextRequest } from "next/server";

const COMMERCIAL_HOST = "clinic.noorulqamar.com";
const PERSONAL_HOST = "dr.noorulqamar.com";

const PERSONAL_ONLY_PREFIXES = [
  "/about",
  "/womens-health",
  "/mens-health",
  "/treatments",
  "/blog",
  "/contact",
  "/cancellation-refund",
];

const SAAS_ENTRY_PREFIXES = [
  "/login",
  "/register",
  "/setup-super-admin",
];

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/patients",
  "/prescriptions",
  "/medicines",
  "/medicine-database",
  "/clinical-library",
  "/clinical-libraries",
  "/repertory",
  "/clinic",
  "/admin",
  "/super-admin",
  "/settings",
];

// Patterns commonly used by automated exploit scanners and scrapers
const MALICIOUS_PATTERNS = [
  /\.\./,                          // Directory traversal
  /\/\.env/i,                      // Environment file probe
  /\/\.git/i,                      // Git metadata probe
  /\/\.vscode/i,                   // IDE configuration probe
  /wp-config/i,                    // WordPress config probe
  /wp-admin/i,                     // WordPress admin probe
  /phpinfo/i,                      // PHP info leak
  /<script/i,                      // Direct XSS script tags in URL
  /union\s+select/i,               // SQL injection attempts
  /select\s+.*\s+from/i,           // Raw SQL injection probes
  /\.(php|asp|aspx|jsp|cgi|sql|bak|yml|yaml|ini|sh|bash)$/i, // Suspicious file extensions
];

// Simple in-memory sliding window rate limiter
interface RateLimitRecord {
  count: number;
  resetAt: number;
}
const rateLimitMap = new Map<string, RateLimitRecord>();

function isRateLimited(ip: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return false;
  }

  record.count += 1;
  return record.count > limit;
}

if (typeof setInterval !== "undefined") {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitMap.entries()) {
      if (now > record.resetAt) {
        rateLimitMap.delete(key);
      }
    }
  }, 5 * 60 * 1000);
  if (timer && typeof (timer as any).unref === "function") {
    (timer as any).unref();
  }
}

const KNOWN_PLACEHOLDER_SECRETS = new Set([
  "your-32-character-secret-key-placeholder",
  "homeorx-secret-key-production-2026-secure-auth-jwt",
  "changeme",
  "secret",
]);

function base64UrlToUint8Array(str: string): Uint8Array {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function base64UrlToUtf8(str: string): string {
  const bytes = base64UrlToUint8Array(str);
  return new TextDecoder().decode(bytes);
}

async function verifyEdgeSessionToken(
  token: string
): Promise<{ valid: boolean; role?: string }> {
  if (!token || !token.includes(".")) return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 2) return { valid: false };
  const [data, signature] = parts;
  if (!data || !signature) return { valid: false };

  const secret = (process.env.SESSION_SECRET || process.env.AUTH_SECRET || "").trim();
  if (!secret || secret.length < 32 || KNOWN_PLACEHOLDER_SECRETS.has(secret)) {
    return { valid: false };
  }

  try {
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );
    const sigBytes = base64UrlToUint8Array(signature);
    const dataBytes = new TextEncoder().encode(data);
    const isValidSig = await crypto.subtle.verify("HMAC", key, sigBytes as BufferSource, dataBytes as BufferSource);
    if (!isValidSig) return { valid: false };

    const payload = JSON.parse(base64UrlToUtf8(data));
    if (!payload?.doctorId || !payload?.tenantId || !payload?.role || !payload?.exp) {
      return { valid: false };
    }
    if (typeof payload.exp !== "number" || payload.exp < Date.now()) {
      return { valid: false };
    }
    return { valid: true, role: String(payload.role) };
  } catch {
    return { valid: false };
  }
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const rawHostHeader = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim();
  const host = rawHostHeader.split(":")[0].toLowerCase();
  const isLocalHost = host === "localhost" || host === "127.0.0.1" || host === "";
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto = forwardedProto || (isLocalHost ? "http" : "https");
  const publicOrigin = !isLocalHost && rawHostHeader ? `${proto}://${rawHostHeader}` : request.nextUrl.origin;
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "127.0.0.1";

  // 1. Exploit & Attack Pattern Shield
  for (const pattern of MALICIOUS_PATTERNS) {
    if (pattern.test(pathname) || pattern.test(request.nextUrl.search)) {
      return new NextResponse("Access Denied: Malformed or prohibited request.", {
        status: 403,
        headers: {
          "Content-Type": "text/plain",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  }

  // 2. Allow static assets immediately (never bypass /api/ routes)
  const isStaticFile =
    !pathname.startsWith("/api/") &&
    /\.(png|jpe?g|gif|webp|avif|svg|ico|css|js|map|woff2?|ttf|eot|txt|xml|json|webmanifest)$/i.test(
      pathname
    );
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/static") ||
    pathname.startsWith("/images") ||
    isStaticFile
  ) {
    return NextResponse.next();
  }

  // Bypass rate-limiting and X-Frame-Options for Firebase Auth helper proxy routes
  if (
    pathname.startsWith("/__/auth/") ||
    pathname.startsWith("/__/firebase/") ||
    pathname.startsWith("/api/firebase-auth/")
  ) {
    return NextResponse.next();
  }

  // 3. Rate Limiting on Sensitive Authentication & Bootstrap Endpoints
  const isAuthRoute =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/setup-super-admin" ||
    pathname.startsWith("/api/auth");

  if (isAuthRoute) {
    if (isRateLimited(`auth:${ip}`, 30, 60 * 1000)) {
      return new NextResponse(
        JSON.stringify({
          error: "Too many authentication attempts. Please try again in 1 minute.",
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": "60",
          },
        }
      );
    }
  }

  if (isRateLimited(`gen:${ip}`, 200, 60 * 1000)) {
    return new NextResponse("Too Many Requests. Please slow down.", {
      status: 429,
      headers: { "Retry-After": "30" },
    });
  }

  const sessionCookie = request.cookies.get("homeorx_session_token")?.value;
  const sessionCheck = sessionCookie
    ? await verifyEdgeSessionToken(sessionCookie)
    : { valid: false };

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isSaasEntry = SAAS_ENTRY_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isPersonalOnly = PERSONAL_ONLY_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  // Domain Separation: Commercial HomeoRX Platform (clinic.noorulqamar.com)
  if (host === COMMERCIAL_HOST) {
    if (pathname === "/") {
      const target = sessionCheck.valid ? "/dashboard" : "/login";
      return NextResponse.redirect(new URL(target, `https://${COMMERCIAL_HOST}`));
    }
    if (isPersonalOnly) {
      return NextResponse.redirect(
        new URL(`${pathname}${search}`, `https://${PERSONAL_HOST}`)
      );
    }
  }

  // Domain Separation: Personal Doctor Website (dr.noorulqamar.com)
  if (host === PERSONAL_HOST && (isSaasEntry || isProtected)) {
    return NextResponse.redirect(
      new URL(`${pathname}${search}`, `https://${COMMERCIAL_HOST}`)
    );
  }

  const isReauth = request.nextUrl.searchParams.get("reauth") === "1";

  // Redirect already cryptographically verified users away from login/register
  // unless server-side verification requested re-authentication (e.g. stale tokenVersion / pre-MFA token).
  if ((pathname === "/login" || pathname === "/register") && sessionCheck.valid && !isReauth) {
    const rawCallback = request.nextUrl.searchParams.get("callbackUrl");
    const safeCallback =
      rawCallback &&
      rawCallback.startsWith("/") &&
      !rawCallback.startsWith("//") &&
      !rawCallback.startsWith("/login") &&
      !rawCallback.startsWith("/register") &&
      !rawCallback.startsWith("/api/")
        ? rawCallback
        : "/dashboard";
    return NextResponse.redirect(new URL(safeCallback, publicOrigin));
  }

  // Strictly block protected clinical & admin workspaces when no valid cryptographic session exists
  if (isProtected && !sessionCheck.valid) {
    const loginUrl = new URL("/login", publicOrigin);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    const res = NextResponse.redirect(loginUrl);
    if (sessionCookie) {
      res.cookies.delete("homeorx_session_token");
    }
    return res;
  }

  // Edge guard for Super Admin portal
  if (
    (pathname === "/admin" || pathname.startsWith("/admin/")) &&
    sessionCheck.role !== "SUPER_ADMIN"
  ) {
    return NextResponse.redirect(new URL("/dashboard", publicOrigin));
  }

  const response = NextResponse.next();
  if (isReauth && sessionCookie) {
    response.cookies.delete("homeorx_session_token");
  }
  if (
    isProtected ||
    pathname === "/setup-super-admin" ||
    pathname.startsWith("/setup-super-admin/")
  ) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
