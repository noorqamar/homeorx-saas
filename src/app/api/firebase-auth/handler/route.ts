import { NextRequest, NextResponse } from "next/server";
import { injectOAuthPopupLifecycleScript } from "@/lib/auth-flow";

const UPSTREAM_ORIGIN = "https://homeorx-4d877.firebaseapp.com";
const UPSTREAM_HANDLER_URL = `${UPSTREAM_ORIGIN}/__/auth/handler`;

function getPublicOrigin(request: NextRequest): string {
  const rawHost = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim();
  if (!rawHost) return request.nextUrl.origin;
  const hostOnly = rawHost.split(":")[0].toLowerCase();
  const isLocalHost = hostOnly === "localhost" || hostOnly === "127.0.0.1";
  const proto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (isLocalHost ? "http" : "https");
  return `${proto}://${rawHost}`;
}

async function proxyAuthHandler(request: NextRequest) {
  const upstreamUrl = `${UPSTREAM_HANDLER_URL}${request.nextUrl.search}`;
  const publicOrigin = getPublicOrigin(request);
  const forwardedHost = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim();
  const cookieHeader = request.headers.get("cookie");

  const init: RequestInit = {
    method: request.method,
    redirect: "manual",
    headers: {
      "user-agent": request.headers.get("user-agent") || "HomeoRX-Auth-Proxy",
      accept: request.headers.get("accept") || "text/html,*/*",
      ...(request.headers.get("content-type")
        ? { "content-type": request.headers.get("content-type")! }
        : {}),
      ...(cookieHeader ? { cookie: cookieHeader } : {}),
      ...(forwardedHost ? { "x-forwarded-host": forwardedHost } : {}),
    },
  };

  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = await request.arrayBuffer();
  }

  const upstreamRes = await fetch(upstreamUrl, init);
  const contentType = upstreamRes.headers.get("content-type") || "text/html; charset=utf-8";

  const headers = new Headers();
  headers.set("Content-Type", contentType);
  headers.set("Cache-Control", "private, no-store, max-age=0");
  headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");

  const setCookies =
    typeof upstreamRes.headers.getSetCookie === "function"
      ? upstreamRes.headers.getSetCookie()
      : upstreamRes.headers.get("set-cookie")
        ? [upstreamRes.headers.get("set-cookie")!]
        : [];
  for (const sc of setCookies) {
    const rewrittenCookie = sc.replace(/;\s*domain=[^;]*firebaseapp\.com/gi, "");
    headers.append("Set-Cookie", rewrittenCookie);
  }

  const location = upstreamRes.headers.get("location");
  if (location) {
    const rewrittenLocation = location.startsWith(UPSTREAM_ORIGIN)
      ? `${publicOrigin}${location.slice(UPSTREAM_ORIGIN.length)}`
      : location;
    headers.set("Location", rewrittenLocation);
    return new NextResponse(null, { status: upstreamRes.status, headers });
  }

  if (contentType.includes("text/html")) {
    const html = await upstreamRes.text();
    const nonceMatch = html.match(/<script[^>]+nonce=["']([^"']+)["']/i);
    const enhancedHtml = (injectOAuthPopupLifecycleScript as (h: string, n?: string) => string)(
      html,
      nonceMatch?.[1]
    );
    return new NextResponse(enhancedHtml, {
      status: upstreamRes.status,
      headers,
    });
  }

  const body = await upstreamRes.arrayBuffer();
  return new NextResponse(body, {
    status: upstreamRes.status,
    headers,
  });
}

export async function GET(request: NextRequest) {
  return proxyAuthHandler(request);
}

export async function POST(request: NextRequest) {
  return proxyAuthHandler(request);
}
