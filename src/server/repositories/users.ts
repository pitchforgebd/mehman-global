import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import type { Paged } from "@/server/repositories/audit";

/**
 * Users and roles, as the two screens read them — docs/06 section 3.
 *
 * Shaped on `src/server/repositories/audit.ts`, which is the worked example:
 * explicit row types rather than Prisma models, no `"use cache"` anywhere, and
 * pagination as a total and a page rather than a cursor. The reasons are
 * written out in full there and are not repeated here.
 *
 * `Paged` is **imported** from that file rather than declared again. A second
 * declaration would be the same five fields with the same meaning in two
 * places, and the first time one of them gained a field the admin would have
 * two pagination shapes — which is how a `totalPages` of zero reaches a
 * `Pagination` component that expects at least one.
 *
 * The one thing this file does that the audit repository does not is count
 * sessions, and it does so in a second query rather than through Prisma's
 * filtered `_count`. The filter is the point: an expired session row is not
 * something anybody can use, so counting it would make "force logout" look
 * necessary when there is nothing to log out. A filtered `_count` hides that
 * condition inside a `select`, where a reader checking what the number means
 * will not find it.
 */
export type UserRow = {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly status: "ACTIVE" | "SUSPENDED" | "INVITED";
  readonly role: { readonly id: string; readonly name: string };
  readonly totpEnabled: boolean;
  readonly lastLoginAt: Date | null;
  /**
   * When the lockout lifts, or null when there is not one in force.
   *
   * Narrowed here rather than passed through raw. `lockedUntil` keeps its last
   * value for ever once a lock has expired, so a row would otherwise claim a
   * lockout from three weeks ago — and the screen would have to compare it
   * against the clock, which React's purity rule refuses inside a component.
   * The comparison belongs on the server side of the read anyway: a lock that
   * has expired is not a lock.
   */
  readonly lockedUntil: Date | null;
  readonly createdAt: Date;
  /** Sessions that have not expired — what "force logout" would end. */
  readonly sessionCount: number;
};

export type UserStatus = UserRow["status"];

export type UserQuery = {
  readonly page: number;
  readonly perPage: number;
  /** Matches name or email, as a substring. */
  readonly q?: string | undefined;
  readonly roleId?: string | undefined;
  readonly status?: UserStatus | undefined;
};

function whereFrom(query: UserQuery): Prisma.UserWhereInput {
  return {
    // No `mode: "insensitive"`: the columns are utf8mb4_unicode_ci, so MySQL
    // already compares them case-insensitively, and Prisma rejects the flag on
    // this provider. Asking for it here would be a type error that reads like
    // a missing feature.
    ...(query.q ? { OR: [{ name: { contains: query.q } }, { email: { contains: query.q } }] } : {}),
    ...(query.roleId ? { roleId: query.roleId } : {}),
    ...(query.status ? { status: query.status } : {}),
  };
}

/**
 * How many live sessions each of these users has.
 *
 * One `groupBy` for the whole page rather than a count per row: a page of
 * fifty users would otherwise be fifty-one queries, and on a shared host with
 * `DB_CONNECTION_LIMIT` at five that is the kind of list that stops rendering
 * under two editors at once.
 */
/** The lock, if it is still in force at the moment of the read. */
function lockInForce(lockedUntil: Date | null, now: Date): Date | null {
  return lockedUntil && lockedUntil.getTime() > now.getTime() ? lockedUntil : null;
}

async function liveSessionCounts(userIds: string[]): Promise<Map<string, number>> {
  if (userIds.length === 0) return new Map();

  const grouped = await db.session.groupBy({
    by: ["userId"],
    where: { userId: { in: userIds }, expiresAt: { gt: new Date() } },
    _count: { _all: true },
  });

  return new Map(grouped.map((group) => [group.userId, group._count._all]));
}

export async function listUsers(query: UserQuery): Promise<Paged<UserRow>> {
  const where = whereFrom(query);
  const page = Math.max(1, query.page);
  const perPage = Math.min(100, Math.max(1, query.perPage));

  const [rows, total] = await Promise.all([
    db.user.findMany({
      where,
      // Name, not `createdAt`: this list is used to find a person, and the
      // audit log is where the order of events is read.
      orderBy: { name: "asc" },
      skip: (page - 1) * perPage,
      take: perPage,
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
        totpEnabled: true,
        lastLoginAt: true,
        lockedUntil: true,
        createdAt: true,
        role: { select: { id: true, name: true } },
      },
    }),
    db.user.count({ where }),
  ]);

  const sessions = await liveSessionCounts(rows.map((row) => row.id));
  const now = new Date();

  return {
    rows: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      status: row.status,
      role: { id: row.role.id, name: row.role.name },
      totpEnabled: row.totpEnabled,
      lastLoginAt: row.lastLoginAt,
      lockedUntil: lockInForce(row.lockedUntil, now),
      createdAt: row.createdAt,
      sessionCount: sessions.get(row.id) ?? 0,
    })),
    total,
    page,
    perPage,
    totalPages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export type UserSessionRow = {
  readonly id: string;
  readonly createdAt: Date;
  readonly lastSeenAt: Date;
  readonly expiresAt: Date;
  readonly twoFactorOk: boolean;
  readonly userAgent: string | null;
};

export type UserDetail = UserRow & {
  readonly failedLoginCount: number;
  readonly sessions: readonly UserSessionRow[];
};

/**
 * One account in full, for a dialog that has to name what it is about to do.
 *
 * The sessions are listed rather than counted, because "sign this person out
 * of everything" is a different sentence when the answer is one laptop and
 * when it is four devices nobody recognises.
 */
export async function getUserDetail(id: string): Promise<UserDetail | null> {
  const row = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      status: true,
      totpEnabled: true,
      lastLoginAt: true,
      lockedUntil: true,
      createdAt: true,
      failedLoginCount: true,
      role: { select: { id: true, name: true } },
      sessions: {
        where: { expiresAt: { gt: new Date() } },
        orderBy: { lastSeenAt: "desc" },
        select: {
          id: true,
          createdAt: true,
          lastSeenAt: true,
          expiresAt: true,
          twoFactorOk: true,
          userAgent: true,
        },
      },
    },
  });
  if (!row) return null;

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    status: row.status,
    role: { id: row.role.id, name: row.role.name },
    totpEnabled: row.totpEnabled,
    lastLoginAt: row.lastLoginAt,
    lockedUntil: lockInForce(row.lockedUntil, new Date()),
    createdAt: row.createdAt,
    failedLoginCount: row.failedLoginCount,
    sessions: row.sessions,
    sessionCount: row.sessions.length,
  };
}

/**
 * Every role, with how many accounts hold it.
 *
 * `permissions` is left as `unknown`, which is deliberate: it is a JSON column
 * and `permissionsOf()` in `src/server/rbac/roles.ts` is the one place that
 * narrows it. Narrowing here as well would mean two filters to keep in step,
 * and the whole point of that function is that a key removed from the
 * application stops granting anything everywhere at once.
 *
 * The shape is assignable to `RoleSummary`, so these rows go straight into
 * `canAssignRole` and `roleChangeProblem` without being mapped first.
 */
export type RoleRow = {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly permissions: unknown;
  readonly isSystem: boolean;
  readonly userCount: number;
};

export async function listRoles(): Promise<RoleRow[]> {
  const rows = await db.role.findMany({
    // System first, then by name: Super Admin is the one every reader is
    // orienting themselves against, and it is also the only read-only row.
    orderBy: [{ isSystem: "desc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      description: true,
      permissions: true,
      isSystem: true,
      _count: { select: { users: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    description: row.description,
    permissions: row.permissions,
    isSystem: row.isSystem,
    userCount: row._count.users,
  }));
}

export async function getRole(id: string): Promise<RoleRow | null> {
  const roles = await listRoles();
  return roles.find((role) => role.id === id) ?? null;
}

export type SuperAdminContext = {
  readonly superAdminRoleId: string;
  readonly superAdminCount: number;
};

/**
 * What the locking rules need — docs/07 section 4.
 *
 * `roleChangeProblem` and `removalProblem` both take this, and both read it
 * the same way: a change that would leave nobody holding the system role is
 * refused. Two details decide whether that rule works.
 *
 * **The role is found by `isSystem`, not by the name "Super Admin".** The
 * roles screen refuses to edit a system role at all, so the flag is the thing
 * that cannot drift; a name comparison would be one rename away from silently
 * switching the rule off.
 *
 * **Only accounts that could actually sign in are counted** — `ACTIVE`, not
 * `INVITED` or `SUSPENDED`. Counting a suspended Super Admin would let the
 * last usable one be suspended too, and on a shared host there is no console
 * to undo that from. It makes the rule slightly stricter than it has to be,
 * which is the right direction for a one-way door.
 */
export async function superAdminContext(): Promise<SuperAdminContext> {
  const role = await db.role.findFirst({
    where: { isSystem: true },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });

  // No system role at all means a hand-edited database. An id that cannot
  // match any `roleId` leaves the other rules in force and only switches off
  // the one there is no longer anything to protect.
  if (!role) return { superAdminRoleId: "", superAdminCount: 0 };

  const superAdminCount = await db.user.count({
    where: { roleId: role.id, status: "ACTIVE" },
  });

  return { superAdminRoleId: role.id, superAdminCount };
}

export type AssignableUser = { readonly id: string; readonly name: string };

/** Active accounts, for a lead's assignee `<select>` — docs/10 section 6. */
export async function listAssignableUsers(): Promise<AssignableUser[]> {
  const rows = await db.user.findMany({
    where: { status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return rows;
}

export type PendingInvite = {
  readonly email: string;
  readonly roleName: string | null;
  readonly createdAt: Date;
  readonly expiresAt: Date;
};

/**
 * Invitations that have been sent and not yet accepted.
 *
 * Read from `auth_tokens` rather than from a `User` row with status
 * `INVITED`, because an invitation is not an account yet: `acceptInvite()` in
 * `src/actions/auth.ts` creates the row when the password is chosen, and a
 * placeholder created here would make that creation fail on the unique email.
 * The consequence is that the users list is a list of accounts, and this is
 * how the screen can still say that two more are expected.
 */
export async function listPendingInvites(): Promise<PendingInvite[]> {
  const rows = await db.authToken.findMany({
    where: { type: "INVITE", usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
    take: 25,
    select: { email: true, roleId: true, createdAt: true, expiresAt: true },
  });
  if (rows.length === 0) return [];

  // The token stores a role id and the screen shows a role name. One lookup
  // for the whole list rather than a join: `AuthToken.roleId` has no relation
  // in the schema on purpose — an invite must survive the role being deleted
  // rather than cascade into nothing.
  const roleIds = [...new Set(rows.map((row) => row.roleId).filter((id): id is string => !!id))];
  const roles = await db.role.findMany({
    where: { id: { in: roleIds } },
    select: { id: true, name: true },
  });
  const nameOf = new Map(roles.map((role) => [role.id, role.name]));

  return rows.map((row) => ({
    email: row.email,
    roleName: row.roleId ? (nameOf.get(row.roleId) ?? null) : null,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
  }));
}
