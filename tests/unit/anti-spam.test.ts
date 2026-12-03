import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The time-trap and math captcha, as one signed token — docs/10 section 3.
 *
 * `env.ts` parses at module load, so the module can only be imported after a
 * complete environment is in place — same reason `security.test.ts` does this.
 */
let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
  vi.resetModules();
});

afterAll(() => {
  process.env = previousEnv;
  vi.resetModules();
});

const antiSpam = () => import("@/server/security/anti-spam");

function answerOf(question: string): string {
  const [a, , b] = question.split(" ");
  return String(Number(a) + Number(b));
}

describe("issueFormToken / verifyFormToken", () => {
  it("accepts the right answer once the minimum age has passed", async () => {
    const { issueFormToken, verifyFormToken } = await antiSpam();

    const { token, question } = issueFormToken();
    const issuedAt = new Date();
    const checkedAt = new Date(issuedAt.getTime() + 4_000);

    expect(verifyFormToken(token, answerOf(question), checkedAt)).toBe(true);
  });

  it("rejects a submission faster than the time-trap allows", async () => {
    const { issueFormToken, verifyFormToken } = await antiSpam();

    const { token, question } = issueFormToken();
    const checkedAt = new Date(Date.now() + 1_000);

    expect(verifyFormToken(token, answerOf(question), checkedAt)).toBe(false);
  });

  it("rejects a stale token", async () => {
    const { issueFormToken, verifyFormToken } = await antiSpam();

    const { token, question } = issueFormToken();
    const checkedAt = new Date(Date.now() + 3 * 60 * 60 * 1000);

    expect(verifyFormToken(token, answerOf(question), checkedAt)).toBe(false);
  });

  it("rejects the wrong answer", async () => {
    const { issueFormToken, verifyFormToken } = await antiSpam();

    const { token } = issueFormToken();
    const checkedAt = new Date(Date.now() + 4_000);

    expect(verifyFormToken(token, "9999", checkedAt)).toBe(false);
  });

  it("rejects a tampered token instead of trusting it", async () => {
    const { issueFormToken, verifyFormToken } = await antiSpam();

    const { token, question } = issueFormToken();
    const [issuedAt, answer, signature] = token.split(":");
    const tampered = [issuedAt, String(Number(answer) + 1), signature].join(":");
    const checkedAt = new Date(Date.now() + 4_000);

    expect(verifyFormToken(tampered, answerOf(question), checkedAt)).toBe(false);
  });

  it("rejects a malformed token rather than throwing", async () => {
    const { verifyFormToken } = await antiSpam();

    expect(verifyFormToken("not-a-token", "5")).toBe(false);
    expect(verifyFormToken("", "5")).toBe(false);
  });
});
