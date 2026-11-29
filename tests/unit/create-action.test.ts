import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { validEnv } from "../helpers/valid-env";

/**
 * `createAction()` — docs/06 section 5, docs/07 sections 4 and 5.
 *
 * This is the file that must not have a hole in it: every mutation in Phases 6
 * to 9 goes through it, so a missed check here is a missed check everywhere.
 * Each case therefore asserts **that the handler did not run**, not only that
 * the caller got an error — an action that rejects the response after writing
 * the row has already written the row.
 *
 * `guards` and `audit` are replaced wholesale rather than through
 * `importOriginal`: the real modules reach `next/headers` and `next/navigation`,
 * and a unit test of the wrapper should not have to stand up a request context.
 * The error classes live in `@/server/auth/errors` precisely so both the real
 * module and this test can share them without that.
 */
const { getSession, requirePermission, recordAudit } = vi.hoisted(() => ({
  getSession: vi.fn(),
  requirePermission: vi.fn(),
  recordAudit: vi.fn(),
}));

// `vi.hoisted`, because `vi.mock` is itself hoisted above every declaration in
// the file: referring to a plain `const` from inside the factory is a
// ReferenceError at run time.
vi.mock("@/server/auth/guards", () => ({ getSession, requirePermission }));
vi.mock("@/server/services/audit", () => ({ recordAudit }));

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

const actions = () => import("@/server/actions/create-action");
const errors = () => import("@/server/auth/errors");

const schema = z.strictObject({ title: z.string().min(3) });

function signedIn(permissions: string[] = []) {
  return {
    id: "usr_1",
    email: "owner@example.com",
    name: "Owner",
    status: "ACTIVE" as const,
    totpEnabled: false,
    passwordChangedAt: new Date("2026-01-01"),
    createdAt: new Date("2026-01-01"),
    role: { id: "r_1", name: "Admin", permissions },
  };
}

describe("createAction — the schema it will accept", () => {
  it("refuses a loose object schema when the module loads", async () => {
    const { createAction } = await actions();

    // An action that later maps its input into Prisma is one spread away from
    // mass assignment, so docs/07 section 5 requires strict objects. Failing at
    // module load means the build breaks rather than a request being
    // over-trusted.
    expect(() =>
      createAction({
        access: "public",
        schema: z.object({ title: z.string() }),
        handler: () => Promise.resolve("never"),
      }),
    ).toThrow(/strict object schema/);
  });

  it("accepts a non-object schema unchanged", async () => {
    const { createAction } = await actions();

    expect(() =>
      createAction({
        access: "public",
        schema: z.string(),
        handler: () => Promise.resolve("fine"),
      }),
    ).not.toThrow();
  });
});

describe("createAction — access", () => {
  it("refuses and does not run the handler when there is no session", async () => {
    const { createAction } = await actions();
    const handler = vi.fn();
    getSession.mockResolvedValue(null);

    const action = createAction({ access: "signed-in", schema, handler });
    const result = await action({ title: "A valid title" });

    expect(result).toEqual({ ok: false, error: "Your session has ended. Sign in again." });
    expect(handler).not.toHaveBeenCalled();
  });

  it("refuses and does not run the handler without the permission", async () => {
    const { createAction } = await actions();
    const { ForbiddenError } = await errors();
    const handler = vi.fn();
    requirePermission.mockRejectedValue(new ForbiddenError("pages:publish"));

    const action = createAction({ access: "pages:publish", schema, handler });
    const result = await action({ title: "A valid title" });

    expect(result).toEqual({ ok: false, error: "You do not have permission to do that." });
    expect(handler).not.toHaveBeenCalled();
  });

  it("refuses a session that has not cleared its second factor", async () => {
    const { createAction } = await actions();
    const handler = vi.fn();
    getSession.mockResolvedValue({
      id: "sess_1",
      twoFactorOk: false,
      expiresAt: new Date("2030-01-01"),
      user: { ...signedIn(), totpEnabled: true },
    });

    const action = createAction({ access: "signed-in", schema, handler });
    const result = await action({ title: "A valid title" });

    expect(result.ok).toBe(false);
    expect(handler).not.toHaveBeenCalled();
  });

  it("checks access before validating, so probing reveals nothing", async () => {
    const { createAction } = await actions();
    const handler = vi.fn();
    getSession.mockResolvedValue(null);

    const action = createAction({ access: "signed-in", schema, handler });
    const result = await action({ nonsense: true });

    // An anonymous caller must not learn an action's input shape by sending
    // rubbish and reading the field errors back.
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors).toBeUndefined();
  });

  it("runs a public action with no session", async () => {
    const { createAction } = await actions();
    const handler = vi.fn().mockResolvedValue("done");

    const action = createAction({ access: "public", schema, handler });
    const result = await action({ title: "A valid title" });

    expect(result).toEqual({ ok: true, data: "done" });
    expect(handler).toHaveBeenCalledWith({ input: { title: "A valid title" }, user: null });
    expect(getSession).not.toHaveBeenCalled();
  });
});

describe("createAction — validation", () => {
  it("returns field errors and does not run the handler", async () => {
    const { createAction } = await actions();
    const handler = vi.fn();

    const action = createAction({ access: "public", schema, handler });
    const result = await action({ title: "no" });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe("Please check the highlighted fields.");
      expect(result.fieldErrors?.title).toHaveLength(1);
    }
    expect(handler).not.toHaveBeenCalled();
  });

  it("rejects an unknown field rather than ignoring it", async () => {
    const { createAction } = await actions();
    const handler = vi.fn();

    const action = createAction({ access: "public", schema, handler });
    const result = await action({ title: "A valid title", roleId: "r_super" });

    expect(result.ok).toBe(false);
    expect(handler).not.toHaveBeenCalled();
  });
});

describe("createAction — failure inside the handler", () => {
  it("returns a generic message with a reference, never the error", async () => {
    const { createAction } = await actions();
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const handler = vi
      .fn()
      .mockRejectedValue(new Error("Invalid `db.page.create()` invocation: column `slug`"));

    const action = createAction({ access: "public", schema, handler });
    const result = await action({ title: "A valid title" });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      // A Prisma message names tables and columns. The client gets a reference;
      // the server log gets the detail.
      expect(result.error).not.toContain("db.page.create");
      expect(result.error).not.toContain("slug");
      expect(result.error).toMatch(/reference [0-9a-f]{8}/);
    }
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it("writes no audit row when the handler fails", async () => {
    const { createAction } = await actions();
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const action = createAction({
      access: "public",
      schema,
      audit: () => ({ action: "page.create" }),
      handler: () => Promise.reject(new Error("nope")),
    });

    await action({ title: "A valid title" });

    expect(recordAudit).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("passes a handler's own failure through untouched", async () => {
    const { createAction } = await actions();
    const action = createAction({
      access: "public",
      schema,
      audit: () => ({ action: "page.create" }),
      handler: () =>
        Promise.resolve({ ok: false as const, error: "This slug is already used by 'Gallery'." }),
    });

    const result = await action({ title: "A valid title" });

    // A service's own message is written for the person reading it and must not
    // be replaced by the generic one.
    expect(result).toEqual({ ok: false, error: "This slug is already used by 'Gallery'." });
    expect(recordAudit).not.toHaveBeenCalled();
  });
});

describe("createAction — audit", () => {
  it("writes exactly one row on success, with the actor filled in", async () => {
    const { createAction } = await actions();
    requirePermission.mockResolvedValue(signedIn(["pages:create"]));

    const action = createAction({
      access: "pages:create",
      schema,
      audit: ({ data }) => ({ action: "page.create", entityType: "page", entityId: String(data) }),
      handler: () => Promise.resolve("pg_9"),
    });

    const result = await action({ title: "A valid title" });

    expect(result).toEqual({ ok: true, data: "pg_9" });
    expect(recordAudit).toHaveBeenCalledTimes(1);
    expect(recordAudit).toHaveBeenCalledWith({
      actorId: "usr_1",
      action: "page.create",
      entityType: "page",
      entityId: "pg_9",
    });
  });

  it("writes nothing when the action asked for no audit", async () => {
    const { createAction } = await actions();
    requirePermission.mockResolvedValue(signedIn(["pages:view"]));

    const action = createAction({
      access: "pages:view",
      schema,
      handler: () => Promise.resolve("read"),
    });
    await action({ title: "A valid title" });

    expect(recordAudit).not.toHaveBeenCalled();
  });

  it("lets the audit callback decline a row", async () => {
    const { createAction } = await actions();
    requirePermission.mockResolvedValue(signedIn(["pages:edit"]));

    const action = createAction({
      access: "pages:edit",
      schema,
      // A save that changed nothing is not worth a row.
      audit: () => null,
      handler: () => Promise.resolve("unchanged"),
    });
    await action({ title: "A valid title" });

    expect(recordAudit).not.toHaveBeenCalled();
  });
});
