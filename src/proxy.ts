import { NextResponse, type NextRequest } from "next/server";

import { categories, posts } from "@/content/fixtures/posts";
import { routes } from "@/content/fixtures/routes";

/**
 * Proxy — Next 16's replacement for middleware.ts (docs/01 section 5).
 *
 * Runs on the Node.js runtime, always: setting a `runtime` option here throws.
 * Stays thin by design (docs/15 section 2) — headers and URL normalisation only,
 * never a database call and never an authorisation decision. The admin session
 * check added in Phase 5 is optimistic; real authorisation lives in
 * requireUser/requirePermission on every action and loader (docs/07 section 4).
 *
 * Content-Security-Policy is deliberately absent. docs/14 assigns it to Phase 5,
 * once the script inventory is known; the two-profile design is in docs/07
 * section 8 and decision D-004.
 */

function applySecurityHeaders(response: NextResponse, request: NextRequest): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  );
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");

  // HSTS only over HTTPS. `preload` is withheld until HTTPS is confirmed on
  // every host and subdomain (docs/07 section 8).
  const proto =
    request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  if (proto === "https") {
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  }

  const isAdmin = request.nextUrl.pathname.startsWith("/admin");
  if (isAdmin) {
    // The admin is never framed.
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "private, no-store");
  } else {
    // SAMEORIGIN, not DENY: the CMS live-preview pane iframes the public site
    // (docs/07 section 8).
    response.headers.set("X-Frame-Options", "SAMEORIGIN");
  }

  return response;
}

export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;

  /* docs/08 section A1 — one canonical URL per page. Lowercase, no trailing
     slash. Both normalisations are permanent redirects so link equity is kept
     and crawlers stop requesting the variant. */
  const isRootPath = pathname === "/";
  const hasUppercase = pathname !== pathname.toLowerCase();
  const hasTrailingSlash = !isRootPath && pathname.endsWith("/");

  if (hasUppercase || hasTrailingSlash) {
    const url = request.nextUrl.clone();
    let next = pathname.toLowerCase();
    if (!isRootPath) next = next.replace(/\/+$/, "");
    url.pathname = next === "" ? "/" : next;
    url.search = search;
    return applySecurityHeaders(NextResponse.redirect(url, 301), request);
  }

  // A path nobody has published is answered here, with the status, rather
  // than by the page. `notFound()` cannot set one under Cache Components: the
  // prerendered shell has already started streaming by the time the page
  // resolves, so the first request to an unknown URL answers 200 and only
  // later ones answer 404 (vercel/next.js#98518). That is a soft 404, which
  // docs/08 section A1 is specifically about avoiding.
  //
  // Phase 7 replaces this list with one read from the published routes, since
  // the CMS can create a page at any slug.
  //
  // Known residue: the very first unknown URL a process serves still answers
  // 200, because `/_404` itself has to render once before it is cached and
  // that first render streams. One per deploy rather than one per URL.
  if (!isKnownPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/_404";
    return applySecurityHeaders(NextResponse.rewrite(url, { status: 404 }), request);
  }

  return applySecurityHeaders(NextResponse.next(), request);
}

/** Paths the app serves. Everything else is a 404 before it reaches a route. */
const PUBLIC_PATHS = new Set([
  ...routes.map((route) => route.path),
  ...posts.map((post) => `/blog/${post.slug}`),
  ...categories.map((category) => `/blog/category/${category.slug}`),
]);

const PASSTHROUGH = [
  /^\/api\//,
  /^\/admin(\/|$)/,
  /^\/_next\//,
  /^\/_styleguide(\/|$)/,
  /^\/_404$/,
  /^\/(sitemap\.xml|robots\.txt|manifest\.webmanifest|favicon\.ico)$/,
];

function isKnownPath(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  if (PASSTHROUGH.some((pattern) => pattern.test(pathname))) return true;
  // Files served from public/ keep their extension; the matcher already
  // excludes _next and media, so this covers images, logos and documents.
  return /\.[a-z0-9]{2,5}$/i.test(pathname);
}

export const config = {
  /* Skip Next's own static output and the public media rewrite: those are
     served with immutable caching and gain nothing from these headers. */
  matcher: ["/((?!_next/static|_next/image|media/|favicon.ico).*)"],
};
