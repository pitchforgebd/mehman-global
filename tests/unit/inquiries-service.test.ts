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
    inquiry: { create: vi.fn() },
    privateFile: { create: vi.fn() },
    leadActivity: { create: vi.fn() },
    $transaction: vi.fn(),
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
