import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The inquiries service — docs/10 section 3 step 4.
 *
 * Same shape as `tests/unit/posts-service.test.ts`: `db` is replaced
 * wholesale and `$transaction` runs its callback against the same mock, so
 * the subject is `createInquiry`'s own orchestration (the row, the optional
 * attachment, the `LeadActivity`), not Prisma or MySQL.
 */
const { db } = vi.hoisted(() => ({
  db: {
    inquiry: { create: vi.fn(), update: vi.fn(), findUnique: vi.fn() },
    privateFile: { create: vi.fn() },
    leadActivity: { create: vi.fn() },
    $transaction: vi.fn(),
  },
}));

const { sendMail } = vi.hoisted(() => ({ sendMail: vi.fn() }));

vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/mail/transport", () => ({ sendMail }));

let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterEach(() => {
  vi.clearAllMocks();
  process.env = previousEnv;
});

const service = () => import("@/server/services/inquiries");

function runTransactions() {
  db.$transaction.mockImplementation(async (callback: (tx: typeof db) => Promise<unknown>) =>
    callback(db),
  );
}

const BASE_INPUT = {
  type: "CONTACT" as const,
  name: "Shahidul Islam",
  email: "shahidul@example.com",
  phone: null,
  company: null,
  subject: "Question about a vacancy",
  service: null,
  message: "Is there an opening for electricians in Riyadh?",
  sourcePath: null,
  ipHash: "a".repeat(64),
  userAgent: "Mozilla/5.0",
  attachment: null,
};

describe("createInquiry", () => {
  it("creates the row and a LeadActivity, with no PrivateFile when there is no attachment", async () => {
    const { createInquiry } = await service();
    runTransactions();
    db.inquiry.create.mockResolvedValue({ id: "inq_1" });

    const result = await createInquiry(BASE_INPUT);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.id).toBe("inq_1");

    expect(db.inquiry.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ type: "CONTACT", name: "Shahidul Islam" }),
      }),
    );
    expect(db.privateFile.create).not.toHaveBeenCalled();
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: { leadType: "inquiry", leadId: "inq_1", userId: null, action: "created", body: null },
    });
  });

  it("attaches the quick job-demand upload as a PrivateFile owned by the new inquiry", async () => {
    const { createInquiry } = await service();
    runTransactions();
    db.inquiry.create.mockResolvedValue({ id: "inq_2" });

    const result = await createInquiry({
      ...BASE_INPUT,
      type: "QUICK_JOB_DEMAND",
      attachment: {
        path: "2026/03/abc.pdf",
        mime: "application/pdf",
        sizeBytes: 1024,
        checksum: "b".repeat(64),
      },
    });

    expect(result.ok).toBe(true);
    expect(db.privateFile.create).toHaveBeenCalledWith({
      data: {
        path: "2026/03/abc.pdf",
        mime: "application/pdf",
        sizeBytes: 1024,
        checksum: "b".repeat(64),
        ownerType: "inquiry",
        ownerId: "inq_2",
        purpose: "attachment",
      },
    });
  });
});

describe("the Phase 8b lead-admin actions", () => {
  it("updateInquiryStatus updates the row and records a status_change", async () => {
    const { updateInquiryStatus } = await service();
    db.inquiry.update.mockResolvedValue({ id: "inq_1", status: "QUOTED" });

    const result = await updateInquiryStatus({ id: "inq_1", status: "QUOTED" });

    expect(result).toEqual({ ok: true, data: { id: "inq_1", status: "QUOTED" } });
    expect(db.inquiry.update).toHaveBeenCalledWith({
      where: { id: "inq_1" },
      data: { status: "QUOTED" },
      select: { id: true, status: true },
    });
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "inquiry",
        leadId: "inq_1",
        userId: null,
        action: "status_change",
        body: "New status: QUOTED",
      },
    });
  });

  it("assignInquiry sets assignedToId and records who it was assigned to", async () => {
    const { assignInquiry } = await service();

    await assignInquiry({ id: "inq_1", userId: "user_1" });

    expect(db.inquiry.update).toHaveBeenCalledWith({
      where: { id: "inq_1" },
      data: { assignedToId: "user_1" },
    });
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "inquiry",
        leadId: "inq_1",
        userId: "user_1",
        action: "assigned",
        body: null,
      },
    });
  });

  it("addInquiryNote records a note without touching the row", async () => {
    const { addInquiryNote } = await service();

    await addInquiryNote({ id: "inq_1", userId: "user_1", body: "Called the client" });

    expect(db.inquiry.update).not.toHaveBeenCalled();
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "inquiry",
        leadId: "inq_1",
        userId: "user_1",
        action: "note",
        body: "Called the client",
      },
    });
  });

  it("markInquirySpam sets status SPAM and records why", async () => {
    const { markInquirySpam } = await service();

    await markInquirySpam({ id: "inq_1" });

    expect(db.inquiry.update).toHaveBeenCalledWith({
      where: { id: "inq_1" },
      data: { status: "SPAM" },
    });
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "inquiry",
        leadId: "inq_1",
        userId: null,
        action: "status_change",
        body: "Marked as spam",
      },
    });
  });

  it("replyToInquiry sends the reply to the inquiry's own address and records email_sent", async () => {
    const { replyToInquiry } = await service();
    db.inquiry.findUnique.mockResolvedValue({ email: "lead@example.com", name: "A Lead" });
    sendMail.mockResolvedValue({ sent: true, logId: "log_1" });

    const result = await replyToInquiry({
      id: "inq_1",
      userId: "user_1",
      repliedBy: "Admin User",
      body: "Thanks for reaching out.",
    });

    expect(result.ok).toBe(true);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "lead@example.com",
        relatedType: "inquiry",
        relatedId: "inq_1",
      }),
    );
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "inquiry",
        leadId: "inq_1",
        userId: "user_1",
        action: "email_sent",
        body: "Thanks for reaching out.",
      },
    });
  });

  it("replyToInquiry fails generically when the inquiry no longer exists", async () => {
    const { replyToInquiry } = await service();
    db.inquiry.findUnique.mockResolvedValue(null);

    const result = await replyToInquiry({
      id: "inq_missing",
      userId: "user_1",
      repliedBy: "Admin User",
      body: "Hello",
    });

    expect(result.ok).toBe(false);
    expect(sendMail).not.toHaveBeenCalled();
  });
});
