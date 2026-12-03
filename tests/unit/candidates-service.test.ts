import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The candidates service — docs/10 section 3 step 4.
 *
 * The one rule worth its own test beyond "the row gets created": `cvFileId`
 * and `PrivateFile.ownerId` each need the other's id, so the `PrivateFile` is
 * written with a placeholder `ownerId` first and corrected once the
 * candidate row exists — all inside the one transaction. `db` is replaced
 * wholesale, the same way `tests/unit/posts-service.test.ts` does it.
 */
const { db } = vi.hoisted(() => ({
  db: {
    privateFile: { create: vi.fn(), update: vi.fn() },
    candidateApplication: { create: vi.fn() },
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

const service = () => import("@/server/services/candidates");

function runTransactions() {
  db.$transaction.mockImplementation(async (callback: (tx: typeof db) => Promise<unknown>) =>
    callback(db),
  );
}

const CV = {
  path: "2026/03/cv.pdf",
  mime: "application/pdf",
  sizeBytes: 4096,
  checksum: "e".repeat(64),
};

const BASE_INPUT = {
  fullName: "Nusrat Jahan",
  phone: "+8801800000000",
  email: "nusrat@example.com",
  position: "Facility management and cleaning",
  country: "Bangladesh",
  experience: "1 to 3 years",
  message: null,
  cv: CV,
  ipHash: "a".repeat(64),
  source: "cv-form" as const,
};

describe("createCandidateApplication", () => {
  it("creates the PrivateFile with a placeholder owner, then the candidate, then fixes the owner", async () => {
    const { createCandidateApplication } = await service();
    runTransactions();
    db.privateFile.create.mockResolvedValue({ id: "file_cv" });
    db.candidateApplication.create.mockResolvedValue({ id: "cand_1" });

    const result = await createCandidateApplication(BASE_INPUT);

    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.id).toBe("cand_1");

    expect(db.privateFile.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        path: CV.path,
        ownerType: "candidate",
        ownerId: "pending",
        purpose: "cv",
      }),
    });

    expect(db.candidateApplication.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ cvFileId: "file_cv" }) }),
    );

    expect(db.privateFile.update).toHaveBeenCalledWith({
      where: { id: "file_cv" },
      data: { ownerId: "cand_1" },
    });

    // The owner must be corrected before the function returns, not left
    // pointing at the placeholder for whoever reads the row next.
    const updateCallOrder = db.privateFile.update.mock.invocationCallOrder[0];
    const createCallOrder = db.candidateApplication.create.mock.invocationCallOrder[0];
    expect(updateCallOrder).toBeGreaterThan(createCallOrder!);
  });

  it("records a LeadActivity for the new candidate", async () => {
    const { createCandidateApplication } = await service();
    runTransactions();
    db.privateFile.create.mockResolvedValue({ id: "file_cv" });
    db.candidateApplication.create.mockResolvedValue({ id: "cand_2" });

    await createCandidateApplication(BASE_INPUT);

    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "candidate",
        leadId: "cand_2",
        userId: null,
        action: "created",
        body: null,
      },
    });
  });

  it("passes the source through as given — cv-popup for the quick form, cv-form for the full one", async () => {
    const { createCandidateApplication } = await service();
    runTransactions();
    db.privateFile.create.mockResolvedValue({ id: "file_cv" });
    db.candidateApplication.create.mockResolvedValue({ id: "cand_3" });

    await createCandidateApplication({
      ...BASE_INPUT,
      source: "cv-popup",
      country: null,
      experience: null,
    });

    expect(db.candidateApplication.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ source: "cv-popup", country: null, experience: null }),
      }),
    );
  });
});
