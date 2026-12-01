"use server";

import { z } from "zod";

import { fail, type Result } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { PERMISSIONS } from "@/server/auth/permissions";
import type { ActiveSession } from "@/server/auth/session";
import {
  changeUserRole,
  forceLogout,
  inviteUser,
  reactivateUser,
  resetUserTwoFactor,
  suspendUser,
  updateRolePermissions,
  type ChangedRole,
  type EndedSessions,
  type InvitedUser,
  type NamedAccount,
  type SavedRole,
} from "@/server/services/users";
import type { Actor } from "@/server/rbac/roles";
import type { FormState } from "@/actions/auth";

/**
 * The users and roles actions — docs/06 sections 3 and 5.
 *
 * Every one of them goes through `createAction`, which is where auth,
 * permission, validation and audit happen in that order. Nothing in this file
 * checks a session or writes an audit row by hand, and that is the point: the
 * wrapper is the only place those five steps live, so an action added later
 * cannot forget one of them (docs/07 section 5).
 *
 * The permissions are split three ways rather than two. `users:view` opens the
 * list, `users:manage` changes an account, and `roles:manage` is the only key
 * that can touch the permission matrix — which is how the default Admin role
 * can run the office without being able to grant itself anything (it holds
 * `users:manage` and not `roles:manage`).
 *
 * Re-exported `FormState` is auth's, not a second declaration. The forms below
 * behave exactly like the password forms — a real `<form action>` with
 * `useActionState`, for the hydration reason written up in `LoginForm` — so a
 * second shape with the same four fields would only be something to keep in
 * step.
 */
export type { FormState } from "@/actions/auth";

const userId = z.string().trim().min(1).max(30);
const roleId = z.string().trim().min(1).max(30);

/**
 * The schemas are named consts and every action states its data type.
 *
 * `createAction` infers `TData` from what the handler returns, and a handler
 * that returns `Result<T>` offers it two readings — `T` or `Result<T>` — so it
 * settles on `unknown` and every `audit` callback below loses its types. Naming
 * both arguments is the fix; the alternative, unwrapping each service result
 * in the handler, would throw away the service's own message for the reader
 * (docs/15 section 4).
 */
const inviteSchema = z.strictObject({
  // Lower-cased here, so the uniqueness check and the invite token agree with
  // what `login` will look the address up by.
  email: z.string().trim().toLowerCase().email().max(191),
  name: z.string().trim().min(2).max(120),
  roleId,
});

const oneUserSchema = z.strictObject({ userId });
const changeRoleSchema = z.strictObject({ userId, roleId });

const rolePermissionsSchema = z.strictObject({
  roleId,
  // `z.enum(PERMISSIONS)`, so an unknown key is a validation error rather than
  // something the service has to filter out later. It is filtered there as
  // well — a stale form can still carry a key that was valid when the page was
  // rendered.
  permissions: z.array(z.enum(PERMISSIONS)).max(PERMISSIONS.length),
});

/**
 * The signed-in user as the rules want it.
 *
 * `createAction` types `user` as nullable because a public action has none.
 * Every action here declares a permission, so it cannot be null in practice —
 * but asserting that with `!` would be the one place a future "public" access
 * value turned into a crash, so it is narrowed and refused instead.
 */
function actorFrom(user: ActiveSession["user"] | null): (Actor & { name: string }) | null {
  if (!user) return null;
  return { id: user.id, name: user.name, role: user.role };
}

const SESSION_ENDED = "Your session has ended. Sign in again.";

/* ── users ──────────────────────────────────────────────────────────────── */

export const inviteUserAction = createAction<typeof inviteSchema, InvitedUser>({
  access: "users:manage",
  schema: inviteSchema,
  audit: ({ data, input }) => ({
    action: "user.invite",
    entityType: "user",
    summary: `${data.email} as ${data.roleName}`,
    meta: { roleId: input.roleId },
  }),
  handler: async ({ input, user }) => {
    const actor = actorFrom(user);
    if (!actor) return fail(SESSION_ENDED);
    return inviteUser(actor, input);
  },
});

export const suspendUserAction = createAction<typeof oneUserSchema, EndedSessions>({
  access: "users:manage",
  schema: oneUserSchema,
  audit: ({ data, input }) => ({
    action: "user.suspend",
    entityType: "user",
    entityId: input.userId,
    summary: `${data.email}, ${data.sessionsEnded} session(s) ended`,
  }),
  handler: async ({ input, user }) => {
    const actor = actorFrom(user);
    if (!actor) return fail(SESSION_ENDED);
    return suspendUser(actor, input);
  },
});

export const reactivateUserAction = createAction<typeof oneUserSchema, NamedAccount>({
  access: "users:manage",
  schema: oneUserSchema,
  audit: ({ data, input }) => ({
    action: "user.reactivate",
    entityType: "user",
    entityId: input.userId,
    summary: data.email,
  }),
  handler: async ({ input, user }) => {
    const actor = actorFrom(user);
    if (!actor) return fail(SESSION_ENDED);
    return reactivateUser(actor, input);
  },
});

export const changeUserRoleAction = createAction<typeof changeRoleSchema, ChangedRole>({
  access: "users:manage",
  schema: changeRoleSchema,
  audit: ({ data, input }) => ({
    action: "user.role_change",
    entityType: "user",
    entityId: input.userId,
    summary: `${data.email} → ${data.roleName}`,
    meta: { roleId: input.roleId },
  }),
  handler: async ({ input, user }) => {
    const actor = actorFrom(user);
    if (!actor) return fail(SESSION_ENDED);
    return changeUserRole(actor, input);
  },
});

export const resetTwoFactorAction = createAction<typeof oneUserSchema, NamedAccount>({
  access: "users:manage",
  schema: oneUserSchema,
  audit: ({ data, input }) => ({
    action: "user.2fa_reset",
    entityType: "user",
    entityId: input.userId,
    summary: data.email,
  }),
  handler: async ({ input, user }) => {
    const actor = actorFrom(user);
    if (!actor) return fail(SESSION_ENDED);
    return resetUserTwoFactor(actor, input);
  },
});

export const forceLogoutAction = createAction<typeof oneUserSchema, EndedSessions>({
  access: "users:manage",
  schema: oneUserSchema,
  audit: ({ data, input }) => ({
    action: "user.force_logout",
    entityType: "user",
    entityId: input.userId,
    summary: `${data.email}, ${data.sessionsEnded} session(s) ended`,
  }),
  handler: async ({ input, user }) => {
    const actor = actorFrom(user);
    if (!actor) return fail(SESSION_ENDED);
    return forceLogout(actor, input);
  },
});

/* ── roles ──────────────────────────────────────────────────────────────── */

export const updateRolePermissionsAction = createAction<typeof rolePermissionsSchema, SavedRole>({
  access: "roles:manage",
  schema: rolePermissionsSchema,
  audit: ({ data, input }) =>
    data.added.length === 0 && data.removed.length === 0
      ? // A save that changed nothing is not worth a row.
        null
      : {
          action: "role.permissions",
          entityType: "role",
          entityId: input.roleId,
          summary: `${data.roleName}: +${data.added.length} −${data.removed.length}`,
          meta: { added: data.added, removed: data.removed },
        },
  handler: async ({ input, user }) => {
    const actor = actorFrom(user);
    if (!actor) return fail(SESSION_ENDED);
    return updateRolePermissions(actor, input);
  },
});

/* ── form actions ───────────────────────────────────────────────────────── */

/**
 * One field of a submitted form, as text.
 *
 * The same five lines as in `src/actions/auth.ts`, and copied rather than
 * shared on purpose: exporting it from there would make it an export of a
 * `"use server"` module, where every export has to be an async function. The
 * reason it exists is in that file — `FormData.get` returns `string | File |
 * null`, so `String(…)` on it turns a crafted file upload into the literal
 * "[object Object]" for any field.
 */
function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

function stateFrom(result: Result<unknown>, notice?: string): FormState {
  if (result.ok) return notice ? { notice } : null;
  return {
    error: result.error,
    ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
  };
}

export async function inviteFormAction(_previous: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email");
  const result = await inviteUserAction({
    email,
    name: text(form, "name"),
    roleId: text(form, "roleId"),
  });

  return result.ok
    ? { notice: `Invitation sent to ${result.data.email}. The link is good for 72 hours.` }
    : stateFrom(result);
}

/**
 * Every per-row action on the users list, dispatched on `intent`.
 *
 * One wrapper rather than five, because the five forms are identical: a hidden
 * user id, a hidden intent and a submit button inside a confirmation dialog.
 * Five exported wrappers would be five copies of the same four lines, and the
 * dispatch is a `switch` that the type checker makes exhaustive.
 *
 * An unknown intent is refused rather than ignored. A form that posts a typo'd
 * intent and gets a cheerful null back is a button that silently does nothing.
 */
export async function userRowFormAction(_previous: FormState, form: FormData): Promise<FormState> {
  const id = text(form, "userId");
  const intent = text(form, "intent");

  switch (intent) {
    case "suspend": {
      const result = await suspendUserAction({ userId: id });
      return stateFrom(result, result.ok ? `${result.data.email} is suspended.` : undefined);
    }
    case "reactivate": {
      const result = await reactivateUserAction({ userId: id });
      return stateFrom(result, result.ok ? `${result.data.email} is active again.` : undefined);
    }
    case "reset-2fa": {
      const result = await resetTwoFactorAction({ userId: id });
      return stateFrom(
        result,
        result.ok
          ? `Two-factor is off for ${result.data.email}. They set it up again next time.`
          : undefined,
      );
    }
    case "force-logout": {
      const result = await forceLogoutAction({ userId: id });
      return stateFrom(
        result,
        result.ok
          ? `${result.data.sessionsEnded} session(s) ended for ${result.data.email}.`
          : undefined,
      );
    }
    case "change-role": {
      const result = await changeUserRoleAction({ userId: id, roleId: text(form, "roleId") });
      return stateFrom(
        result,
        result.ok ? `${result.data.email} is now ${result.data.roleName}.` : undefined,
      );
    }
    default:
      return { error: "That is not something this screen can do." };
  }
}

/**
 * Save the permission matrix.
 *
 * `getAll`, not `get`: a checkbox group posts one entry per checked box and
 * nothing at all when none are checked, so an empty role has to arrive as an
 * empty array rather than as a missing field.
 */
export async function rolePermissionsFormAction(
  _previous: FormState,
  form: FormData,
): Promise<FormState> {
  const permissions = form
    .getAll("permissions")
    .filter((value): value is string => typeof value === "string");

  const result = await updateRolePermissionsAction({
    roleId: text(form, "roleId"),
    permissions,
  });

  if (!result.ok) return stateFrom(result);
  const { roleName, added, removed } = result.data;
  if (added.length === 0 && removed.length === 0) {
    return { notice: `${roleName} is unchanged.` };
  }
  return {
    notice: `${roleName} saved: ${added.length} added, ${removed.length} removed.`,
  };
}
