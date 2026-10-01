import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

function applySecurityHeaders(headers: Headers) {
  try {
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("X-Frame-Options", "SAMEORIGIN");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  } catch {
    // Ignore if immutable
  }
}

function applyCachingHeaders(request: Request, headers: Headers, status: number) {
  try {
    if (headers.has("Cache-Control")) {
      return;
    }
    const url = new URL(request.url);
    const pathname = url.pathname;

    // 1. Static hashed assets, fonts, icons, images
    if (
      pathname.startsWith("/_build/") ||
      pathname.startsWith("/assets/") ||
      pathname.startsWith("/food/") ||
      /\.(?:js|css|woff2?|ttf|eot|png|jpe?g|webp|avif|svg|ico)$/i.test(pathname)
    ) {
      headers.set("Cache-Control", "public, max-age=31536000, immutable");
      return;
    }

    // 2. Private/Authenticated routes - must never be cached by CDN or edge
    if (
      pathname.startsWith("/staff") ||
      pathname.startsWith("/admin") ||
      pathname.startsWith("/checkout") ||
      pathname.startsWith("/login") ||
      pathname.startsWith("/api/")
    ) {
      headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
      return;
    }

    // 3. Storefront HTML SSR pages: Fast edge delivery with stale-while-revalidate
    if (status === 200) {
      const ct = headers.get("content-type") ?? "";
      if (ct.includes("text/html")) {
        const existingVary = headers.get("Vary");
        if (!existingVary) {
          headers.set("Vary", "Cookie");
        } else if (!existingVary.includes("Cookie")) {
          headers.set("Vary", `${existingVary}, Cookie`);
        }
        headers.set("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
      }
    }
  } catch {
    // Ignore URL parsing or header mutation errors
  }
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(
  request: Request,
  response: Response,
): Promise<Response> {
  applySecurityHeaders(response.headers);
  applyCachingHeaders(request, response.headers, response.status);
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  const errorHeaders = new Headers({
    "content-type": "text/html; charset=utf-8",
  });
  applySecurityHeaders(errorHeaders);
  return new Response(renderErrorPage(), {
    status: 500,
    headers: errorHeaders,
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(request, response);
    } catch (error) {
      console.error("[Fatal Server Error]", error);
      const errorHeaders = new Headers({
        "content-type": "text/html; charset=utf-8",
      });
      applySecurityHeaders(errorHeaders);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: errorHeaders,
      });
    }
  },
};
