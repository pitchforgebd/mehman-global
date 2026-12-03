import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { ManpowerRow } from "@/forms/schemas";
import { validEnv } from "../helpers/valid-env";

/**
 * The job order service — docs/10 section 3 step 4 and section 5.
 *
 * Same `db` replacement as `tests/unit/posts-service.test.ts`. The two
 * things worth proving on their own: the total is always recomputed from
 * the rows (never trusted from the caller), and a `referenceNo` unique
 * collision is retried exactly once before giving up.
 */
const { db, Prisma } = vi.hoisted(() => {
  class FakeKnownRequestError extends Error {
    code: string;
    meta: { target?: string[] } | undefined;
    constructor(code: string, meta?: { target?: string[] }) {
      super("unique constraint failed");
      this.code = code;
      this.meta = meta;
    }
  }

  return {
    db: {
      jobOrder: { create: vi.fn(), update: vi.fn() },
      jobOrderItem: { createMany: vi.fn() },
      privateFile: { create: vi.fn() },
      leadActivity: { create: vi.fn() },
      $transaction: vi.fn(),
    },
    Prisma: { PrismaClientKnownRequestError: FakeKnownRequestError },
  };
});

vi.mock("@/server/db", () => ({ db }));
vi.mock("@/generated/prisma/client", () => ({ Prisma }));

let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterEach(() => {
  vi.clearAllMocks();
  process.env = previousEnv;
});

const service = () => import("@/server/services/job-orders");

function runTransactions() {
  db.$transaction.mockImplementation(async (callback: (tx: typeof db) => Promise<unknown>) =>
    callback(db),
  );
}

const CONDITIONS = {
  contractPeriod: null,
  workingHours: null,
  food: null,
  transport: null,
  accommodation: null,
  insurance: null,
  joiningTicket: null,
  returnTicket: null,
  serviceCharges: null,
  recruitmentMode: null,
  benefits: null,
  sponsor: null,
  description: null,
  notes: null,
};

const BASE_INPUT = {
  companyName: "Desert Build LLC",
  clientReference: null,
  orderDate: new Date("2026-03-05T00:00:00Z"),
  country: "Saudi Arabia",
  city: null,
  contactPerson: "Fahim Rahman",
  email: "fahim@example.com",
  phone: "+8801700000000",
  rows: [
    { category: "Construction", profession: "Mason", quantity: 10, salary: "1500 SAR" },
    { category: "Construction", profession: "Electrician", quantity: 5, salary: "1800 SAR" },
  ] as ManpowerRow[],
  conditions: CONDITIONS,
  documents: [],
  ipHash: "a".repeat(64),
};

describe("createJobOrder", () => {
  it("recomputes the total from the rows rather than trusting a caller-supplied number", async () => {
    const { createJobOrder } = await service();
    runTransactions();
    db.jobOrder.create.mockResolvedValue({ id: "jo_1" });

    const result = await createJobOrder(BASE_INPUT);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.totalQuantity).toBe(15);
    expect(db.jobOrder.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ totalQuantity: 15 }) }),
    );
  });

  it("creates one JobOrderItem per row, sorted by its position", async () => {
    const { createJobOrder } = await service();
    runTransactions();
    db.jobOrder.create.mockResolvedValue({ id: "jo_2" });

    await createJobOrder(BASE_INPUT);

    expect(db.jobOrderItem.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({ jobOrderId: "jo_2", profession: "Mason", sortOrder: 0 }),
        expect.objectContaining({ jobOrderId: "jo_2", profession: "Electrician", sortOrder: 1 }),
      ],
    });
  });

  it("attaches up to three documents as PrivateFile rows owned by the job order", async () => {
    const { createJobOrder } = await service();
    runTransactions();
    db.jobOrder.create.mockResolvedValue({ id: "jo_3" });

    await createJobOrder({
      ...BASE_INPUT,
      documents: [
        { path: "2026/03/a.pdf", mime: "application/pdf", sizeBytes: 10, checksum: "c".repeat(64) },
      ],
    });

    expect(db.privateFile.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        ownerType: "job_order",
        ownerId: "jo_3",
        purpose: "attachment",
      }),
    });
  });

  it("records a LeadActivity for the new job order", async () => {
    const { createJobOrder } = await service();
    runTransactions();
    db.jobOrder.create.mockResolvedValue({ id: "jo_4" });

    await createJobOrder(BASE_INPUT);

    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: { leadType: "job_order", leadId: "jo_4", userId: null, action: "created", body: null },
    });
  });

  it("retries once with a fresh reference number on a referenceNo collision", async () => {
    const { createJobOrder } = await service();
    db.$transaction
      .mockImplementationOnce(() => {
        throw new Prisma.PrismaClientKnownRequestError("P2002", { target: ["referenceNo"] });
      })
      .mockImplementationOnce(async (callback: (tx: typeof db) => Promise<unknown>) =>
        callback(db),
      );
    db.jobOrder.create.mockResolvedValue({ id: "jo_5" });

    const result = await createJobOrder(BASE_INPUT);

    expect(result.ok).toBe(true);
    expect(db.$transaction).toHaveBeenCalledTimes(2);
  });

  it("gives up after a second collision rather than retrying forever", async () => {
    const { createJobOrder } = await service();
    db.$transaction.mockImplementation(() => {
      throw new Prisma.PrismaClientKnownRequestError("P2002", { target: ["referenceNo"] });
    });

    await expect(createJobOrder(BASE_INPUT)).rejects.toThrow();
    expect(db.$transaction).toHaveBeenCalledTimes(2);
  });

  it("does not retry a collision on some other unique column", async () => {
    const { createJobOrder } = await service();
    db.$transaction.mockImplementation(() => {
      throw new Prisma.PrismaClientKnownRequestError("P2002", { target: ["email"] });
    });

    await expect(createJobOrder(BASE_INPUT)).rejects.toThrow();
    expect(db.$transaction).toHaveBeenCalledTimes(1);
  });
});

describe("attachJobOrderPdf", () => {
  it("creates the PrivateFile and sets JobOrder.pdfFileId in the same transaction", async () => {
    const { attachJobOrderPdf } = await service();
    runTransactions();
    db.privateFile.create.mockResolvedValue({ id: "file_pdf" });

    const result = await attachJobOrderPdf("jo_1", {
      path: "2026/03/jo.pdf",
      mime: "application/pdf",
      sizeBytes: 2048,
      checksum: "d".repeat(64),
    });

    expect(result.id).toBe("file_pdf");
    expect(db.privateFile.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ownerType: "job_order",
          ownerId: "jo_1",
          purpose: "job_order_pdf",
        }),
      }),
    );
    expect(db.jobOrder.update).toHaveBeenCalledWith({
      where: { id: "jo_1" },
      data: { pdfFileId: "file_pdf" },
    });
  });
});
