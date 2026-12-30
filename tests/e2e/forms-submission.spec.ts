import { expect, test, type Page } from "@playwright/test";

import { applicationOf, deleteCandidatesFrom } from "./helpers/db";
import { answerCaptcha } from "./helpers/forms";

/**
 * Phase 8a's own acceptance line (docs/14 Phase 8): "each form — happy path,
 * validation errors, spam rejection, rate limit, oversized/forged file
 * rejection — all covered by tests." `forms.spec.ts` covers the happy path
 * (and client-side validation) per form; this file covers the ways a
 * submission is turned away server-side, using the contact form (free —
 * neither check below consumes the rate limit) for spam rejection and the
 * candidate CV form for the forged file and the rate limit itself.
 */

/**
 * The local test environment has no reverse proxy, so `clientIp()` normally
 * sees no `X-Forwarded-For` at all and every submission collapses onto the
 * same "unknown" rate-limit subject — which every project (chromium,
 * mobile-webkit) and every other spec file submitting a form would then
 * share. `clientIp()` does read the header when a client sends one (true in
 * production behind cPanel's Apache, and just as true here), so each test
 * that means to exhaust a bucket claims its own synthetic address instead —
 * isolating it from every other test in the suite, not only this file's own.
 */
function uniqueTestIp(): string {
  return `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

async function fillCandidateCv(page: Page, email: string) {
  await page.goto("/candidate-cv-form");
  await page.getByLabel(/Full name/).fill("Jahanara Begum");
  await page.getByLabel(/Phone/).fill("+880 1700 000000");
  await page.getByLabel(/^Email/).fill(email);
  // The last trade is always "Other", whatever the Job categories screen holds.
  await page.getByRole("combobox", { name: /^Trade/ }).selectOption("Other");
  await page.getByLabel(/^Years of experience/).fill("3");
}

test.describe("spam rejection (contact — free, no rate limit consumed)", () => {
  test("a filled honeypot blocks submission before it ever reaches the server", async ({
    page,
  }) => {
    await page.goto("/contact-us");
    await page.getByLabel(/Full name/).fill("Rafiqul Islam");
    await page.getByLabel(/^Email/).fill("rafiq@example.com");
    await page.getByLabel(/Subject/).fill("Welders");
    await page.getByLabel(/^Message/).fill("We need forty welders in March.");
    await answerCaptcha(page);
    await page.getByRole("checkbox").check();
    // The honeypot is off-screen but not disabled — a script filling every
    // input the way a bot does reaches it; a human tabbing through never does.
    // The shared schema's own `website: z.string().max(0)` (schemas.ts) rejects
    // this client-side, the same way any other invalid field would, so the
    // submit handler never calls the Server Action at all — nothing is sent,
    // and nothing is shown, which is the outcome this proves. The matching
    // server-side `honeypotTripped()` check in public-forms.ts is defence in
    // depth for a request that skips the browser's own validation (a direct
    // POST, or JavaScript disabled) — not reachable from a JS-enabled
    // Playwright page, so not exercised here.
    await page.locator("#website").fill("https://spam.example");
    await page.getByRole("button", { name: "Send message" }).click();

    await page.waitForTimeout(500);
    await expect(page.getByText("Thank you — this has been sent")).not.toBeVisible();
    await expect(
      page.getByText("That did not go through. Reload the page and try again."),
    ).not.toBeVisible();
  });

  test("a wrong captcha answer is rejected generically, not as a field error", async ({ page }) => {
    await page.goto("/contact-us");
    await page.getByLabel(/Full name/).fill("Rafiqul Islam");
    await page.getByLabel(/^Email/).fill("rafiq@example.com");
    await page.getByLabel(/Subject/).fill("Welders");
    await page.getByLabel(/^Message/).fill("We need forty welders in March.");
    await expect(page.getByText(/Quick check: what is \d+ \+ \d+\?/)).toBeVisible();
    await page.getByLabel(/Quick check: what is/).fill("999999");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(
      page.getByText("That did not go through. Reload the page and try again."),
    ).toBeVisible();
  });
});

test.describe("candidate bucket (limit 3 per 10 minutes)", () => {
  test("a forged PDF is refused by the magic-byte check the browser cannot run", async ({
    page,
  }) => {
    const email = `e2e-forged-${Date.now()}@example.com`;
    try {
      await page.setExtraHTTPHeaders({ "x-forwarded-for": uniqueTestIp() });
      await fillCandidateCv(page, email);
      // Right extension, right size, wrong bytes — passes the browser's own
      // `fileProblem` check (extension + size only) and must be caught by
      // `uploadProblem`'s magic-byte sniff on the server.
      await page.getByLabel(/Your CV/).setInputFiles({
        name: "cv.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("this is not really a pdf"),
      });
      await answerCaptcha(page);
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: "Submit CV" }).click();

      // Shown twice (the root banner and the field's own inline error, same
      // message) — the same pattern every form's server-error path uses.
      await expect(
        page.getByText("cv.pdf does not look like a real PDF file").first(),
      ).toBeVisible();
    } finally {
      await deleteCandidatesFrom(email);
    }
  });

  test("a CV larger than 1 MB is saved, as the form promises up to 5", async ({ page }) => {
    const email = `e2e-largecv-${Date.now()}@example.com`;
    try {
      await page.setExtraHTTPHeaders({ "x-forwarded-for": uniqueTestIp() });
      await fillCandidateCv(page, email);
      const start = Buffer.from("%PDF-1.4\n");
      await page.getByLabel(/Your CV/).setInputFiles({
        name: "cv.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.concat([start, Buffer.alloc(3 * 1024 * 1024, 32)]),
      });
      await answerCaptcha(page);
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: "Submit CV" }).click();
      await expect(page.getByText("Thank you — this has been sent")).toBeVisible();
      expect(await applicationOf(email)).not.toBeNull();
    } finally {
      await deleteCandidatesFrom(email);
    }
  });

  test("a fourth submission in the window is turned away", async ({ page }) => {
    test.setTimeout(150_000);
    // The windows start on the clock's ten minutes, and four sent across that
    // line are counted in two of them. (Seeding the users of another run also
    // empties the counts: run this file on its own.)
    const left = 600_000 - (Date.now() % 600_000);
    if (left < 60_000) await page.waitForTimeout(left + 500);
    const emails = [0, 1, 2, 3].map((n) => `e2e-ratelimit-${Date.now()}-${n}@example.com`);
    try {
      await page.setExtraHTTPHeaders({ "x-forwarded-for": uniqueTestIp() });
      for (const email of emails.slice(0, 3)) {
        await fillCandidateCv(page, email);
        await page.getByLabel(/Your CV/).setInputFiles({
          name: "cv.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.4\nnot a real document, but real bytes"),
        });
        await answerCaptcha(page);
        await page.getByRole("checkbox").check();
        await page.getByRole("button", { name: "Submit CV" }).click();
        await expect(page.getByText("Thank you — this has been sent")).toBeVisible();
      }

      const fourth = emails[3]!;
      await fillCandidateCv(page, fourth);
      await page.getByLabel(/Your CV/).setInputFiles({
        name: "cv.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.4\nnot a real document, but real bytes"),
      });
      await answerCaptcha(page);
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: "Submit CV" }).click();

      await expect(page.getByText(/Too many attempts from this network/)).toBeVisible();
    } finally {
      for (const email of emails) await deleteCandidatesFrom(email);
    }
  });
});
