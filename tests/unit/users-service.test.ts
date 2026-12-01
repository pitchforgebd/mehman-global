import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";
import type { Permission } from "@/server/auth/permissions";

/**
 * The users service, and the escalation rules as they are actually wired —
 * docs/06 section 3, docs/07 section 4.
 *
 * `tests/unit/rbac.test.ts` already proves that `roleChangeProblem`,
 * `removalProblem` and `canAssignRole` answer correctly. That is not the same
 * claim as this file's, and the difference is the only thing worth testing
 * here: **that the service calls them, on every path, before it writes.** A
 * rule that is right and not called is the hole, and it is invisible to a test
 * of the rule and to a test that signs in as somebody who is allowed.
 *
 * So every case below asserts on `db` — that `user.update` was not called —
 * rather than only on the message that came back. A service that refuses the
 * caller after writing the row has already written the row.
 *
 * Prisma, the session mechanics and the invite email are replaced wholesale
 * with `vi.hoisted` + `vi.mock`, the same way `tests/unit/create-action.test.ts`
 * replaces the guards: the real modules reach MySQL, `next/headers` and SMTP,
 * and none of those is the subject. The repository is **not** mocked — its
 * `getRole`, `listRoles` and `superAdminContext` are what feed the rules, so
 * mocking them would mock away half of the wiring under test. They read
 * through the same fake `db`.
 */
const { db, revokeSessions, disableTotp, sendInvite } = vi.hoisted(() => ({
  db: {
    user: { findUnique: vi.fn(), findMany: vi.fn(), update: vi.fn(), count: vi.fn() },
    role: { findMany: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
    session: { groupBy: vi.fn() },
    authToken: { findMany: vi.fn() },
  },
  revokeSessions: vi.fn(),
  disableTotp: vi.fn(),
  sendInvite: vi.fn(),
}));

vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/auth/session", () => ({ revokeSessions }));
vi.mock("@/server/auth/totp", () => ({ disableTotp }));
vi.mock("@/actions/auth", () => ({ sendInvite }));

let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterAll(() => {
  process.env = previousEnv;
});

afterEach(() => {
  vi.clearAllMocks();
});

const service = () => import("@/server/services/users");

/* ── the world these tests run in ───────────────────────────────────────── */

/**
 * The fixtures are typed, and that is not decoration.
 *
 * Without `RoleFixture`, `as const` narrowed Super Admin's permissions to the
 * five literals it happens to list while the other two inferred `string[]`,
 * so `actor(ADMIN)` would not compile against `actor(role: typeof SUPER)`.
 * Naming the type also means a permission key that no longer exists fails
 * here rather than in a test that silently stops exercising anything.
 */
type RoleFixture = {
  id: string;
  name: string;
  permissions: Permission[];
  isSystem: boolean;
};

const EVERYTHING: Permission[] = [
  "users:view",
  "users:manage",
  "roles:manage",
  "pages:edit",
  "media:view",
];

/** Super Admin holds everything and is the only `isSystem` role. */
const SUPER: RoleFixture = {
  id: "role_super",
  name: "Super Admin",
  permissions: [...EVERYTHING],
  isSystem: true,
};
/** Admin holds `users:manage` and not `roles:manage` — the interesting gap. */
const ADMIN: RoleFixture = {
  id: "role_admin",
  name: "Admin",
  permissions: ["users:view", "users:manage", "pages:edit", "media:view"],
  isSystem: false,
};
const EDITOR: RoleFixture = {
  id: "role_editor",
  name: "Editor",
  permissions: ["pages:edit", "media:view"],
  isSystem: false,
};

const ROLES = [SUPER, ADMIN, EDITOR];

function actor(role: RoleFixture, id = "usr_actor") {
  return {
    id,
    name: "The Actor",
    role: { id: role.id, name: role.name, permissions: role.permissions },
  };
}

/**
 * Point the fake `db` at a world: these roles, this many active Super Admins,
 * and this user as whatever the service looks up.
 */
function world(options: {
  target?: { id: string; roleId: string; email: string } | null;
  superAdminCount?: number;
  emailTaken?: boolean;
}) {
  db.role.findMany.mockResolvedValue(
    ROLES.map((role) => ({ ...role, description: null, _count: { users: 1 } })),
  );
  db.role.findFirst.mockResolvedValue({ id: SUPER.id });
  db.user.count.mockResolvedValue(options.superAdminCount ?? 2);
  db.user.findUnique.mockImplementation((args: { where: { id?: string; email?: string } }) => {
    if (args.where.email !== undefined) {
      return Promise.resolve(options.emailTaken ? { id: "usr_existing" } : null);
    }
    return Promise.resolve(options.target === undefined ? null : options.target);
  });
  db.user.update.mockResolvedValue({});
  db.role.update.mockResolvedValue({});
  sendInvite.mockResolvedValue({ ok: true, data: null });
  revokeSessions.mockResolvedValue(0);
}

const SOMEBODY = { id: "usr_other", roleId: EDITOR.id, email: "editor@example.test" };
const A_SUPER = { id: "usr_super_2", roleId: SUPER.id, email: "second-super@example.test" };

/* ── you cannot hand out what you do not hold ───────────────────────────── */

describe("a role you could not assign", () => {
  it("cannot be given to somebody else", async () => {
    const { changeUserRole } = await service();
    world({ target: SOMEBODY });

    // An Admin holds `users:manage` and not `roles:manage`. Without this rule
    // that single permission is the only one anybody needs: promote a second
    // account you control to Super Admin and the role system is decoration.
    const result = await changeUserRole(actor(ADMIN), {
      userId: SOMEBODY.id,
      roleId: SUPER.id,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("permissions you do not have");
    expect(db.user.update).not.toHaveBeenCalled();
    expect(revokeSessions).not.toHaveBeenCalled();
  });

  it("cannot be invited into either", async () => {
    const { inviteUser } = await service();
    world({ target: null });

    const result = await inviteUser(actor(ADMIN), {
      email: "new@example.test",
      name: "New Person",
      roleId: SUPER.id,
    });

    // An invitation is a role assignment with a delay on it, so it needs the
    // same rule — and the invitation must not be sent before the refusal.
    expect(result.ok).toBe(false);
    expect(sendInvite).not.toHaveBeenCalled();
  });

  it("cannot be reactivated back into existence", async () => {
    const { reactivateUser } = await service();
    world({ target: A_SUPER });

    // Suspension would otherwise be the escalation path that assignment is
    // not: suspend nobody, reactivate a Super Admin whose role you may not
    // hand out, and the account is back with permissions you do not have.
    const result = await reactivateUser(actor(ADMIN), { userId: A_SUPER.id });

    expect(result.ok).toBe(false);
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it("cannot have its second factor stripped", async () => {
    const { resetUserTwoFactor } = await service();
    world({ target: A_SUPER });

    // Taking the second factor off the Super Admin is the first half of taking
    // the account; the second half is a phishing email.
    const result = await resetUserTwoFactor(actor(ADMIN), { userId: A_SUPER.id });

    expect(result.ok).toBe(false);
    expect(disableTotp).not.toHaveBeenCalled();
  });

  it("is allowed when the actor does hold everything in it", async () => {
    const { changeUserRole } = await service();
    world({ target: SOMEBODY });

    const result = await changeUserRole(actor(SUPER), {
      userId: SOMEBODY.id,
      roleId: ADMIN.id,
    });

    expect(result.ok).toBe(true);
    expect(db.user.update).toHaveBeenCalledWith({
      where: { id: SOMEBODY.id },
      data: { roleId: ADMIN.id },
    });
    // docs/07 section 3: a role change ends the account's sessions, so the
    // demotion lands as a sign-out rather than as refusals nobody can explain.
    expect(revokeSessions).toHaveBeenCalledWith(SOMEBODY.id);
  });
});

/* ── your own account ───────────────────────────────────────────────────── */

describe("your own account", () => {
  it("cannot have its role changed", async () => {
    const { changeUserRole } = await service();
    const me = actor(ADMIN, "usr_me");
    world({ target: { id: "usr_me", roleId: ADMIN.id, email: "me@example.test" } });

    const result = await changeUserRole(me, { userId: "usr_me", roleId: EDITOR.id });

    // Even demoting yourself is refused, because the rule has to be "never":
    // a rule that allows the direction it thinks is safe is a rule somebody
    // will find the other side of.
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("your own role");
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it("cannot be suspended", async () => {
    const { suspendUser } = await service();
    const me = actor(SUPER, "usr_me");
    world({ target: { id: "usr_me", roleId: SUPER.id, email: "me@example.test" } });

    const result = await suspendUser(me, { userId: "usr_me" });

    expect(result.ok).toBe(false);
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it("cannot have its second factor reset from this screen", async () => {
    const { resetUserTwoFactor } = await service();
    const me = actor(SUPER, "usr_me");
    world({ target: { id: "usr_me", roleId: SUPER.id, email: "me@example.test" } });

    const result = await resetUserTwoFactor(me, { userId: "usr_me" });

    // `disableOwnTotp` asks for the password and this does not, so a borrowed
    // session must not be able to come here instead.
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("profile");
    expect(disableTotp).not.toHaveBeenCalled();
  });

  it("can still be signed out of every device", async () => {
    const { forceLogout } = await service();
    const me = actor(SUPER, "usr_me");
    world({ target: { id: "usr_me", roleId: SUPER.id, email: "me@example.test" } });
    revokeSessions.mockResolvedValue(3);

    const result = await forceLogout(me, { userId: "usr_me" });

    // The one action with no escalation rule, because it can only ever remove
    // access. Including your own.
    expect(result.ok).toBe(true);
    expect(revokeSessions).toHaveBeenCalledWith("usr_me");
  });
});

/* ── the last Super Admin ───────────────────────────────────────────────── */

describe("the last Super Admin", () => {
  it("cannot be demoted", async () => {
    const { changeUserRole } = await service();
    world({ target: A_SUPER, superAdminCount: 1 });

    const result = await changeUserRole(actor(SUPER), {
      userId: A_SUPER.id,
      roleId: ADMIN.id,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("only Super Admin");
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it("cannot be suspended", async () => {
    const { suspendUser } = await service();
    world({ target: A_SUPER, superAdminCount: 1 });

    // Not a security rule but a locking rule: on a shared host there is no
    // console to undo it from.
    const result = await suspendUser(actor(SUPER), { userId: A_SUPER.id });

    expect(result.ok).toBe(false);
    expect(db.user.update).not.toHaveBeenCalled();
    expect(revokeSessions).not.toHaveBeenCalled();
  });

  it("can be demoted once there is a second one", async () => {
    const { changeUserRole } = await service();
    world({ target: A_SUPER, superAdminCount: 2 });

    const result = await changeUserRole(actor(SUPER), {
      userId: A_SUPER.id,
      roleId: ADMIN.id,
    });

    expect(result.ok).toBe(true);
    expect(db.user.update).toHaveBeenCalled();
  });

  it("is counted only among accounts that could actually sign in", async () => {
    const { superAdminContext } = await import("@/server/repositories/users");
    world({ target: null, superAdminCount: 1 });

    const context = await superAdminContext();

    expect(context.superAdminRoleId).toBe(SUPER.id);
    // A suspended Super Admin cannot sign in, so counting it would allow the
    // last usable one to be suspended too.
    expect(db.user.count).toHaveBeenCalledWith({
      where: { roleId: SUPER.id, status: "ACTIVE" },
    });
    expect(context.superAdminCount).toBe(1);
  });
});

/* ── the permission matrix ──────────────────────────────────────────────── */

describe("updateRolePermissions", () => {
  it("refuses to edit the system role at all", async () => {
    const { updateRolePermissions } = await service();
    world({ target: null });

    const result = await updateRolePermissions(actor(SUPER), {
      roleId: SUPER.id,
      permissions: ["pages:edit"],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("cannot be edited");
    expect(db.role.update).not.toHaveBeenCalled();
  });

  it("refuses to grant a permission the actor does not hold", async () => {
    const { updateRolePermissions } = await service();
    world({ target: null });

    // An Admin editing the Editor role cannot slip `roles:manage` into it and
    // then have itself moved there by a colleague.
    const result = await updateRolePermissions(actor(ADMIN), {
      roleId: EDITOR.id,
      permissions: ["pages:edit", "roles:manage"],
    });

    expect(result.ok).toBe(false);
    expect(db.role.update).not.toHaveBeenCalled();
  });

  it("refuses to take role management off the actor's own role", async () => {
    const { updateRolePermissions } = await service();
    world({ target: null });
    const me = { id: "usr_me", name: "Me", role: { ...SUPER, isSystem: false } };

    // The role has to be editable for this to be reachable at all, so the
    // actor's role here is a non-system copy of Super Admin.
    db.role.findMany.mockResolvedValue(
      [{ ...SUPER, isSystem: false }, ADMIN, EDITOR].map((role) => ({
        ...role,
        description: null,
        _count: { users: 1 },
      })),
    );

    const result = await updateRolePermissions(me, {
      roleId: SUPER.id,
      permissions: ["users:view", "users:manage", "pages:edit", "media:view"],
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("lock yourself out");
    expect(db.role.update).not.toHaveBeenCalled();
  });

  it("drops a key that is no longer a permission rather than storing it", async () => {
    const { updateRolePermissions } = await service();
    world({ target: null });

    // `pages:destroy` was never a key. The action's schema rejects it first;
    // this is the second filter, for a form rendered before a key was removed
    // from the application, and the cast is how a test gets past the first.
    const stale = ["pages:edit", "pages:destroy"] as unknown as Permission[];

    const result = await updateRolePermissions(actor(SUPER), {
      roleId: EDITOR.id,
      permissions: stale,
    });

    expect(result.ok).toBe(true);
    expect(db.role.update).toHaveBeenCalledWith({
      where: { id: EDITOR.id },
      data: { permissions: ["pages:edit"] },
    });
  });

  it("writes nothing when the set has not changed", async () => {
    const { updateRolePermissions } = await service();
    world({ target: null });

    const result = await updateRolePermissions(actor(SUPER), {
      roleId: EDITOR.id,
      permissions: ["media:view", "pages:edit"],
    });

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.added).toEqual([]);
    expect(db.role.update).not.toHaveBeenCalled();
  });
});

/* ── inviting ───────────────────────────────────────────────────────────── */

describe("inviteUser", () => {
  it("sends the invitation and creates no row", async () => {
    const { inviteUser } = await service();
    world({ target: null });

    const result = await inviteUser(actor(SUPER), {
      email: "new@example.test",
      name: "New Person",
      roleId: EDITOR.id,
    });

    expect(result.ok).toBe(true);
    expect(sendInvite).toHaveBeenCalledWith({
      email: "new@example.test",
      name: "New Person",
      roleId: EDITOR.id,
      roleName: "Editor",
      invitedBy: "The Actor",
    });
    // No placeholder `User`. `acceptInvite` creates the row when the password
    // is chosen, and a row here would make that creation fail on the unique
    // email — which is the whole reason the screen reads pending invitations
    // out of the token table instead.
    expect(db.user.update).not.toHaveBeenCalled();
  });

  it("refuses an address that already has an account", async () => {
    const { inviteUser } = await service();
    world({ target: null, emailTaken: true });

    const result = await inviteUser(actor(SUPER), {
      email: "taken@example.test",
      name: "Someone Else",
      roleId: EDITOR.id,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors?.email).toHaveLength(1);
    expect(sendInvite).not.toHaveBeenCalled();
  });

  it("passes a failed send back as a message rather than throwing", async () => {
    const { inviteUser } = await service();
    world({ target: null });
    sendInvite.mockResolvedValue({ ok: false, error: "The invitation could not be emailed." });

    const result = await inviteUser(actor(SUPER), {
      email: "new@example.test",
      name: "New Person",
      roleId: EDITOR.id,
    });

    // The service's own sentence, not `createAction`'s generic one: SMTP being
    // misconfigured is something the reader can fix.
    expect(result).toEqual({ ok: false, error: "The invitation could not be emailed." });
  });
});

/* ── an account that is not there ───────────────────────────────────────── */

describe("a user id that does not exist", () => {
  it("is refused by every write, with no update attempted", async () => {
    const { suspendUser, reactivateUser, changeUserRole, resetUserTwoFactor, forceLogout } =
      await service();
    world({ target: null });
    const me = actor(SUPER);

    for (const result of [
      await suspendUser(me, { userId: "usr_gone" }),
      await reactivateUser(me, { userId: "usr_gone" }),
      await changeUserRole(me, { userId: "usr_gone", roleId: EDITOR.id }),
      await resetUserTwoFactor(me, { userId: "usr_gone" }),
      await forceLogout(me, { userId: "usr_gone" }),
    ]) {
      expect(result.ok).toBe(false);
    }

    expect(db.user.update).not.toHaveBeenCalled();
    expect(disableTotp).not.toHaveBeenCalled();
    expect(revokeSessions).not.toHaveBeenCalled();
  });
});

/* ── the test owed from Phase 5 ─────────────────────────────────────────── */

/**
 * **A permission-gated action, called directly by a session that lacks the
 * permission, refuses — and the handler does not run.**
 *
 * This is the test docs/PROGRESS records as owed from Phase 5, where there was
 * no permission-gated action to call: the auth actions are deliberately
 * outside `createAction`, because they are what you call when nobody knows who
 * you are yet.
 *
 * It is here rather than in `tests/e2e/users.spec.ts`, and the choice is
 * deliberate. A Server Action is reachable from a browser only through React's
 * own POST protocol — an encrypted action id in a header, and an argument
 * payload in React's wire format. Playwright can send a request, but it cannot
 * address the action without reimplementing that protocol, and a test that
 * reimplements it is testing the reimplementation: if the id or the encoding
 * is wrong the request is rejected before it reaches the action, and the test
 * passes for the wrong reason. The e2e suite therefore asserts the boundary it
 * can actually see — the screen does not render for a Viewer — and this
 * asserts the action itself.
 *
 * What makes it a real test rather than a repeat of `create-action.test.ts` is
 * what it reaches through: the **actual exported action** from
 * `src/actions/users.ts`, with its actual `access` value, and the assertion is
 * that the real service module was never touched. Nothing here restates which
 * permission the action declares — that would be a copy of the source. A
 * wrapper that was wired up with the wrong order, or an action that was given
 * `signed-in` by mistake, fails here.
 */
describe("a permission-gated action called by a session without the permission", () => {
  it("returns a forbidden result, and the handler never runs", async () => {
    vi.resetModules();

    // `vi.doMock`, not `vi.mock`: this block needs the real service module
    // replaced, and every other test in this file needs it real. `doMock` is
    // not hoisted, so it applies from here and plain consts can be used in it.
    const guards = { getSession: vi.fn(), requirePermission: vi.fn() };
    const serviceSpies = {
      suspendUser: vi.fn(),
      reactivateUser: vi.fn(),
      changeUserRole: vi.fn(),
      resetUserTwoFactor: vi.fn(),
      forceLogout: vi.fn(),
      inviteUser: vi.fn(),
      updateRolePermissions: vi.fn(),
    };
    const recordAudit = vi.fn();

    vi.doMock("@/server/auth/guards", () => guards);
    vi.doMock("@/server/services/users", () => serviceSpies);
    vi.doMock("@/server/services/audit", () => ({ recordAudit }));

    const { ForbiddenError } = await import("@/server/auth/errors");
    // The Viewer role holds the `:view` keys and neither `users:view` nor
    // `users:manage`, so this is what the guard does for that session.
    guards.requirePermission.mockRejectedValue(new ForbiddenError("users:manage"));

    const { suspendUserAction, updateRolePermissionsAction } = await import("@/actions/users");

    const suspended = await suspendUserAction({ userId: "usr_other" });
    const saved = await updateRolePermissionsAction({
      roleId: "role_editor",
      permissions: ["pages:edit"],
    });

    expect(suspended).toEqual({ ok: false, error: "You do not have permission to do that." });
    expect(saved).toEqual({ ok: false, error: "You do not have permission to do that." });

    // The claim worth making. An action that refuses the caller after writing
    // the row has already written the row.
    expect(serviceSpies.suspendUser).not.toHaveBeenCalled();
    expect(serviceSpies.updateRolePermissions).not.toHaveBeenCalled();
    // And nothing was audited, so a refused attempt cannot be mistaken for a
    // change that happened.
    expect(recordAudit).not.toHaveBeenCalled();

    vi.doUnmock("@/server/auth/guards");
    vi.doUnmock("@/server/services/users");
    vi.doUnmock("@/server/services/audit");
    vi.resetModules();
  });
});
