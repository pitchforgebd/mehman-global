import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

const { db } = vi.hoisted(() => ({
  db: {
    session: { deleteMany: vi.fn() },
    authToken: { deleteMany: vi.fn() },
    rateLimit: { deleteMany: vi.fn() },
    notFoundLog: { deleteMany: vi.fn() },
    inquiry: { findMany: vi.fn(), deleteMany: vi.fn() },
    jobOrder: { findMany: vi.fn(), deleteMany: vi.fn() },
    jobOrderItem: { deleteMany: vi.fn() },
    candidateApplication: { findMany: vi.fn(), deleteMany: vi.fn() },
    privateFile: { findMany: vi.fn(), deleteMany: vi.fn() },
    leadActivity: { deleteMany: vi.fn() },
    page: { findMany: vi.fn() },
    pageRevision: { findMany: vi.fn(), deleteMany: vi.fn() },
    post: { findMany: vi.fn() },
    postRevision: { findMany: vi.fn(), deleteMany: vi.fn() },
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

function zeroEverything() {
  db.session.deleteMany.mockResolvedValue({ count: 0 });
  db.authToken.deleteMany.mockResolvedValue({ count: 0 });
  db.rateLimit.deleteMany.mockResolvedValue({ count: 0 });
  db.notFoundLog.deleteMany.mockResolvedValue({ count: 0 });
  db.inquiry.findMany.mockResolvedValue([]);
  db.jobOrder.findMany.mockResolvedValue([]);
  db.candidateApplication.findMany.mockResolvedValue([]);
  db.privateFile.findMany.mockResolvedValue([]);
  db.page.findMany.mockResolvedValue([]);
  db.post.findMany.mockResolvedValue([]);
}

const cron = () => import("@/server/cron/cleanup");

describe("runCleanupCron", () => {
  it("deletes expired sessions and auth tokens by the exact rule", async () => {
    const { runCleanupCron } = await cron();
    zeroEverything();
    db.session.deleteMany.mockResolvedValue({ count: 3 });
    db.authToken.deleteMany.mockResolvedValue({ count: 2 });

    const now = new Date("2026-06-01T00:00:00Z");
    const result = await runCleanupCron(now);

    expect(result.sessions).toBe(3);
    expect(result.authTokens).toBe(2);
    expect(db.session.deleteMany).toHaveBeenCalledWith({ where: { expiresAt: { lt: now } } });
    expect(db.authToken.deleteMany).toHaveBeenCalledWith({
      where: { OR: [{ expiresAt: { lt: now } }, { usedAt: { not: null } }] },
    });
  });

  it("prunes a spam inquiry's files and activity before the row itself", async () => {
    const { runCleanupCron } = await cron();
    zeroEverything();
    db.inquiry.findMany.mockResolvedValue([{ id: "inq_1" }]);
    db.privateFile.findMany.mockResolvedValueOnce([{ path: "2026/01/attachment.pdf" }]);

    const result = await runCleanupCron(new Date("2026-06-01T00:00:00Z"));

    expect(result.spamInquiries).toBe(1);
    expect(deleteStored).toHaveBeenCalledWith("private", "2026/01/attachment.pdf");
    expect(db.privateFile.deleteMany).toHaveBeenCalledWith({
      where: { ownerType: "inquiry", ownerId: { in: ["inq_1"] } },
    });
    expect(db.leadActivity.deleteMany).toHaveBeenCalledWith({
      where: { leadType: "inquiry", leadId: { in: ["inq_1"] } },
    });
    expect(db.inquiry.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["inq_1"] } } });
  });

  it("deletes a spam job order's items along with the row", async () => {
    const { runCleanupCron } = await cron();
    zeroEverything();
    db.jobOrder.findMany.mockResolvedValue([{ id: "jo_1" }]);

    await runCleanupCron(new Date("2026-06-01T00:00:00Z"));

    expect(db.jobOrderItem.deleteMany).toHaveBeenCalledWith({
      where: { jobOrderId: { in: ["jo_1"] } },
    });
    expect(db.jobOrder.deleteMany).toHaveBeenCalledWith({ where: { id: { in: ["jo_1"] } } });
  });

  it("keeps the latest 30 page revisions and never deletes the published one", async () => {
    const { runCleanupCron } = await cron();
    zeroEverything();
    db.page.findMany.mockResolvedValue([{ id: "page_1", publishedRevisionId: "rev_32" }]);
    // 35 revisions, newest first; the 5 oldest (indices 30-34) are the excess.
    // "rev_32" sits inside that excess window and must still survive.
    const revisions = Array.from({ length: 35 }, (_, i) => ({
      id: `rev_${String(i).padStart(2, "0")}`,
    }));
    db.pageRevision.findMany.mockResolvedValue(revisions);

    const result = await runCleanupCron(new Date("2026-06-01T00:00:00Z"));

    expect(result.pageRevisions).toBe(4);
    const call = db.pageRevision.deleteMany.mock.calls[0]![0] as {
      where: { id: { in: string[] } };
    };
    expect(call.where.id.in).not.toContain("rev_32");
    expect(call.where.id.in).toHaveLength(4);
  });

  it("prunes post revisions beyond 30 with no exclusion", async () => {
    const { runCleanupCron } = await cron();
    zeroEverything();
    db.post.findMany.mockResolvedValue([{ id: "post_1" }]);
    const revisions = Array.from({ length: 32 }, (_, i) => ({ id: `rev_${i}` }));
    db.postRevision.findMany.mockResolvedValue(revisions);

    const result = await runCleanupCron(new Date("2026-06-01T00:00:00Z"));

    expect(result.postRevisions).toBe(2);
    expect(db.postRevision.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["rev_30", "rev_31"] } },
    });
  });

  it("never touches the audit log", async () => {
    const { runCleanupCron } = await cron();
    zeroEverything();

    await runCleanupCron(new Date("2026-06-01T00:00:00Z"));

    expect("auditLog" in db).toBe(false);
    expect(recordAudit).toHaveBeenCalledWith(
      expect.objectContaining({ actorId: null, action: "cron.cleanup" }),
    );
  });
});
