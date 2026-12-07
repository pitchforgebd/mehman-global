import "server-only";

import { sendInvite } from "@/actions/auth";
import { fail, ok, type Result } from "@/lib/result";
import { type Permission } from "@/server/auth/permissions";
import { revokeSessions } from "@/server/auth/session";
import { disableTotp } from "@/server/auth/totp";
import { db } from "@/server/db";
import {
  canAssignRole,
  permissionsOf,
  removalProblem,
  roleChangeProblem,
  type Actor,
} from "@/server/rbac/roles";
import { getRole, superAdminContext, type RoleRow } from "@/server/repositories/users";

/**
 * Every write the users and roles screens can make — docs/06 section 3,
 * docs/07 section 4.
 *
 * **Nothing here throws at the client.** Each function returns a `Result`, so
 * a refusal arrives as a sentence the person reading it can act on. The
 * alternative — throwing and letting `createAction` catch it — would turn
 * "this is the only Super Admin" into "something went wrong (reference
 * 4f1c0a92)", which is exactly the message docs/15 section 4 exists to avoid.
 *
 * **The rules are not written here.** `roleChangeProblem`, `removalProblem`
 * and `canAssignRole` live in `src/server/rbac/roles.ts` and are unit tested
 * there. A second copy of "you cannot assign what you do not hold" in this
 * file would be the copy that gets forgotten when the rule changes, and the
 * forgotten copy is the one an attacker finds. The same goes for the
 * mechanics: `revokeSessions`, `disableTotp` and `sendInvite` already exist
 * and are called rather than reimplemented.
 *
 * **No `publishContent()` anywhere below.** Users and roles are not public
 * content: nothing the site serves is keyed by them, so bumping the content
 * version would invalidate every cached page to change a checkbox. The cache
 * step in CLAUDE.md non-negotiable 4 is "bump what you changed", and here
 * there is nothing public to bump.
 */
type ServiceActor = Actor & { readonly name: string };

/** Who the sessions of a changed account belong to, for the audit summary. */
type Target = { readonly id: string; readonly roleId: string; readonly email: string };

async function targetOf(userId: string): Promise<Target | null> {
  const row = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, roleId: true, email: true },
  });
  return row;
}

const GONE = "That account no longer exists. Reload the list.";

/* ── invites ────────────────────────────────────────────────────────────── */

/**
 * The data each write hands back, named rather than inlined.
 *
 * `createAction` infers its `TData` from the handler, and a handler that
 * returns `Result<T>` gives it two candidates to choose from — so every action
 * in `src/actions/users.ts` states the type explicitly. These are the names it
 * states, which is why they are exported from here rather than written out at
 * each call site: the action and the service would otherwise describe the same
 * shape twice.
 */
export type InvitedUser = { readonly email: string; readonly roleName: string };
export type EndedSessions = { readonly email: string; readonly sessionsEnded: number };
export type NamedAccount = { readonly email: string };
export type ChangedRole = { readonly email: string; readonly roleName: string };
export type SavedRole = {
  readonly roleName: string;
  readonly added: Permission[];
  readonly removed: Permission[];
};

/**
 * Invite somebody, which sends a link and creates no row.
 *
 * The account is created when the invitation is accepted and a password is
 * chosen — `acceptInvite()` in `src/actions/auth.ts` does that, and it is
 * where the password hash has to happen. Creating a placeholder `User` here
 * with status `INVITED` was the obvious alternative and is wrong twice: the
 * invite token carries no user id, so acceptance would try to create a second
 * row with the same email and fail on the unique constraint; and a row with no
 * usable password is a row somebody later wonders about, which is the reason
 * Phase 4's seed made no Super Admin either.
 *
 * What the screen loses is a line in the list for a pending invitation, and
 * `listPendingInvites()` in the repository gives it back from the tokens.
 */
export async function inviteUser(
  actor: ServiceActor,
  input: { email: string; name: string; roleId: string },
): Promise<Result<InvitedUser>> {
  const role = await getRole(input.roleId);
  if (!role) return fail("That role no longer exists. Reload the page.");

  // The escalation rule, on the one path that would otherwise skip it: an
  // invitation is a role assignment with a delay on it.
  if (!canAssignRole(actor, role)) {
    return fail(
      `You cannot invite somebody as "${role.name}", because it includes permissions you do not have.`,
    );
  }

  const existing = await db.user.findUnique({
    where: { email: input.email },
    select: { id: true },
  });
  if (existing) {
    const message = "There is already an account with that address.";
    return fail(message, { email: [message] });
  }

  const sent = await sendInvite({
    email: input.email,
    name: input.name,
    roleId: role.id,
    roleName: role.name,
    invitedBy: actor.name,
  });
  if (!sent.ok) return fail(sent.error);

  return ok({ email: input.email, roleName: role.name });
}

/* ── suspending and reactivating ────────────────────────────────────────── */

export async function suspendUser(
  actor: ServiceActor,
  input: { userId: string },
): Promise<Result<EndedSessions>> {
  const target = await targetOf(input.userId);
  if (!target) return fail(GONE);

  const problem = removalProblem(actor, target, await superAdminContext());
  if (problem) return fail(problem);

  await db.user.update({ where: { id: target.id }, data: { status: "SUSPENDED" } });
  // `readSession` already refuses a session whose user is not ACTIVE, so this
  // is not what closes the door. The rows are deleted so that "3 sessions"
  // does not keep showing for an account nobody can use, and so a
  // reactivation does not quietly hand back a session from before.
  const sessionsEnded = await revokeSessions(target.id);

  return ok({ email: target.email, sessionsEnded });
}

/**
 * Lift a suspension.
 *
 * `canAssignRole` applies here too, and that is not symmetry for its own
 * sake: reactivating an account restores whatever its role grants, so an
 * Admin who may not assign Super Admin must not be able to switch a suspended
 * Super Admin back on either. Without this check, suspension would be the
 * escalation path that role assignment is not.
 */
export async function reactivateUser(
  actor: ServiceActor,
  input: { userId: string },
): Promise<Result<NamedAccount>> {
  const target = await targetOf(input.userId);
  if (!target) return fail(GONE);

  const role = await getRole(target.roleId);
  if (!role) return fail("That account's role no longer exists. Give it a role first.");
  if (!canAssignRole(actor, role)) {
    return fail(
      `You cannot reactivate an account with the "${role.name}" role, because it includes permissions you do not have.`,
    );
  }

  await db.user.update({
    where: { id: target.id },
    // The lock counter goes with it. An account suspended while locked out
    // would otherwise come back still locked, and the person reactivating it
    // has no way to see why signing in still fails.
    data: { status: "ACTIVE", failedLoginCount: 0, lockedUntil: null },
  });

  return ok({ email: target.email });
}

/* ── changing a role ────────────────────────────────────────────────────── */

export async function changeUserRole(
  actor: ServiceActor,
  input: { userId: string; roleId: string },
): Promise<Result<ChangedRole>> {
  const target = await targetOf(input.userId);
  if (!target) return fail(GONE);

  const nextRole = await getRole(input.roleId);
  if (!nextRole) return fail("That role no longer exists. Reload the page.");
  if (nextRole.id === target.roleId) {
    return ok({ email: target.email, roleName: nextRole.name });
  }

  const problem = roleChangeProblem(actor, target, nextRole, await superAdminContext());
  if (problem) return fail(problem);

  await db.user.update({ where: { id: target.id }, data: { roleId: nextRole.id } });
  // docs/07 section 3: a role change ends the account's sessions. A session
  // reads its permissions fresh on every request, so this is not about stale
  // authorisation — it is so that a demotion takes effect as a sign-out rather
  // than as a sequence of silent refusals the person cannot explain.
  await revokeSessions(target.id);

  return ok({ email: target.email, roleName: nextRole.name });
}

/* ── the second factor, and sessions ────────────────────────────────────── */

/**
 * Clear somebody's second factor, because they have lost the phone.
 *
 * Two refusals. **Not your own**, because `disableOwnTotp` asks for the
 * password and this does not: a borrowed session must not be able to strip the
 * factor that was protecting the account it borrowed. And **not an account
 * whose role you could not assign**, because stripping the Super Admin's
 * second factor is the first half of taking the account — the second half is a
 * phishing email, and `users:manage` was never meant to buy either.
 */
export async function resetUserTwoFactor(
  actor: ServiceActor,
  input: { userId: string },
): Promise<Result<NamedAccount>> {
  const target = await targetOf(input.userId);
  if (!target) return fail(GONE);

  if (actor.id === target.id) {
    return fail("Turn your own two-factor off from your profile, where it asks for your password.");
  }

  const role = await getRole(target.roleId);
  if (!role) return fail("That account's role no longer exists.");
  if (!canAssignRole(actor, role)) {
    return fail(
      `You cannot reset two-factor for a "${role.name}" account, because that role includes permissions you do not have.`,
    );
  }

  await disableTotp(target.id);
  // The secret is gone, so every signed-in session was admitted by a factor
  // that no longer exists. Ending them means the next sign-in sets one up.
  await revokeSessions(target.id);

  return ok({ email: target.email });
}

/**
 * Delete every session an account has — docs/06 section 3.
 *
 * The one function here with no escalation rule, deliberately: it can only
 * ever take access away, never grant it, so there is nothing for a rule to
 * protect. Your own account included — signing yourself out of every device is
 * a reasonable thing to want from this screen, and the session this request
 * arrived on goes with the rest.
 */
export async function forceLogout(
  _actor: ServiceActor,
  input: { userId: string },
): Promise<Result<EndedSessions>> {
  const target = await targetOf(input.userId);
  if (!target) return fail(GONE);

  const sessionsEnded = await revokeSessions(target.id);
  return ok({ email: target.email, sessionsEnded });
}

/* ── the permission matrix ──────────────────────────────────────────────── */

/**
 * Save a role's permissions — docs/06 section 3.
 *
 * Three refusals, and the third is the one that is easy to miss.
 *
 * **A system role is read-only.** Super Admin holds everything and is what
 * every other rule is measured against; an editable copy of it is a role that
 * can be quietly emptied.
 *
 * **You cannot produce a role you could not assign.** Checked against the
 * whole resulting set rather than against the keys being added, which is the
 * same question `canAssignRole` already answers — so it is that function being
 * called on the role as it would be after the save, not a new rule.
 *
 * **You cannot take `roles:manage` off your own role.** Not a security rule: a
 * locking rule, the same family as the last Super Admin. Saving that form once
 * would close this screen to the person who saved it, and on a shared host the
 * way back is a database edit.
 */
export async function updateRolePermissions(
  actor: ServiceActor,
  input: { roleId: string; permissions: Permission[] },
): Promise<Result<SavedRole>> {
  const role = await getRole(input.roleId);
  if (!role) return fail("That role no longer exists. Reload the page.");

  if (role.isSystem) {
    return fail(
      `"${role.name}" cannot be edited. It is the role every other rule is checked against.`,
    );
  }

  // De-duplicated and narrowed through the one filter that knows the current
  // key list, so a key removed from the application cannot be written back in
  // by a stale form.
  const next = permissionsOf([...new Set(input.permissions)]);

  if (!canAssignRole(actor, { ...role, permissions: next })) {
    return fail(
      `You cannot give "${role.name}" permissions you do not have yourself. Ask a Super Admin.`,
    );
  }

  if (actor.role.id === role.id && !next.includes("roles:manage")) {
    return fail(
      "You cannot remove role management from your own role — you would lock yourself out of this screen.",
    );
  }

  const before = permissionsOf(role.permissions);
  const added = next.filter((key) => !before.includes(key));
  const removed = before.filter((key) => !next.includes(key));

  if (added.length === 0 && removed.length === 0) {
    return ok({ roleName: role.name, added, removed });
  }

  await db.role.update({ where: { id: role.id }, data: { permissions: next } });
  // No sessions are revoked. `readSession` joins the role on every request, so
  // a permission taken away stops working on the next page load without
  // signing anybody out — which is the right trade for a matrix that is edited
  // while five people are working.

  return ok({ roleName: role.name, added, removed });
}

/**
 * The roles this actor is allowed to hand out, for a select element.
 *
 * In the service rather than the repository because it is a rule, not a read:
 * the repository returns every role and this decides which of them this person
 * may use. A screen that lists them all and lets the action refuse afterwards
 * is a screen that offers a choice it knows will fail.
 *
 * Takes the roles list rather than fetching its own — the users screen already
 * calls `listRoles()` itself (it needs the full list for the filter dropdown),
 * and a second, redundant query here was one of six simultaneous connection
 * requests that single page's own `Promise.all` was making against a pool
 * capped at five (`DB_CONNECTION_LIMIT`, lite-runtime rule). A pure, synchronous
 * filter cannot queue behind anything.
 */
export function assignableRolesFor(
  actor: Actor,
  roles: readonly RoleRow[],
): { id: string; name: string; description: string | null }[] {
  return roles
    .filter((role) => canAssignRole(actor, role))
    .map((role) => ({ id: role.id, name: role.name, description: role.description }));
}
