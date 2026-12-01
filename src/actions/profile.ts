"use server";

import { z } from "zod";

import { createAction } from "@/server/actions/create-action";
import { db } from "@/server/db";
import { fail, ok, type Result } from "@/lib/result";
import { getSession } from "@/server/auth/guards";
import { revokeSessionById, revokeSessions } from "@/server/auth/session";

/**
 * Your own account — docs/06 section 1, docs/07 section 3.
 *
 * All three go through `createAction` with `access: "signed-in"`, which is the
 * right level and not a shortcut: there is no permission for "manage your own
 * profile", and inventing one would mean a role could be configured without it
 * and leave somebody unable to change their own name. What keeps these safe is
 * that none of them takes a user id — the subject is always the session's own
 * user, so there is nothing to tamper with. `users:manage` is a different set
 * of actions on a different screen (Phase 6's users list).
 *
 * The auth actions in `./auth.ts` are deliberately *not* wrapped (they run
 * before anybody is known); these are the first that are.
 */
const nameSchema = z.strictObject({
  name: z.string().trim().min(2).max(120),
});

export const updateOwnName = createAction<typeof nameSchema, null>({
  access: "signed-in",
  schema: nameSchema,
  audit: ({ input, user }) => ({
    action: "profile.name_changed",
    entityType: "user",
    entityId: user?.id ?? null,
    summary: input.name,
  }),
  handler: async ({ input, user }): Promise<Result<null>> => {
    // `user` is typed nullable because it is null for a public action. It
    // cannot be null here, and the check is one line rather than a `!`.
    if (!user) return fail("Your session has ended. Sign in again.");

    await db.user.update({ where: { id: user.id }, data: { name: input.name } });

    // No cache to bump and no `revalidatePath`: nothing public reads an
    // administrator's name, the profile screen is uncached (`instant = false`),
    // and a Server Action already re-renders the route it was called from. A
    // revalidate call here would be a no-op that read like a cache bump.
    return ok(null);
  },
});

/* ── sessions ───────────────────────────────────────────────────────────── */

const oneSessionSchema = z.strictObject({
  sessionId: z.string().trim().min(10).max(30),
});

/**
 * End one other session.
 *
 * `revokeSessionById` matches on the id **and** the user id, so a crafted
 * request carrying somebody else's session id deletes nothing: the id is a cuid
 * and guessable to nobody, but a delete that trusted it would be an
 * authorisation bug waiting for one leaked value.
 *
 * Signing out the session making the request is refused rather than allowed.
 * It would work — and would leave the person on a page that is about to fail
 * its next request, with no explanation. The account menu's Sign out is the way
 * to leave this device, and it clears the cookie as well as the row.
 */
export const signOutSession = createAction<typeof oneSessionSchema, null>({
  access: "signed-in",
  schema: oneSessionSchema,
  audit: ({ user }) => ({
    action: "auth.session_revoked",
    entityType: "session",
    entityId: user?.id ?? null,
    summary: "one other session, from the profile screen",
  }),
  handler: async ({ input, user }): Promise<Result<null>> => {
    if (!user) return fail("Your session has ended. Sign in again.");

    const session = await getSession();
    if (session?.id === input.sessionId) {
      return fail("That is the device you are using. Sign out from the account menu instead.");
    }

    const revoked = await revokeSessionById(user.id, input.sessionId);
    if (!revoked) return fail("That session has already ended.");

    return ok(null);
  },
});

const noInputSchema = z.strictObject({});

/**
 * End every session except this one.
 *
 * **Which session to keep is read from the request, never from the form.** A
 * hidden field naming the session to spare is the obvious shape, and it is the
 * wrong one: whoever posts the form would choose which session survives, so
 * "sign out everywhere else" on a borrowed session could keep the borrowed one
 * and end the owner's. `getSession()` answers from the cookie, which is the
 * only thing here that proves anything.
 */
export const signOutOtherSessions = createAction<typeof noInputSchema, { revoked: number }>({
  access: "signed-in",
  schema: noInputSchema,
  audit: ({ data, user }) =>
    data.revoked > 0
      ? {
          action: "auth.sessions_revoked",
          entityType: "user",
          entityId: user?.id ?? null,
          summary: `${data.revoked} other ${data.revoked === 1 ? "session" : "sessions"}`,
        }
      : null,
  handler: async ({ user }): Promise<Result<{ revoked: number }>> => {
    if (!user) return fail("Your session has ended. Sign in again.");

    const session = await getSession();
    if (!session) return fail("Your session has ended. Sign in again.");

    return ok({ revoked: await revokeSessions(user.id, session.id) });
  },
});

/* ── form actions ───────────────────────────────────────────────────────── */

/**
 * The shape `useActionState` carries back to each form on this screen.
 *
 * The same pattern as `./auth.ts`, and for the same reason written up there: a
 * form posts its own element, so the browser owns the values and nothing can be
 * lost to a race with hydration. The type is defined here rather than imported
 * from `./auth.ts` because it carries different fields — a profile form has no
 * email to echo back — and sharing one state shape across two screens is how it
 * ends up being the union of everything either needed.
 */
export type FormState = {
  readonly error?: string;
  readonly fieldErrors?: Record<string, string[]>;
  /** Shown after a successful submit, in place of nothing at all. */
  readonly notice?: string;
} | null;

function stateFrom(result: Result<unknown>): FormState {
  if (result.ok) return null;
  return {
    error: result.error,
    ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
  };
}

/**
 * One field of a submitted form, as text.
 *
 * `FormData.get` returns `string | File | null`, so `String(…)` on it turns a
 * `File` into "[object Object]" — which a crafted POST can send for any field,
 * and which would then be stored as that literal string. Anything that is not
 * text is treated as absent.
 */
function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

export async function updateNameFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await updateOwnName({ name: text(form, "name") });
  return result.ok ? { notice: "Your name has been saved." } : stateFrom(result);
}

export async function signOutSessionFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const result = await signOutSession({ sessionId: text(form, "sessionId") });
  return result.ok ? { notice: "That device has been signed out." } : stateFrom(result);
}

export async function signOutOthersFormAction(_previous: FormState): Promise<FormState> {
  const result = await signOutOtherSessions({});
  if (!result.ok) return stateFrom(result);

  const { revoked } = result.data;
  return {
    notice:
      revoked === 0
        ? "There was nothing else signed in."
        : `${revoked} other ${revoked === 1 ? "device has" : "devices have"} been signed out.`,
  };
}
