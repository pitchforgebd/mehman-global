import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  clearSiteSetting,
  disconnect,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";
import { pngOf } from "./helpers/png";

/**
 * Branding — docs/09 section 9, Phase 10 (D-148).
 *
 * The logo upload itself was already covered indirectly by `media.spec.ts`;
 * what had never been checked anywhere is the thing this phase actually
 * fixed — that a configured logo and its size reach the *public* header and
 * footer, not just the admin preview. Asserted on real pixel sizes rather
 * than "an image exists", since a wired-but-wrong scale would pass the
 * weaker check and still be broken.
 */
test.describe.configure({ mode: "serial" });

let users: TestUsers;

test.beforeEach(async ({ context }, testInfo) => {
  await context.clearCookies();
  users = await resetTestUsers(scopeFor(testInfo));
});

test.afterEach(async () => {
  await clearSiteSetting("branding");
});

test.afterAll(async () => {
  await disconnect();
});

async function signIn(page: Page, email: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("a configured logo and size reach the public header and footer at the right pixel size", async ({
  page,
}) => {
  await signIn(page, users.super);
  await page.goto("/admin/settings/branding");

  // Image fields are upload-only (D-154), so the logo is a real file sent
  // through the field, resized in the browser like any other upload.
  await page.getByLabel("Logo", { exact: true }).setInputFiles({
    name: "branding-test-logo.png",
    mimeType: "image/png",
    buffer: pngOf(400, 400),
  });
  await expect(page.getByText("branding-test-logo.png")).toBeVisible({ timeout: 30_000 });

  await page.getByLabel("Logo size").fill("150");

  // The preview is this phase's own point: a real image, not just a number.
  await expect(page.getByText("Header preview")).toBeVisible();
  await expect(page.getByText("Footer preview").locator("..").locator("img")).toBeVisible();

  await page.getByRole("button", { name: "Save branding" }).click();
  // Two elements now say this (D-151): the form's own inline notice and the
  // corner toast alongside it. Scoped to `#main`'s own banner, not `.first()`,
  // so a future change to toast-mount order does not silently start checking
  // the wrong one.
  await expect(page.locator("#main").getByText("Branding saved.")).toBeVisible();

  // The public site, not the admin preview — `expectLiveWithin`'s own
  // reasoning (`settings.spec.ts`): a version bump can take a moment.
  await expect(async () => {
    await page.goto("/");
    const headerImg = page.locator("header img, nav img").first();
    await expect(headerImg).toBeVisible({ timeout: 2000 });
    const headerBox = await headerImg.boundingBox();
    expect(Math.round(headerBox?.width ?? 0)).toBe(72); // 48px base × 150%
    expect(Math.round(headerBox?.height ?? 0)).toBe(72);
    // A broken `<img>` still occupies its CSS box, so the size checks above
    // pass whether or not the file actually loaded — this is the check that
    // would have caught the real bug (the file genuinely 404ing) rather than
    // just the layout being reserved for it correctly.
    expect(await headerImg.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(
      0,
    );

    const footerImg = page.locator("footer img").first();
    // Below the fold, and `next/image` lazy-loads by default: Firefox's own
    // lazy-load heuristic needs the element genuinely scrolled into view
    // before it fetches anything, unlike Chromium/WebKit's looser one.
    await footerImg.scrollIntoViewIfNeeded();
    await expect(footerImg).toBeVisible();
    const footerBox = await footerImg.boundingBox();
    expect(Math.round(footerBox?.width ?? 0)).toBe(96); // 64px base × 150%
    expect(Math.round(footerBox?.height ?? 0)).toBe(96);
    expect(await footerImg.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(
      0,
    );
  }).toPass({ timeout: 12_000, intervals: [500] });
});
