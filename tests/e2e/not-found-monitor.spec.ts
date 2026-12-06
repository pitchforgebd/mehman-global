import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deleteNotFoundLogFor,
  deleteRedirectFrom,
  disconnect,
  insertNotFoundLog,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";

/**
 * The 404 monitor — docs/08 section B5, docs/14 Phase 9b-1. Requires the
 * database content source, same as `redirects.spec.ts`: `NotFoundLog` rows
 * only exist under `proxy.ts`'s `recordNotFound`, which is a no-op under
 * `CONTENT_SOURCE=fixtures`.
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

test("a Viewer cannot open the 404 monitor at all", async ({ page }) => {
  await signIn(page, users.viewer);
  await page.goto("/admin/seo/not-found");
  await expect(page.getByText("This section is not part of your role")).toBeVisible();
});

test("a real 404 is logged and visible in the monitor", async ({ page, request }) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  const path = `/e2e-nothing-here-${Date.now()}`;

  try {
    await request.get(path);

    await signIn(page, users.super);
    // `proxy.ts`'s own write is fire-and-forget; the monitor's read has no
    // memo, so this only needs to wait for the write itself to land.
    await expect(async () => {
      await page.goto("/admin/seo/not-found");
      await expect(page.getByText(path)).toBeVisible();
    }).toPass({ timeout: 12_000, intervals: [500] });
  } finally {
    await deleteNotFoundLogFor(path);
  }
});

test("creating a redirect from the monitor removes the need to revisit it", async ({ page }) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  const path = `/e2e-planted-404-${Date.now()}`;

  try {
    await insertNotFoundLog(path, "https://example.com/somewhere");
    await signIn(page, users.super);
    await page.goto("/admin/seo/not-found");
    await expect(page.getByText(path)).toBeVisible();

    const row = page.locator("tr", { hasText: path });
    await row.getByRole("link", { name: "Create redirect" }).click();

    await expect(page).toHaveURL(/\/admin\/seo\/redirects\?from=/);
    await expect(page.getByLabel("From")).toHaveValue(path);

    await page.getByLabel("To").fill("/about-us");
    await page.getByRole("button", { name: "Create the redirect" }).click();
    await expect(notice(page)).toHaveText("Redirect saved.");
  } finally {
    await deleteNotFoundLogFor(path);
    await deleteRedirectFrom(path);
  }
});

test("resolving a 404 removes it from the default view", async ({ page }) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  const path = `/e2e-resolve-me-${Date.now()}`;

  try {
    await insertNotFoundLog(path);
    await signIn(page, users.super);
    await page.goto("/admin/seo/not-found");

    const row = page.locator("tr", { hasText: path });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Resolve" }).click();

    await expect(page.getByText(path)).not.toBeVisible();
  } finally {
    await deleteNotFoundLogFor(path);
  }
});
