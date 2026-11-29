import "server-only";

import { headers } from "next/headers";

import { hashIp } from "@/server/security/hashing";

/**
 * What can be known about the caller — docs/07 section 6.
 *
 * There is no socket address available in a Server Action or a Server
 * Component, so the client address can only come from a header, and a header is
 * whatever the client said. On cPanel, Apache sits in front of Passenger and
 * appends the real address to `X-Forwarded-For`, so the **last** hop is the one
 * Apache added and the earlier ones are the client's own claims.
 *
 * Most code reads the first hop. That is correct behind a proxy that replaces
 * the header and wrong behind one that appends to it — and appending is what
 * mod_proxy does. Reading the first hop here would let a caller send
 * `X-Forwarded-For: 1.2.3.4` and get a fresh rate-limit bucket per request,
 * which is a rate limiter that does nothing.
 *
 * `docs/HOST-CHECKLIST.md` has "confirm X-Forwarded-For behaviour on the host"
 * open; until it is confirmed, the last hop is the safe reading, because the
 * failure mode is sharing a bucket rather than escaping one.
 */
export async function clientIp(): Promise<string | null> {
  const store = await headers();

  const forwarded = store.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((hop) => hop.trim())
      .filter(Boolean);
    const last = hops.at(-1);
    if (last) return last;
  }

  // Set by some hosts instead of, or as well as, X-Forwarded-For.
  return store.get("x-real-ip") ?? null;
}

/** The hashed address for a rate-limit key or an audit row, or null. */
export async function clientIpHash(): Promise<string | null> {
  const ip = await clientIp();
  return ip ? hashIp(ip) : null;
}

export async function clientUserAgent(): Promise<string | null> {
  const store = await headers();
  return store.get("user-agent");
}
