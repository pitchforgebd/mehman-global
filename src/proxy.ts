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

  // A path nobody has published is rewritten to `/_404`, which is a static
  // route whose only job is to call `notFound()` (D-092). The visitor keeps
  // the address they typed and gets a real 404.
  //
  // The page below cannot produce the status itself. `notFound()` from inside
  // `(site)` arrives after the response has begun — the site layout reads the
  // menus, so it is async, so the shell is already streaming
  // (vercel/next.js#98518) — and that is a soft 404, which docs/08 section A1
  // is specifically about avoiding. The status is not set here either: Next
  // discards a rewrite's status and takes the destination's, so `/_404` has to
  // be the thing that says 404.
  //
  // Phase 7 replaces this list with one read from the published routes, since
  // the CMS can create a page at any slug.
  if (!isKnownPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/_404";
    return applySecurityHeaders(NextResponse.rewrite(url), request);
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

/**
 * Extensions that `public/` actually serves.
 *
 * A whitelist, not "any path with a dot in it". That rule let every dotted
 * path through to the app — `/.env`, `/db-backup.sql`, `/wp-config.bak` — and
 * because a path that reaches the catch-all cannot answer 404 under Cache
 * Components, each one answered **200** with an error page. Nothing leaked,
 * but a scanner reading status codes was told every file it guessed exists,
 * and so was every crawler (docs/08 section A1).
 */
const STATIC_FILE = /\.(?:svg|png|jpe?g|webp|avif|ico|webmanifest|xml|txt|pdf|woff2?|mp4|webm)$/i;

function isKnownPath(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  if (PASSTHROUGH.some((pattern) => pattern.test(pathname))) return true;
  // A dotfile is never a public asset, whatever it ends in.
  if (pathname.split("/").some((segment) => segment.startsWith("."))) return false;
  return STATIC_FILE.test(pathname);
}

export const config = {
  /* Skip Next's own static output and the public media rewrite: those are
     served with immutable caching and gain nothing from these headers. */
  matcher: ["/((?!_next/static|_next/image|media/|favicon.ico).*)"],
};
