import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * RBAC — docs/07 section 4.
 *
 * Mostly the escalation rules, because each one of them is a way for an account
 * with `users:manage` to become a Super Admin, or for the only Super Admin to be
 * locked out of their own site.
 */
let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
  vi.resetModules();
});

afterAll(() => {
  process.env = previousEnv;
  vi.resetModules();
});

const rbac = () => import("@/server/rbac/roles");
const permissions = () => import("@/server/auth/permissions");

function actor(id: string, perms: string[]) {
  return { id, role: { id: `role_${id}`, name: id, permissions: perms } };
}

function role(id: string, name: string, perms: string[], isSystem = false) {
  return { id, name, permissions: perms, isSystem };
}

describe("permissionsOf", () => {
  it("reads an array of known keys", async () => {
    const { permissionsOf } = await rbac();

    expect(permissionsOf(["pages:edit", "media:view"])).toEqual(["pages:edit", "media:view"]);
  });

  it("drops anything that is not a current permission key", async () => {
    const { permissionsOf } = await rbac();

    // A key removed from the application in a later release must stop granting
    // anything, and a hand-edited row must not be able to invent one.
    expect(permissionsOf(["pages:edit", "pages:destroy", 42, null, "*"])).toEqual(["pages:edit"]);
  });

  it("is empty for anything that is not an array", async () => {
    const { permissionsOf } = await rbac();

    expect(permissionsOf(null)).toEqual([]);
    expect(permissionsOf("pages:edit")).toEqual([]);
    expect(permissionsOf({ "pages:edit": true })).toEqual([]);
  });
});

describe("can", () => {
  it("answers from the role's list", async () => {
    const { can } = await rbac();

    const editor = actor("editor", ["pages:edit", "dashboard:view"]);
    expect(can(editor, "pages:edit")).toBe(true);
    expect(can(editor, "pages:delete")).toBe(false);
    expect(can(null, "dashboard:view")).toBe(false);
  });
});

describe("canAssignRole", () => {
  it("refuses a role holding a permission the actor lacks", async () => {
    const { canAssignRole } = await rbac();
    const { PERMISSIONS } = await permissions();

    const userManager = actor("admin", ["users:manage", "pages:edit"]);
    const superAdmin = role("r_super", "Super Admin", [...PERMISSIONS], true);

    // Without this rule, `users:manage` is the only permission anyone needs:
    // assign yourself Super Admin and the role system is decoration.
    expect(canAssignRole(userManager, superAdmin)).toBe(false);
    expect(canAssignRole(userManager, role("r_ed", "Editor", ["pages:edit"]))).toBe(true);
  });

  it("filters the list a screen may offer", async () => {
    const { assignableRoles } = await rbac();

    const roles = [
      role("r_view", "Viewer", ["dashboard:view"]),
      role("r_ed", "Editor", ["pages:edit"]),
      role("r_sup", "Super Admin", ["roles:manage"]),
    ];
    const actorWith = actor("a", ["dashboard:view", "pages:edit", "users:manage"]);

    expect(assignableRoles(actorWith, roles).map((entry) => entry.name)).toEqual([
      "Viewer",
      "Editor",
    ]);
  });
});

describe("roleChangeProblem", () => {
  const context = { superAdminRoleId: "r_sup", superAdminCount: 1 };

  it("refuses changing your own role", async () => {
    const { roleChangeProblem } = await rbac();

    const self = actor("u1", ["users:manage", "pages:edit"]);
    const problem = roleChangeProblem(
      self,
      { id: "u1", roleId: "r_ed" },
      role("r_ed2", "Editor", ["pages:edit"]),
      context,
    );
    expect(problem).toMatch(/your own role/i);
  });

  it("refuses the last Super Admin being demoted", async () => {
    const { roleChangeProblem } = await rbac();
    const { PERMISSIONS } = await permissions();

    const superActor = actor("u2", [...PERMISSIONS]);
    const problem = roleChangeProblem(
      superActor,
      { id: "u1", roleId: "r_sup" },
      role("r_ed", "Editor", ["pages:edit"]),
      context,
    );
    // Not a security rule but a locking one: there is no console to recover
    // from on a shared host.
    expect(problem).toMatch(/only Super Admin/i);
  });

  it("allows it when another Super Admin exists", async () => {
    const { roleChangeProblem } = await rbac();
    const { PERMISSIONS } = await permissions();

    const superActor = actor("u2", [...PERMISSIONS]);
    expect(
      roleChangeProblem(superActor, { id: "u1", roleId: "r_sup" }, role("r_ed", "Editor", []), {
        ...context,
        superAdminCount: 2,
      }),
    ).toBeNull();
  });
});

describe("removalProblem", () => {
  it("refuses suspending yourself or the last Super Admin", async () => {
    const { removalProblem } = await rbac();
    const { PERMISSIONS } = await permissions();

    const superActor = actor("u2", [...PERMISSIONS]);
    expect(
      removalProblem(
        superActor,
        { id: "u2", roleId: "r_sup" },
        {
          superAdminRoleId: "r_sup",
          superAdminCount: 2,
        },
      ),
    ).toMatch(/your own account/i);

    expect(
      removalProblem(
        superActor,
        { id: "u1", roleId: "r_sup" },
        {
          superAdminRoleId: "r_sup",
          superAdminCount: 1,
        },
      ),
    ).toMatch(/only Super Admin/i);
  });
});

describe("office documents (documents:*)", () => {
  it("are kept out of the read-only Viewer role and every role that does not name them", async () => {
    const { DEFAULT_ROLES } = await permissions();
    const holders = DEFAULT_ROLES.filter((role) =>
      role.permissions.some((key) => key.startsWith("documents:")),
    ).map((role) => role.name);
    // Super Admin and Admin hold every key; the dedicated role names its own three.
    expect(holders.sort()).toEqual(["Admin", "Documents Manager", "Super Admin"]);
  });

  it("gives the office role add, edit and delete, and nothing that reaches users or settings", async () => {
    const { DEFAULT_ROLES } = await permissions();
    const role = DEFAULT_ROLES.find((entry) => entry.name === "Documents Manager");
    expect(role?.permissions).toEqual([
      "dashboard:view",
      "documents:view",
      "documents:manage",
      "documents:delete",
    ]);
  });

  it("lets a role that can edit documents still be refused the delete", async () => {
    const { can } = await rbac();
    const editor = actor("editor", ["dashboard:view", "documents:view", "documents:manage"]);
    expect(can(editor, "documents:manage")).toBe(true);
    expect(can(editor, "documents:delete")).toBe(false);
  });
});
