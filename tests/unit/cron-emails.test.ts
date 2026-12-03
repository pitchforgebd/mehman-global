import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

const { retryQueuedEmails } = vi.hoisted(() => ({ retryQueuedEmails: vi.fn() }));
const { recordAudit } = vi.hoisted(() => ({ recordAudit: vi.fn() }));

vi.mock("@/server/mail/transport", () => ({ retryQueuedEmails }));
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

describe("runEmailsCron", () => {
  it("delegates to retryQueuedEmails and audits the counts", async () => {
    const { runEmailsCron } = await import("@/server/cron/emails");
    retryQueuedEmails.mockResolvedValue({ attempted: 3, sent: 2, gaveUp: 1 });

    const result = await runEmailsCron();

    expect(result).toEqual({ attempted: 3, sent: 2, gaveUp: 1 });
    expect(recordAudit).toHaveBeenCalledWith({
      actorId: null,
      action: "cron.emails",
      summary: "2 sent, 1 gave up, 3 attempted",
    });
  });
});
