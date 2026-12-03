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
    candidateApplication: { create: vi.fn(), update: vi.fn(), findUnique: vi.fn() },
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

describe("updateCandidateStatus", () => {
  it("updates the row and records a status_change activity", async () => {
    const { updateCandidateStatus } = await service();
    db.candidateApplication.update.mockResolvedValue({ id: "cand_1", status: "SHORTLISTED" });

    const result = await updateCandidateStatus({ id: "cand_1", status: "SHORTLISTED" });

    expect(result).toEqual({ ok: true, data: { id: "cand_1", status: "SHORTLISTED" } });
    expect(db.candidateApplication.update).toHaveBeenCalledWith({
      where: { id: "cand_1" },
      data: { status: "SHORTLISTED" },
      select: { id: true, status: true },
    });
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "candidate",
        leadId: "cand_1",
        userId: null,
        action: "status_change",
        body: "New status: SHORTLISTED",
      },
    });
  });
});

describe("assignCandidate", () => {
  it("sets assignedToId and records who it was assigned to", async () => {
    const { assignCandidate } = await service();

    await assignCandidate({ id: "cand_1", userId: "user_1" });

    expect(db.candidateApplication.update).toHaveBeenCalledWith({
      where: { id: "cand_1" },
      data: { assignedToId: "user_1" },
    });
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "candidate",
        leadId: "cand_1",
        userId: "user_1",
        action: "assigned",
        body: null,
      },
    });
  });

  it("unassigns with a null userId", async () => {
    const { assignCandidate } = await service();

    await assignCandidate({ id: "cand_1", userId: null });

    expect(db.candidateApplication.update).toHaveBeenCalledWith({
      where: { id: "cand_1" },
      data: { assignedToId: null },
    });
  });
});

describe("addCandidateNote", () => {
  it("records a note without touching the row", async () => {
    const { addCandidateNote } = await service();

    await addCandidateNote({ id: "cand_1", userId: "user_1", body: "Called, no answer." });

    expect(db.candidateApplication.update).not.toHaveBeenCalled();
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "candidate",
        leadId: "cand_1",
        userId: "user_1",
        action: "note",
        body: "Called, no answer.",
      },
    });
  });
});

describe("markCandidateSpam", () => {
  it("sets status SPAM and records it", async () => {
    const { markCandidateSpam } = await service();

    await markCandidateSpam({ id: "cand_1" });

    expect(db.candidateApplication.update).toHaveBeenCalledWith({
      where: { id: "cand_1" },
      data: { status: "SPAM" },
    });
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "candidate",
        leadId: "cand_1",
        userId: null,
        action: "status_change",
        body: "Marked as spam",
      },
    });
  });
});

describe("rateCandidate", () => {
  it("sets the rating and records it as a note", async () => {
    const { rateCandidate } = await service();

    await rateCandidate({ id: "cand_1", userId: "user_1", rating: 4 });

    expect(db.candidateApplication.update).toHaveBeenCalledWith({
      where: { id: "cand_1" },
      data: { rating: 4 },
    });
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "candidate",
        leadId: "cand_1",
        userId: "user_1",
        action: "note",
        body: "Rated 4/5",
      },
    });
  });
});

describe("replyToCandidate", () => {
  it("fails with a generic message when the candidate no longer exists", async () => {
    const { replyToCandidate } = await service();
    db.candidateApplication.findUnique.mockResolvedValue(null);

    const result = await replyToCandidate({
      id: "cand_404",
      userId: "user_1",
      repliedBy: "Admin User",
      body: "Thanks for applying.",
    });

    expect(result).toEqual({ ok: false, error: "This application no longer exists." });
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("sends the reply by email and records it", async () => {
    const { replyToCandidate } = await service();
    db.candidateApplication.findUnique.mockResolvedValue({
      email: "nusrat@example.com",
      fullName: "Nusrat Jahan",
    });
    sendMail.mockResolvedValue({ sent: true, logId: "log_1" });

    const result = await replyToCandidate({
      id: "cand_1",
      userId: "user_1",
      repliedBy: "Admin User",
      body: "Thanks for applying.",
    });

    expect(result).toEqual({ ok: true, data: { id: "cand_1" } });
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({ to: "nusrat@example.com", template: "lead-reply" }),
    );
    expect(db.leadActivity.create).toHaveBeenCalledWith({
      data: {
        leadType: "candidate",
        leadId: "cand_1",
        userId: "user_1",
        action: "email_sent",
        body: "Thanks for applying.",
      },
    });
  });
});
