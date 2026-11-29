import { notFound } from "next/navigation";
import type { Metadata } from "next";

/**
 * The 404 route — static, outside `(site)`, and nothing but a status.
 *
 * The folder is `%5F404`, not `_404` (D-092). An underscore prefix makes a
 * folder private, so `src/app/_404/` built no route at all and the proxy's
 * rewrite fell through to the catch-all. That looked like it worked while the
 * catch-all was statically prerenderable from fixtures — `notFound()` there
 * resolved before anything was sent — and it stopped working the moment the
 * catch-all read a database and began to stream. `%5F` is the documented
 * escape for a literal underscore in a path segment, the same one
 * `%5Fstyleguide` uses.
 *
 * `NextResponse.rewrite(url, { status: 404 })` in the proxy does not help:
 * Next drops the status when it resolves a rewrite and takes the destination's
 * instead. So the destination has to produce it, and `notFound()` is the only
 * thing that does. It is reached unconditionally — this route has no other
 * purpose — and the body lives in `not-found.tsx` beside this file.
 *
 * Nothing here is asynchronous, so Next prerenders the 404 at build time and
 * the status survives. The visitor keeps the address they typed; this URL is
 * never shown.
 */
export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default function NotFoundRoute(): never {
  notFound();
}
