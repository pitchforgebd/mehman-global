import { existsSync } from "node:fs";
import { join } from "node:path";

import { NextResponse, type NextRequest } from "next/server";

import { categories, posts } from "@/content/fixtures/posts";
import { routes } from "@/content/fixtures/routes";
import { entrySlugs } from "@/lib/entry-slugs";
import { env } from "@/env";

/**
 * Proxy — Next 16's replacement for middleware.ts (docs/01 section 5).
 *
 * Runs on the Node.js runtime, always: setting a `runtime` option here throws.
 * Stays thin by design (docs/15 section 2) — headers and URL normalisation only,
 * never a database call and never an authorisation decision. The admin session
 * check added in Phase 5 is optimistic; real authorisation lives in
 * requireUser/requirePermission on every action and loader (docs/07 section 4).
 *
 * Content-Security-Policy arrives here in Phase 5, in the two profiles docs/07
 * section 8 and D-004 describe. See `contentSecurityPolicy` below for why they
 * have to differ.
 */

/**
 * Two Content-Security-Policy profiles — docs/07 section 8, D-097.
 *
 * **The public site cannot use a nonce.** A nonce has to be unique per
 * response, and the whole point of the public site is that its HTML is cached
 * and served again: either the nonce is reused, which is no protection at all,
 * or the cache is useless. So the public profile allows `'unsafe-inline'` for
 * scripts, which is what Next's own bootstrap needs, and spends its strictness
 * on everything else — `object-src 'none'`, `base-uri 'self'`,
 * `form-action 'self'`, a closed `frame-src` and a closed `connect-src`.
 *
 * **The admin can and does.** Every admin response is rendered per request, so
 * each one carries a fresh nonce and `'strict-dynamic'`, which drops the
 * host-based allowances entirely: a script runs only if this response vouched
 * for it. Nothing third-party is permitted at all, and `frame-ancestors 'none'`
 * means the dashboard cannot be framed even by this site.
 *
 * `img-src data:` is on both: the public site inlines tiny placeholders and the
 * admin renders the 2FA QR code as a data URL.
 *
 * Integration hosts (analytics, Turnstile) are listed as the ones docs/07
 * names, and the allow-list is **static, not conditional on the setting
 * being filled in** (Phase 9a). `publicCsp()` must stay a pure function with
 * no database access, for the same reason `proxy.ts` makes none at all
 * (docs/15 section 2, D-095) — reading `src/content`'s settings here to
 * decide the policy would break that. An unused host in an allow-list is not
 * a vulnerability; what is conditional is the `<script>` tag itself, which
 * `src/components/site/Analytics.tsx` renders only once the corresponding
 * ID is actually configured.
 */
const YOUTUBE = "https://www.youtube-nocookie.com";
const VIMEO = "https://player.vimeo.com";
const TURNSTILE = "https://challenges.cloudflare.com";
const GTM = "https://www.googletagmanager.com";
const GOOGLE_ANALYTICS = "https://*.google-analytics.com";
const META_PIXEL_SCRIPT = "https://connect.facebook.net";
const META_PIXEL_BEACON = "https://www.facebook.com";

/**
 * Development needs `'unsafe-eval'`, and finding that out cost an afternoon.
 *
 * Turbopack evaluates modules with `eval` and its hot-reload client reconnects
 * by reloading the page. With the production policy in place, `pnpm dev` logged
 *
 *   eval() is not supported in this environment. If this page was served with
 *   a `Content-Security-Policy` header, make sure that `unsafe-eval` is included
 *
 * and then **reloaded the page over and over** — the owner's report was "bar
 * bar auto refresh hocche", and nothing in it pointed at a header.
 *
 * So development gets `'unsafe-inline' 'unsafe-eval'` and no nonce, and
 * production gets neither. The end-to-end suite runs `pnpm build && pnpm start`,
 * so it sees the real policy and the header tests still hold.
 */
const RELAXED_FOR_DEV = process.env.NODE_ENV !== "production";

function publicCsp(https: boolean): string {
  const scriptHosts = `${TURNSTILE} ${GTM} ${META_PIXEL_SCRIPT}`;
  const connectHosts = `${GOOGLE_ANALYTICS} ${GTM} ${META_PIXEL_BEACON}`;

  return [
    "default-src 'self'",
    RELAXED_FOR_DEV
      ? `script-src 'self' 'unsafe-inline' 'unsafe-eval' ${scriptHosts}`
      : `script-src 'self' 'unsafe-inline' ${scriptHosts}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: https://i.ytimg.com ${META_PIXEL_BEACON}`,
    `frame-src ${YOUTUBE} ${VIMEO} ${TURNSTILE} https://www.google.com`,
    // `ws:` for Turbopack's hot-reload socket, development only.
    RELAXED_FOR_DEV
      ? `connect-src 'self' ws: wss: ${connectHosts}`
      : `connect-src 'self' ${connectHosts}`,
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    // Only over HTTPS, and this is not pedantry. The directive upgrades every
    // subresource request to https, and WebKit applies it on `127.0.0.1` where
    // Chromium exempts the loopback — so on the local server every script tag
    // went to an https port that is not listening, no JavaScript ran, and
    // fourteen tests failed on mobile-webkit while chromium passed. Meaningless
    // on an http origin in any case.
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

function adminCsp(nonce: string, https = true): string {
  return [
    "default-src 'self'",
    // `strict-dynamic` makes the nonce the only thing that matters: a script
    // this response did not vouch for does not run, whatever host it came from.
    // Except in development, where the hot-reload client is eval'd and the dev
    // overlay injects scripts this response never saw.
    RELAXED_FOR_DEV
      ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
      : `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    // The CV preview on an application shows a file from this site.
    "frame-src 'self'",
    RELAXED_FOR_DEV ? "connect-src 'self' ws: wss:" : "connect-src 'self'",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(https ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
}

/**
 * A nonce for this response.
 *
 * Web Crypto rather than `node:crypto`: the proxy is the one module that may be
 * asked to run on a different runtime later, and `crypto.getRandomValues` works
 * on both without an import.
 */
function newNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

function applySecurityHeaders(
  response: NextResponse,
  request: NextRequest,
  nonce?: string,
): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  );
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");

  // HSTS only over HTTPS. `preload` is withheld until HTTPS is confirmed on
  // every host and subdomain (docs/07 section 8).
  const proto =
    request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  const https = proto === "https";
  if (https) {
    response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  }

  const isAdmin = request.nextUrl.pathname.startsWith("/admin");
  if (isAdmin) {
    // The admin is never framed.
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "private, no-store");
    if (nonce) response.headers.set("Content-Security-Policy", adminCsp(nonce, https));
  } else {
    // SAMEORIGIN, not DENY: the CMS live-preview pane iframes the public site
    // (docs/07 section 8).
    response.headers.set("X-Frame-Options", "SAMEORIGIN");
    response.headers.set("Content-Security-Policy", publicCsp(https));
  }

  return response;
}

/**
 * Paths under `/admin` that a signed-out visitor must be able to reach.
 *
 * Everything else there is redirected to the sign-in form. Getting this list
 * wrong in the other direction is the expensive mistake: a reset link that
 * bounces to the login page is a password nobody can change.
 */
const ADMIN_PUBLIC = [
  /^\/admin\/login(\/|$)/,
  /^\/admin\/forgot-password$/,
  /^\/admin\/reset-password\//,
  /^\/admin\/accept-invite\//,
];

/** Links with a one-time token in the address, sent by e-mail. */
const TOKEN_LINK = /^\/admin\/(reset-password|accept-invite)\//;

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname, search } = request.nextUrl;

  /* docs/08 section A1 — one canonical URL per page. Lowercase, no trailing
     slash. Both normalisations are permanent redirects so link equity is kept
     and crawlers stop requesting the variant. */
  const isRootPath = pathname === "/";
  // Not an invitation or reset link: the token in it is case-sensitive, and a
  // lowercased one is a link that says it has expired.
  const hasUppercase = !TOKEN_LINK.test(pathname) && pathname !== pathname.toLowerCase();
  const hasTrailingSlash = !isRootPath && pathname.endsWith("/");

  if (hasUppercase || hasTrailingSlash) {
    const url = request.nextUrl.clone();
    let next = hasUppercase ? pathname.toLowerCase() : pathname;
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
  // Phase 7a is the phase this comment named: under `CONTENT_SOURCE=database`,
  // `isKnownPath` also checks a memoised set of published pages' slugs
  // (`knownPagePaths`, below) — the CMS can create a page at any address, and
  // the fixture-derived `PUBLIC_PATHS` set has no way to know about one.
  /**
   * The admin's optimistic redirect — docs/07 section 4.
   *
   * It asks whether a session cookie **exists**. It does not read it, validate
   * it, or look anything up: this file makes no database call (docs/15 section
   * 2), and a cookie whose value is `x` gets past here exactly as a real one
   * does. The authorisation is `requireUser` / `requirePermission` on every
   * page and action, which run on the server and cannot be skipped.
   *
   * What it buys is that a signed-out visitor lands on the sign-in form instead
   * of on a page that renders and then redirects.
   */
  if (pathname.startsWith("/admin") && !ADMIN_PUBLIC.some((allowed) => allowed.test(pathname))) {
    const hasCookie = request.cookies.has("__Host-sid") || request.cookies.has("sid");

    if (!hasCookie) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return applySecurityHeaders(NextResponse.redirect(url, 307), request, newNonce());
    }
  }

  // The redirects manager — Phase 9b-1, closing D-095. Checked only for
  // non-admin, non-passthrough paths: a redirect is a public-content
  // concern, so this skips both a wasted lookup on every admin/API request
  // and the possibility of an admin route being overridden by a `Redirect`
  // row (the admin screen also refuses to create one whose `fromPath`
  // matches these, as defense in depth — see its own validation).
  if (!pathname.startsWith("/admin") && !PASSTHROUGH.some((pattern) => pattern.test(pathname))) {
    const redirect = await matchRedirect(pathname);
    if (redirect) {
      recordRedirectHit(redirect.id);
      if (redirect.statusCode === 410) {
        return applySecurityHeaders(
          new NextResponse("Gone", {
            status: 410,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          }),
          request,
        );
      }
      const destination = /^https?:\/\//.test(redirect.toPath)
        ? redirect.toPath
        : (() => {
            const url = request.nextUrl.clone();
            url.pathname = redirect.toPath;
            url.search = "";
            return url;
          })();
      return applySecurityHeaders(NextResponse.redirect(destination, redirect.statusCode), request);
    }
  }

  if (!(await isKnownPath(pathname))) {
    recordNotFound(pathname, request.headers.get("referer"));
    const url = request.nextUrl.clone();
    url.pathname = "/_404";
    return applySecurityHeaders(NextResponse.rewrite(url), request);
  }

  // A nonce only for the admin, and a fresh one per response. The public site
  // does not get one and must not: its HTML is cached, and a cached nonce is no
  // nonce at all.
  if (pathname.startsWith("/admin")) {
    const nonce = newNonce();
    const forwarded = new Headers(request.headers);
    // Next reads the nonce back out of the request's CSP header and puts it on
    // the scripts it injects itself, which is the only way its bootstrap
    // survives `strict-dynamic`.
    const https =
      (request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "")) ===
      "https";
    forwarded.set("Content-Security-Policy", adminCsp(nonce, https));
    return applySecurityHeaders(
      NextResponse.next({ request: { headers: forwarded } }),
      request,
      nonce,
    );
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
  /^\/(sitemap\.xml|robots\.txt|manifest\.webmanifest|favicon\.ico|llms\.txt)$/,
  // Next's `app/icon.tsx`/`app/apple-icon.tsx` convention routes — added in
  // Phase 9a to read `branding.faviconMediaId`, but never added here, so
  // `isKnownPath` treated them as an unpublished page and rewrote every
  // request for either to `/_404`. The built-in fallback mark never had a
  // chance to render either: this 404'd before `icon.tsx`'s own code ran.
  /^\/(icon|apple-icon)$/,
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
const STATIC_EXTENSION =
  /\.(?:svg|png|jpe?g|webp|avif|ico|webmanifest|xml|txt|pdf|woff2?|mp4|webm)$/i;

const PUBLIC_DIR = join(/* turbopackIgnore: true */ process.cwd(), "public");

/**
 * True for a file `public/` really holds. The extension alone used to be
 * enough, so `/private/x.png` showed the "not found" page and answered 200
 * (D-171). If the folder cannot be found the extension decides again: a wrong
 * status is a smaller fault than a site without its pictures.
 */
function isStaticFile(pathname: string): boolean {
  if (!STATIC_EXTENSION.test(pathname)) return false;
  if (!existsSync(PUBLIC_DIR)) return true;
  try {
    const path = decodeURIComponent(pathname);
    return !/\.\.|[\\\0]/.test(path) && existsSync(join(PUBLIC_DIR, path));
  } catch {
    return false; // Not valid percent-encoding, so not a file's address.
  }
}

/**
 * Published pages', posts' and categories' paths, under
 * `CONTENT_SOURCE=database` — the half of `isKnownPath` the fixture-derived
 * `PUBLIC_PATHS` set cannot cover, since the CMS creates each of these at an
 * address no fixture ever listed. Phase 7a found this for pages; Phase 7b's
 * own acceptance test found it again for posts the moment one was published
 * through the admin rather than seeded — the identical gap, reachable a
 * second way, so it is fixed here once for all three rather than per table.
 *
 * Memoised the same way `getContentVersion` is (`src/server/cache/version.ts`):
 * a plain module-level variable with a five-second TTL, not a Next cache
 * construct, because the proxy's own docstring rules out keeping a database
 * call off this file's cost per request and docs/15 section 2 only budgets
 * for *infrequent* ones. `@/server/db` is imported lazily, inside the
 * function, so a `CONTENT_SOURCE=fixtures` build — including the static
 * export, which has no database at all (D-082, D-084) — never touches it.
 * Unlike `database.ts`'s own version of the `SCHEDULED` cutoff, this is
 * plain middleware rather than a `"use cache"` render, so reading the clock
 * directly here needs none of that file's bucketing.
 */
let dynamicPathsMemo = { paths: new Set<string>(), at: 0 };
const DYNAMIC_PATHS_MEMO_MS = 5_000;
/**
 * How old the list may be before it is allowed to say "not found". A card for
 * an entry saved a moment ago can be on the page before this list knows it.
 */
const MISSING_PATH_MEMO_MS = 1_000;

async function knownDynamicPaths(maxAge = DYNAMIC_PATHS_MEMO_MS): Promise<Set<string>> {
  if (Date.now() - dynamicPathsMemo.at < maxAge) return dynamicPathsMemo.paths;

  const { db } = await import("@/server/db");
  const now = new Date();
  const [pages, posts, categories, offerings, clients, countries] = await Promise.all([
    db.page.findMany({ where: { status: "PUBLISHED" }, select: { slug: true } }),
    db.post.findMany({
      where: {
        OR: [{ status: "PUBLISHED" }, { status: "SCHEDULED", publishedAt: { lte: now } }],
      },
      select: { slug: true },
    }),
    db.postCategory.findMany({ select: { slug: true } }),
    db.offering.findMany({ where: { isVisible: true }, select: { kind: true, slug: true } }),
    // Every client and country, in the reader's order: see `entrySlugs`.
    db.client.findMany({
      select: { id: true, name: true, slug: true, isVisible: true },
      orderBy: { createdAt: "asc" },
    }),
    db.country.findMany({
      select: { id: true, name: true, slug: true, isVisible: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const listed = (rows: typeof clients, base: string, fallback: string): string[] => {
    const slugs = entrySlugs(rows, fallback);
    return rows.filter((row) => row.isVisible).map((row) => `${base}/${slugs.get(row.id) ?? ""}`);
  };

  const paths = new Set([
    ...pages.map((row) => (row.slug === "" ? "/" : `/${row.slug}`)),
    ...posts.map((row) => `/blog/${row.slug}`),
    ...categories.map((row) => `/blog/category/${row.slug}`),
    "/job-categories",
    "/for-employers",
    "/countries",
    "/team",
    ...offerings.map(
      (row) => `/${row.kind === "JOB_CATEGORY" ? "job-categories" : "for-employers"}/${row.slug}`,
    ),
    ...listed(clients, "/clients", "client"),
    ...listed(countries, "/countries", "country"),
  ]);
  dynamicPathsMemo = { paths, at: Date.now() };
  return paths;
}

async function isKnownPath(pathname: string): Promise<boolean> {
  // With a database, the pages that exist are the ones in it: a fixture's
  // address may since have been unpublished or deleted, and saying yes to it
  // would answer 200 with a "not found" page. The blog's own index is a route.
  if (env.CONTENT_SOURCE !== "database" && PUBLIC_PATHS.has(pathname)) return true;
  if (pathname === "/blog") return true;
  if (PASSTHROUGH.some((pattern) => pattern.test(pathname))) return true;
  // A dotfile is never a public asset, whatever it ends in.
  if (pathname.split("/").some((segment) => segment.startsWith("."))) return false;
  if (isStaticFile(pathname)) return true;
  if (env.CONTENT_SOURCE !== "database") return false;
  return (
    (await knownDynamicPaths()).has(pathname) ||
    (await knownDynamicPaths(MISSING_PATH_MEMO_MS)).has(pathname)
  );
}

/**
 * Active redirects, by `fromPath` — Phase 9b-1, closing D-095.
 *
 * D-095 named two candidates for this: a cached loader consulted by
 * whatever answers unknown paths, or writing redirects to `.htaccess` on
 * save. This reuses `knownDynamicPaths()`'s own answer to the first —
 * memoised the identical way, for the identical reason (the proxy's "no DB
 * call" rule budgets for *infrequent* ones, not zero ever) — rather than a
 * second, unrelated mechanism for a problem this file already solved once.
 */
type RedirectRule = { readonly id: string; readonly toPath: string; readonly statusCode: number };

let redirectsMemo = { rules: new Map<string, RedirectRule>(), at: 0 };
const REDIRECTS_MEMO_MS = 5_000;

async function activeRedirects(): Promise<Map<string, RedirectRule>> {
  if (Date.now() - redirectsMemo.at < REDIRECTS_MEMO_MS) return redirectsMemo.rules;

  const { db } = await import("@/server/db");
  const rows = await db.redirect.findMany({
    where: { isActive: true },
    select: { id: true, fromPath: true, toPath: true, statusCode: true },
  });

  const rules = new Map(rows.map((row) => [row.fromPath, row]));
  redirectsMemo = { rules, at: Date.now() };
  return rules;
}

async function matchRedirect(pathname: string): Promise<RedirectRule | null> {
  if (env.CONTENT_SOURCE !== "database") return null;
  return (await activeRedirects()).get(pathname) ?? null;
}

/**
 * Hit-counting and 404-logging — both fire-and-forget, `.catch()`-swallowed.
 *
 * A deliberate, narrow exception to this file's own "no database call"
 * rule, scoped to exactly the two features D-095 named as deferred here.
 * Passenger is a long-running process, not serverless, so an un-awaited
 * write has every real chance to finish before the response does; losing
 * an occasional hit-count or 404 row is an acceptable loss for data that is
 * advisory by nature, never blocking the redirect/404 response itself on a
 * write neither visitor nor crawler is waiting on.
 *
 * 404-logging could not live in `/_404`'s own page instead: that page is
 * deliberately synchronous so `notFound()`'s status survives (D-092) —
 * making it async to log a visit would reintroduce the exact soft-404 bug
 * D-092 exists to prevent.
 */
function recordRedirectHit(id: string): void {
  if (env.CONTENT_SOURCE !== "database") return;
  import("@/server/db")
    .then(({ db }) =>
      db.redirect.update({
        where: { id },
        data: { hits: { increment: 1 }, lastHitAt: new Date() },
      }),
    )
    .catch(() => {});
}

function recordNotFound(path: string, referrer: string | null): void {
  if (env.CONTENT_SOURCE !== "database") return;
  import("@/server/db")
    .then(({ db }) =>
      db.notFoundLog.upsert({
        where: { path },
        create: { path, hits: 1, ...(referrer ? { referrer } : {}) },
        update: {
          hits: { increment: 1 },
          lastSeenAt: new Date(),
          ...(referrer ? { referrer } : {}),
        },
      }),
    )
    .catch(() => {});
}

export const config = {
  /* Skip Next's own static output and the public media rewrite: those are
     served with immutable caching and gain nothing from these headers. Nor the
     file submissions: a request that passes through here is cut at 10 MB, and
     three papers with a job demand can be more. */
  matcher: ["/((?!_next/static|_next/image|media/|api/submit/|favicon.ico).*)"],
};
