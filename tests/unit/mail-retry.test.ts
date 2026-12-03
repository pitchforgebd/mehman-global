import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * `retryQueuedEmails` — docs/10 section 4, the `emails` cron (docs/13
 * section 7). `sendMail`'s own happy/console-fallback paths are already
 * exercised end to end by `tests/e2e/forms-submission.spec.ts`; this file is
 * about the resend path specifically: it must reuse the row's own stored
 * body rather than creating a second `EmailLog` row, and must give up
 * cleanly on a row with nothing to resend.
 */
const sendMailMock = vi.fn();
const closeMock = vi.fn();

vi.mock("nodemailer", () => ({
  createTransport: vi.fn(() => ({ sendMail: sendMailMock, close: closeMock })),
}));

const { db } = vi.hoisted(() => ({
  db: {
    emailLog: { findMany: vi.fn(), update: vi.fn() },
    siteSetting: { findUnique: vi.fn() },
    jobOrder: { findUnique: vi.fn() },
    privateFile: { findUnique: vi.fn() },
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

const transport = () => import("@/server/mail/transport");

const QUEUED_ROW = {
  id: "log_1",
  toAddress: "lead@example.com",
  subject: "A reply from Mehman Global Services",
  payload: { leadName: "A Lead", body: { text: "hello", html: "<p>hello</p>" } },
  attempts: 1,
  relatedType: null,
  relatedId: null,
};

describe("retryQueuedEmails", () => {
  it("gives up on a row with no stored body rather than retrying forever", async () => {
    const { retryQueuedEmails } = await transport();
    db.emailLog.findMany.mockResolvedValue([{ ...QUEUED_ROW, payload: { leadName: "A Lead" } }]);

    const result = await retryQueuedEmails();

    expect(result).toEqual({ attempted: 1, sent: 0, gaveUp: 1 });
    expect(db.emailLog.update).toHaveBeenCalledWith({
      where: { id: "log_1" },
      data: { status: "GAVE_UP", lastError: "No stored body to retry" },
    });
    expect(sendMailMock).not.toHaveBeenCalled();
  });

  it("prints to the console and marks the same row SENT when no SMTP settings exist", async () => {
    const { retryQueuedEmails } = await transport();
    db.emailLog.findMany.mockResolvedValue([QUEUED_ROW]);
    db.siteSetting.findUnique.mockResolvedValue(null);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = await retryQueuedEmails();

    expect(result).toEqual({ attempted: 1, sent: 1, gaveUp: 0 });
    expect(db.emailLog.update).toHaveBeenCalledWith({
      where: { id: "log_1" },
      data: { status: "SENT", attempts: 2, sentAt: expect.any(Date) },
    });
    warn.mockRestore();
  });

  it("resends via the configured transport using the row's own stored body", async () => {
    const { retryQueuedEmails } = await transport();
    db.emailLog.findMany.mockResolvedValue([QUEUED_ROW]);
    db.siteSetting.findUnique.mockResolvedValue({
      group: "smtp",
      data: {
        host: "smtp.example.com",
        port: 587,
        secure: false,
        user: "no-reply@example.com",
        password: "plainpw",
        fromName: "Mehman Global Services",
        fromEmail: "no-reply@example.com",
      },
    });
    sendMailMock.mockResolvedValue({});

    const result = await retryQueuedEmails();

    expect(result).toEqual({ attempted: 1, sent: 1, gaveUp: 0 });
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({ to: "lead@example.com", text: "hello", html: "<p>hello</p>" }),
    );
    expect(closeMock).toHaveBeenCalled();
  });

  it("re-queues with the next backoff step when the resend itself fails", async () => {
    const { retryQueuedEmails } = await transport();
    db.emailLog.findMany.mockResolvedValue([QUEUED_ROW]);
    db.siteSetting.findUnique.mockResolvedValue({
      group: "smtp",
      data: {
        host: "smtp.example.com",
        port: 587,
        secure: false,
        user: "no-reply@example.com",
        password: "plainpw",
        fromName: "Mehman Global Services",
        fromEmail: "no-reply@example.com",
      },
    });
    sendMailMock.mockRejectedValue(new Error("connection refused"));

    const result = await retryQueuedEmails();

    expect(result).toEqual({ attempted: 1, sent: 0, gaveUp: 0 });
    expect(db.emailLog.update).toHaveBeenCalledWith({
      where: { id: "log_1" },
      data: {
        status: "QUEUED",
        attempts: 2,
        lastError: "connection refused",
        nextAttemptAt: expect.any(Date),
      },
    });
  });

  it("re-reads the job order's current PDF rather than storing attachment bytes twice", async () => {
    const { retryQueuedEmails } = await transport();
    db.emailLog.findMany.mockResolvedValue([
      { ...QUEUED_ROW, relatedType: "job_order", relatedId: "jo_1" },
    ]);
    db.siteSetting.findUnique.mockResolvedValue(null);
    db.jobOrder.findUnique.mockResolvedValue({
      referenceNo: "JO-2026-000001",
      pdfFileId: "file_1",
    });
    db.privateFile.findUnique.mockResolvedValue({ path: "nonexistent/path.pdf" });
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = await retryQueuedEmails();

    // The file does not exist on disk in this test — the attempt still
    // completes via the console fallback, just without an attachment.
    expect(result).toEqual({ attempted: 1, sent: 1, gaveUp: 0 });
    expect(db.jobOrder.findUnique).toHaveBeenCalledWith({
      where: { id: "jo_1" },
      select: { referenceNo: true, pdfFileId: true },
    });
    warn.mockRestore();
  });
});
