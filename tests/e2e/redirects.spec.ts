import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deleteRedirectFrom,
  disconnect,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";

/**
 * The redirects manager — docs/08 section B5, docs/14 Phase 9b-1, closing
 * D-095. Requires the database content source: `proxy.ts`'s redirect lookup
 * (`matchRedirect`) is a no-op outside it, same guard as every other
 * Phase 7a+ CMS-backed e2e spec.
 */
test.describe.configure({ mode: "serial" });

let users: TestUsers;

test.beforeEach(async ({ context }, testInfo) => {
  await context.clearCookies();
  users = await resetTestUsers(scopeFor(testInfo));
});

test.afterAll(async () => {
  await disconnect();
});

function notice(page: Page) {
  return page.locator('p[role="alert"]');
}

async function signIn(page: Page, email: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("a Viewer cannot open the redirects manager at all", async ({ page }) => {
  await signIn(page, users.viewer);
  await page.goto("/admin/seo/redirects");
  // Single-tier permission: unlike a settings screen's view/save split, a
  // Viewer is refused the screen outright (a real 403 via `forbidden()`),
  // not just the save button.
  await expect(page.getByText("This section is not part of your role")).toBeVisible();
});

test("creating a redirect through the admin screen redirects a real request", async ({
  page,
  request,
}) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  const fromPath = `/e2e-old-page-${Date.now()}`;
  const toPath = "/about-us";

  try {
    await signIn(page, users.super);
    await page.goto("/admin/seo/redirects");

    await page.getByRole("button", { name: "New redirect" }).click();
    await page.getByLabel("From").fill(fromPath);
    await page.getByLabel("To").fill(toPath);
    await page.getByRole("button", { name: "Create the redirect" }).click();
    await expect(notice(page)).toHaveText("Redirect saved.");
    await page.getByRole("button", { name: "Done" }).click();

    // A real, unauthenticated request — `proxy.ts`'s memo is 5s, so retry.
    await expect(async () => {
      const response = await request.get(fromPath, { maxRedirects: 0 });
      expect(response.status()).toBe(301);
      expect(response.headers().location).toContain(toPath);
    }).toPass({ timeout: 12_000, intervals: [500] });
  } finally {
    await deleteRedirectFrom(fromPath);
  }
});

test("a 410 redirect answers Gone, not a soft 404", async ({ page, request }) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  const fromPath = `/e2e-gone-page-${Date.now()}`;

  try {
    await signIn(page, users.super);
    await page.goto("/admin/seo/redirects");

    await page.getByRole("button", { name: "New redirect" }).click();
    await page.getByLabel("From").fill(fromPath);
    await page.getByLabel("To").fill("/anything");
    await page.getByLabel("Type").selectOption("410");
    await page.getByRole("button", { name: "Create the redirect" }).click();
    await expect(notice(page)).toHaveText("Redirect saved.");

    await expect(async () => {
      const response = await request.get(fromPath, { maxRedirects: 0 });
      expect(response.status()).toBe(410);
    }).toPass({ timeout: 12_000, intervals: [500] });
  } finally {
    await deleteRedirectFrom(fromPath);
  }
});

test("a fromPath that collides with a real page is refused", async ({ page }) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  await signIn(page, users.super);
  await page.goto("/admin/seo/redirects");

  await page.getByRole("button", { name: "New redirect" }).click();
  await page.getByLabel("From").fill("/about-us");
  await page.getByLabel("To").fill("/contact");
  await page.getByRole("button", { name: "Create the redirect" }).click();

  await expect(page.getByText(/is a real page.*cannot be redirected/)).toBeVisible();
});
