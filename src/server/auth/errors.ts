import "server-only";

import type { Permission } from "@/server/auth/permissions";

/**
 * The two authorisation failures, in a module of their own.
 *
 * Separate from `guards.ts` because `createAction()` has to recognise them with
 * `instanceof`, and `guards.ts` reaches `next/navigation` and `next/headers` —
 * which a test of the action wrapper should not have to stand up. Two classes
 * with no imports can be shared by both without dragging a request context
 * along.
 */

/** No session at all, or a session that has not cleared its second factor. */
export class UnauthorisedError extends Error {
  constructor() {
    super("Not signed in");
    this.name = "UnauthorisedError";
  }
}

/** A signed-in user without the permission being asked for. */
export class ForbiddenError extends Error {
  readonly permission: Permission;

  constructor(permission: Permission) {
    super(`Missing permission: ${permission}`);
    this.name = "ForbiddenError";
    this.permission = permission;
  }
}
