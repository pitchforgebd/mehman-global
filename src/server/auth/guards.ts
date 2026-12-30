import "server-only";

import { cache } from "react";
import { forbidden, redirect } from "next/navigation";

import { readSession, type ActiveSession } from "@/server/auth/session";
import { can } from "@/server/rbac/roles";
import { twoFactorRequiredFor } from "@/server/settings/security";
import { ForbiddenError, UnauthorisedError } from "@/server/auth/errors";
import type { Permission } from "@/server/auth/permissions";

/**
 * The guards every admin page and every action goes through — docs/07 section 4.
 *
 * `proxy.ts` redirects a request with no session cookie, but that is optimistic
 * and is never the authorisation: it reads whether a cookie exists, not what it
 * says. These functions are the authorisation, and they run on the server for
 * every page load and every mutation.
 *
 * Nothing here is `"use cache"`. It reads a cookie, and docs/15 section 2 is
 * explicit that session-dependent data is never cached — a cached
 * `getCurrentUser()` would eventually hand one visitor another's session.
 */

/**
 * The session for this request, looked up once.
 *
 * React's `cache()`, not a module-level variable: it is scoped to the render,
 * so a layout, a page and three components asking the same question make one
 * query, and two concurrent requests in the same worker cannot see each other's
 * answer. A module-level memo would do exactly that.
 */
export const getSession = cache(async (): Promise<ActiveSession | null> => readSession());

export async function getCurrentUser(): Promise<ActiveSession["user"] | null> {
  return (await getSession())?.user ?? null;
}

/**
 * The signed-in user, or a redirect to the login page.
 *
 * For pages and layouts. An action wants a result rather than a redirect, which
 * is what `createAction()` provides.
 */
export async function requireUser(next?: string): Promise<ActiveSession["user"]> {
  const session = await getSession();
  if (!session) {
    const target = next ? `/admin/login?next=${encodeURIComponent(next)}` : "/admin/login";
    redirect(target);
  }
  // Somebody with the password and not yet the code must not reach the screens
  // that change either of them.
  if (session.user.totpEnabled && !session.twoFactorOk) redirect("/admin/login/2fa");
  return session.user;
}

/**
 * A session that has cleared the second factor too.
 *
 * Separate from `requireUser` because a half-finished login is a real state: the
 * session exists so that the 2FA step knows who is being asked, and it must not
 * open anything else until the code is in.
 */
export async function requireFullSession(next?: string): Promise<ActiveSession> {
  const session = await getSession();
  if (!session) {
    const target = next ? `/admin/login?next=${encodeURIComponent(next)}` : "/admin/login";
    redirect(target);
  }
  if (session.user.totpEnabled && !session.twoFactorOk) redirect("/admin/login/2fa");

  // A role that requires a second factor, on an account that has not set one
  // up: the way through is the setup page, not the code prompt. Without this
  // the setting could be turned on and nobody in that role could get in.
  if (!session.user.totpEnabled && (await twoFactorRequiredFor(session.user.role.name))) {
    redirect("/admin/profile/2fa");
  }

  return session;
}

/**
 * The user, if they hold the permission; otherwise it throws.
 *
 * Throws rather than redirects, so a page gets Next's error boundary and an
 * action gets a typed `{ ok: false }`. A redirect here would turn "you may not
 * do this" into "you are not signed in", which is both wrong and confusing.
 */
export async function requirePermission(permission: Permission): Promise<ActiveSession["user"]> {
  const session = await getSession();
  if (!session) throw new UnauthorisedError();
  if (session.user.totpEnabled && !session.twoFactorOk) throw new UnauthorisedError();
  // Same rule as `requireFullSession`, so an action cannot be reached by a
  // session that a page would have turned away.
  if (!session.user.totpEnabled && (await twoFactorRequiredFor(session.user.role.name))) {
    throw new UnauthorisedError();
  }
  if (!can(session.user, permission)) throw new ForbiddenError(permission);
  return session.user;
}

/**
 * The permission check a **page** makes — docs/07 section 4, D-105.
 *
 * `requirePermission` throws, which is right for an action: `createAction`
 * catches it and returns a typed result. A page has nobody to catch it, so it
 * reaches the generic error boundary and answers **200** with an error page —
 * the content is withheld, but the status claims success, and that is wrong
 * for a reader, for a log and for anything watching the site.
 *
 * `forbidden()` is the interrupt Next provides for this. It renders
 * `forbidden.tsx` with a real 403, and because it is an interrupt rather than
 * an error it cannot be swallowed by a boundary somebody adds later.
 *
 * Not a redirect to the sign-in page: the person *is* signed in, and sending
 * them to a form they have already completed tells them nothing.
 */
export async function requireScreen(permission: Permission): Promise<ActiveSession["user"]> {
  const session = await getSession();
  if (!session) redirect(`/admin/login?next=${encodeURIComponent("/admin")}`);
  // The layout turns a half-finished sign-in away, but the page renders beside
  // it: without this its data was in the response, behind the redirect.
  await requireFullSession();
  if (!can(session.user, permission)) forbidden();
  return session.user;
}

/** A question, not a guard — for hiding a button the user cannot use. */
export async function currentUserCan(permission: Permission): Promise<boolean> {
  const user = await getCurrentUser();
  return can(user, permission);
}

export { ForbiddenError, UnauthorisedError };
