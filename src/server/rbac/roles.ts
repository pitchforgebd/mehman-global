import "server-only";

import { PERMISSIONS, type Permission } from "@/server/auth/permissions";

/**
 * Reading a role's permissions, and the rules that stop privilege escalation —
 * docs/07 section 4.
 *
 * Permissions are a JSON column, which means they arrive as `unknown` and have
 * to be narrowed. The narrowing is here, once, and it drops anything not in
 * `PERMISSIONS`: a key that was removed from the application in a later release
 * must not keep granting whatever the code now happens to check for.
 */
const KNOWN = new Set<string>(PERMISSIONS);

export function permissionsOf(raw: unknown): Permission[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((value): value is Permission => typeof value === "string" && KNOWN.has(value));
}

export type Actor = {
  readonly id: string;
  readonly role: { readonly id: string; readonly name: string; readonly permissions: unknown };
};

export function can(actor: Actor | null | undefined, permission: Permission): boolean {
  if (!actor) return false;
  return permissionsOf(actor.role.permissions).includes(permission);
}

export function canAll(actor: Actor | null | undefined, permissions: Permission[]): boolean {
  return permissions.every((permission) => can(actor, permission));
}

/* ── escalation rules ───────────────────────────────────────────────────── */

export type RoleSummary = {
  readonly id: string;
  readonly name: string;
  readonly permissions: unknown;
  readonly isSystem: boolean;
};

/**
 * Whether `actor` may put somebody into `role`.
 *
 * The rule is that nobody can hand out what they do not hold. Without it,
 * `users:manage` is the only permission anyone needs: assign yourself — or a
 * second account you control — to Super Admin and the role system is
 * decoration. This is the check docs/07 section 4 means by "users cannot
 * escalate", and it is why the users screen in Phase 6 must call it rather than
 * listing every role.
 */
export function canAssignRole(actor: Actor, role: RoleSummary): boolean {
  return canAll(actor, permissionsOf(role.permissions));
}

export function assignableRoles(actor: Actor, roles: RoleSummary[]): RoleSummary[] {
  return roles.filter((role) => canAssignRole(actor, role));
}

/**
 * Why a change to a user is refused, or null when it is allowed.
 *
 * Collected in one function because the three rules interact and each of them
 * is a way to lock everybody out or to promote yourself:
 *
 * - **Your own role, never.** Otherwise `users:manage` is self-promotion, and
 *   the assignable-roles rule above cannot help: you already hold your own
 *   permissions.
 * - **A role you could not assign, never.** The same rule as above, applied to
 *   an edit rather than a creation.
 * - **The last Super Admin, never.** Not a security rule but a locking rule:
 *   demoting or suspending the only account that can manage roles leaves nobody
 *   who can undo it, and on a shared host there is no console to recover from.
 */
export function roleChangeProblem(
  actor: Actor,
  target: { id: string; roleId: string },
  nextRole: RoleSummary,
  context: { superAdminRoleId: string; superAdminCount: number },
): string | null {
  if (actor.id === target.id) {
    return "You cannot change your own role. Ask another administrator.";
  }
  if (!canAssignRole(actor, nextRole)) {
    return `You cannot assign "${nextRole.name}", because it includes permissions you do not have.`;
  }
  if (
    target.roleId === context.superAdminRoleId &&
    nextRole.id !== context.superAdminRoleId &&
    context.superAdminCount <= 1
  ) {
    return "This is the only Super Admin. Give another account that role first.";
  }
  return null;
}

/** The same locking rule, for suspension and deletion. */
export function removalProblem(
  actor: Actor,
  target: { id: string; roleId: string },
  context: { superAdminRoleId: string; superAdminCount: number },
): string | null {
  if (actor.id === target.id) {
    return "You cannot suspend or delete your own account.";
  }
  if (target.roleId === context.superAdminRoleId && context.superAdminCount <= 1) {
    return "This is the only Super Admin. Give another account that role first.";
  }
  return null;
}
