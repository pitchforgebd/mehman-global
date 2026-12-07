import type { Metadata } from "next";

/**
 * The admin tree's layout — docs/06.
 *
 * Phase 5 only needs it to exist and to be noindex. The shell with the sidebar,
 * the top bar and the command palette is Phase 6; the auth screens below have
 * no chrome at all by design, since a sidebar you cannot use yet is furniture.
 *
 * `noindex, nofollow` here as well as in `robots.txt` and the `X-Robots-Tag`
 * the proxy sets: a crawler that reaches a page by a link rather than by the
 * sitemap never reads robots.txt for that path, and the three together are
 * what docs/07 section 11 asks for.
 *
 * **Every file in this group is `*.server.tsx`** (D-084), so the static export
 * compiles none of them. An export has no server to check a session against,
 * and `output: "export"` cannot read a cookie at all — a dashboard in a
 * drag-and-dropped zip would be a sign-in form that can never succeed, served
 * from a CDN. Here the suffix is load-bearing rather than tidy.
 */
/**
 * `instant = false` here as well as on `(shell)/layout.server.tsx` (D-101).
 *
 * **Not what it looks like.** `instant` does not turn off prerendering or
 * streaming — Next's own docs for the route segment config say plainly that
 * the route "still uses prerendering and streaming" either way; `instant`
 * only silences a dev-time warning about a navigation that can't be instant
 * (D-147, found investigating a long-standing, Cache-Components-specific e2e
 * failure this comment used to be wrong about). The actual guarantee that an
 * admin page is never served from a shell built for somebody else's session
 * is `src/server/auth/guards.ts`'s own comment: nothing there is `"use
 * cache"`, and the shell layout's dynamic, cookie-reading pieces are each
 * behind their own `<Suspense>` boundary (D-147) rather than gating the whole
 * tree, which is the shape Cache Components actually expects.
 */
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Mehman Global admin" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
