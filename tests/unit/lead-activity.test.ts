import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

const { db } = vi.hoisted(() => ({
  db: {
    leadActivity: { create: vi.fn(), findMany: vi.fn() },
    user: { findMany: vi.fn() },
  },
}));

vi.mock("@/server/db", () => ({ db }));

let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterEach(() => {
  vi.clearAllMocks();
  process.env = previousEnv;
});

const repo = () => import("@/server/repositories/lead-activity");

describe("recordLeadActivity", () => {
  it("defaults userId/body to null and omits meta entirely when not given", async () => {
    const { recordLeadActivity } = await repo();

    await recordLeadActivity({ leadType: "inquiry", leadId: "inq_1", action: "created" });

    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: { leadType: "inquiry", leadId: "inq_1", userId: null, action: "created", body: null },
    });
  });

  it("passes userId/body/meta through when given, against the transaction client it is handed", async () => {
    const { recordLeadActivity } = await repo();
    const tx = { leadActivity: { create: vi.fn() } };

    await recordLeadActivity(
      {
        leadType: "job_order",
        leadId: "jo_1",
        userId: "user_1",
        action: "note",
        body: "Called the client",
        meta: { channel: "phone" },
      },
      tx as never,
    );

    expect(tx.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "job_order",
        leadId: "jo_1",
        userId: "user_1",
        action: "note",
        body: "Called the client",
        meta: { channel: "phone" },
      },
    });
    expect(db.leadActivity.create).not.toHaveBeenCalled();
  });
});

describe("listLeadActivity", () => {
  it("returns an empty list without querying users when there is no activity", async () => {
    const { listLeadActivity } = await repo();
    db.leadActivity.findMany.mockResolvedValue([]);

    const rows = await listLeadActivity("candidate", "cand_1");

    expect(rows).toEqual([]);
    expect(db.user.findMany).not.toHaveBeenCalled();
  });

  it("resolves each row's userId to the actor's current name in one batch lookup", async () => {
    const { listLeadActivity } = await repo();
    const createdAt = new Date("2026-01-05T10:00:00Z");
    db.leadActivity.findMany.mockResolvedValue([
      { id: "act_1", userId: "user_1", action: "status_change", body: null, meta: null, createdAt },
      { id: "act_2", userId: null, action: "created", body: null, meta: null, createdAt },
    ]);
    db.user.findMany.mockResolvedValue([{ id: "user_1", name: "Admin User" }]);

    const rows = await listLeadActivity("candidate", "cand_1");

    expect(db.user.findMany).toHaveBeenCalledWith({
      where: { id: { in: ["user_1"] } },
      select: { id: true, name: true },
    });
    expect(rows).toEqual([
      {
        id: "act_1",
        userId: "user_1",
        userName: "Admin User",
        action: "status_change",
        body: null,
        meta: null,
        createdAt,
      },
      {
        id: "act_2",
        userId: null,
        userName: null,
        action: "created",
        body: null,
        meta: null,
        createdAt,
      },
    ]);
  });
});
