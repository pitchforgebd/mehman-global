import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Reads the question `CaptchaField` shows (issued by `useFormToken` on
 * mount) and types the answer. Waits for the real question first — the
 * label says "Loading a quick check…" until the Server Action that issues
 * it resolves. Shared by every e2e spec that submits a public form.
 *
 * Also waits out the time-trap's own minimum age (`MIN_AGE_MS` in
 * `anti-spam.ts`, 3s) before returning, since an automated fill can otherwise
 * finish and submit before that much real time has passed — a human never
 * answers a form this fast, but a script can.
 */
export async function answerCaptcha(scope: Page | Locator): Promise<void> {
  const question = scope.getByText(/Quick check: what is \d+ \+ \d+\?/);
  await expect(question).toBeVisible();
  const match = (await question.innerText()).match(/(\d+)\s*\+\s*(\d+)/);
  if (!match) throw new Error("Could not read the captcha question");
  const [a, b] = [Number(match[1]), Number(match[2])];
  await scope.getByLabel(/Quick check: what is/).fill(String(a + b));

  const page: Page = "page" in scope ? scope.page() : scope;
  await page.waitForTimeout(3200);
}
