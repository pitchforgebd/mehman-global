import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

const { db } = vi.hoisted(() => ({
  db: {
    candidateApplication: { findMany: vi.fn(), update: vi.fn() },
    privateFile: { findUnique: vi.fn(), deleteMany: vi.fn() },
    leadActivity: { create: vi.fn() },
    // Phase 9a: `runRetentionCron` now reads `cvRetentionMonths` from the
    // `forms` settings group instead of a hardcoded constant. No row yet —
    // `readFormsSettings` falls back to its own default of 24, matching
    // every assertion below.
    siteSetting: { findUnique: vi.fn().mockResolvedValue(null) },
  },
}));

const { deleteStored } = vi.hoisted(() => ({ deleteStored: vi.fn() }));
const { recordAudit } = vi.hoisted(() => ({ recordAudit: vi.fn() }));

vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/storage/files", () => ({ deleteStored }));
vi.mock("@/server/services/audit", () => ({ recordAudit }));

let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterEach(() => {
  vi.clearAllMocks();
  process.env = previousEnv;
});

const cron = () => import("@/server/cron/retention");

describe("runRetentionCron", () => {
  it("queries past the 24-month cutoff and does nothing when nothing qualifies", async () => {
    const { runRetentionCron } = await cron();
    db.candidateApplication.findMany.mockResolvedValue([]);

    const now = new Date("2026-06-01T00:00:00Z");
    const result = await runRetentionCron(now);

    expect(result).toEqual({ anonymised: 0 });
    const call = db.candidateApplication.findMany.mock.calls[0]![0] as {
      where: { createdAt: { lt: Date } };
    };
    expect(call.where.createdAt.lt.toISOString()).toBe("2024-06-01T00:00:00.000Z");
    expect(db.privateFile.findUnique).not.toHaveBeenCalled();
  });

  it("deletes the CV file and anonymises the row rather than deleting it", async () => {
    const { runRetentionCron } = await cron();
    db.candidateApplication.findMany.mockResolvedValue([{ id: "cand_1", cvFileId: "file_1" }]);
    db.privateFile.findUnique.mockResolvedValue({ path: "2024/01/cv.pdf" });

    const result = await runRetentionCron(new Date("2026-06-01T00:00:00Z"));

    expect(result).toEqual({ anonymised: 1 });
    expect(deleteStored).toHaveBeenCalledWith("private", "2024/01/cv.pdf");
    expect(db.privateFile.deleteMany).toHaveBeenCalledWith({ where: { id: "file_1" } });
    expect(db.candidateApplication.update).toHaveBeenCalledWith({
      where: { id: "cand_1" },
      data: {
        fullName: "Redacted",
        email: "redacted@example.invalid",
        phone: "",
        message: null,
        cvFileId: "",
      },
    });
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "candidate",
        leadId: "cand_1",
        userId: null,
        action: "note",
        body: "Retention: CV removed and record anonymised",
      },
    });
    expect(recordAudit).toHaveBeenCalledWith({
      actorId: null,
      action: "cron.retention",
      summary: "1 candidate record(s) anonymised",
    });
  });

  it("still anonymises the row even if the PrivateFile row is already gone", async () => {
    const { runRetentionCron } = await cron();
    db.candidateApplication.findMany.mockResolvedValue([
      { id: "cand_2", cvFileId: "file_missing" },
    ]);
    db.privateFile.findUnique.mockResolvedValue(null);

    const result = await runRetentionCron(new Date("2026-06-01T00:00:00Z"));

    expect(result).toEqual({ anonymised: 1 });
    expect(deleteStored).not.toHaveBeenCalled();
    expect(db.candidateApplication.update).toHaveBeenCalled();
  });
});
