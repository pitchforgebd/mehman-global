import "server-only";

import { headers } from "next/headers";

/**
 * Whether a state-changing request came from this site's own pages.
 *
 * Server Actions get this check from Next. A Route Handler does not, so the
 * ones that write call it. The session cookie is `SameSite`, which already
 * stops a cross-site form post; this is the second, independent gate, as
 * docs/07 section 4 asks for on anything that changes data.
 *
 * `Origin` is sent by every browser on a `POST`, `PUT` and `DELETE`. A request
 * without one is refused rather than allowed: the only clients that omit it are
 * scripts, and none of them is a caller of these routes.
 */
export async function isSameOrigin(): Promise<boolean> {
  const list = await headers();
  const origin = list.get("origin");
  const host = list.get("x-forwarded-host") ?? list.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
