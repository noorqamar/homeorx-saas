import { NextRequest, NextResponse } from "next/server";

const UPSTREAM_HANDLER_URL = "https://homeorx-4d877.firebaseapp.com/__/auth/handler";

const LIFECYCLE_CLOSE_SCRIPT = `<script nonce="firebase-auth-helper">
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

export function injectOAuthPopupLifecycleScript(html: string): string {
  if (!html.includes("fireauth.oauthhelper.widget.initialize")) {
    return html;
  }
  if (html.includes("homeorx_oauth_lifecycle")) {
    return html;
  }
  if (html.includes("</body>")) {
    return html.replace("</body>", `${LIFECYCLE_CLOSE_SCRIPT}\n</body>`);
  }
  return `${html}\n${LIFECYCLE_CLOSE_SCRIPT}`;
}

async function proxyAuthHandler(request: NextRequest) {
  const upstreamUrl = `${UPSTREAM_HANDLER_URL}${request.nextUrl.search}`;
  const init: RequestInit = {
    method: request.method,
    redirect: "manual",
    headers: {
      "user-agent": request.headers.get("user-agent") || "HomeoRX-Auth-Proxy",
      accept: request.headers.get("accept") || "text/html,*/*",
      ...(request.headers.get("content-type")
        ? { "content-type": request.headers.get("content-type")! }
        : {}),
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

  const location = upstreamRes.headers.get("location");
  if (location) {
    headers.set("Location", location);
    return new NextResponse(null, { status: upstreamRes.status, headers });
  }

  if (contentType.includes("text/html")) {
    const html = await upstreamRes.text();
    const enhancedHtml = injectOAuthPopupLifecycleScript(html);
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
