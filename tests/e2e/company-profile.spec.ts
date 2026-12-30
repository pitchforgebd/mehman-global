import { expect, test } from "@playwright/test";

import {
  TEST_PASSWORD,
  clearSiteSetting,
  disconnect,
  readSiteSetting,
  resetTestUsers,
  scopeFor,
  upsertSiteSetting,
} from "./helpers/db";

/**
 * The footer's Company profile button (D-174): a PDF chosen under Settings >
 * Header & footer appears as a button on every page and opens to be read.
 *
 * Serial, and the settings row is put back exactly: the footer is on every
 * page every other spec visits.
 */
test.describe.configure({ mode: "serial" });
test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

let saved: Record<string, unknown> | null = null;

test.beforeAll(async () => {
  saved = await readSiteSetting("header-footer");
});

test.afterAll(async () => {
  if (saved) await upsertSiteSetting("header-footer", saved);
  else await clearSiteSetting("header-footer");
  await disconnect();
});

// A one-page PDF, small enough to write by hand.
const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n" +
    "2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\n" +
    "trailer<</Root 1 0 R>>\n%%EOF\n",
);

test("a PDF chosen in the dashboard becomes the footer's Company profile button", async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);
  const users = await resetTestUsers(scopeFor(testInfo));
  await page.setViewportSize({ width: 1280, height: 900 });

  // Without a PDF there is no button.
  await page.goto("/");
  if (!saved || !JSON.stringify(saved).includes("companyProfileMediaId")) {
    await expect(page.getByRole("link", { name: /^Company profile/ })).toHaveCount(0);
  }

  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(users.super);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto("/admin/settings/header-footer");
  await page.getByRole("tab", { name: "Footer" }).click();
  await page
    .locator('input[type="file"][accept*="pdf"]')
    .setInputFiles({ name: "company-profile.pdf", mimeType: "application/pdf", buffer: PDF });
  await expect(page.getByText("company-profile.pdf")).toBeVisible({ timeout: 45_000 });
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByRole("status").or(page.getByText(/saved/i)).first()).toBeVisible();

  const button = page.locator("footer").getByRole("link", { name: /^Company profile/ });
  await expect(async () => {
    await page.goto("/about-us");
    await expect(button).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
  await expect(button).toHaveAttribute("target", "_blank");
  const href = await button.getAttribute("href");
  expect(href).toMatch(/^\/media\/.+\.pdf$/);

  // The file itself is served as a PDF, for the browser's own viewer.
  const response = await page.request.get(href ?? "");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
});
