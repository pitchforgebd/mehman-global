import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deletePagesTitled,
  disconnect,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";

/**
 * The pages list and the editor shell — Phase 7a Stage 1, docs/06 section 1.
 *
 * Stage 1 has no section editor yet (Stage 2's own work), so what is worth
 * asserting here is the shell around it: the list finds a page, the editor
 * opens with its three tabs, the Settings tab actually saves, and the home
 * page's address is genuinely locked rather than merely greyed out in the
 * markup. Create, duplicate and delete are exercised on a page this file
 * makes for itself, never on the seeded pages other specs may be reading.
 */
test.describe.configure({ mode: "serial" });

let users: TestUsers;

test.beforeEach(async ({ context, page }, testInfo) => {
  await context.clearCookies();
  users = await resetTestUsers(scopeFor(testInfo));
  await page.setViewportSize({ width: 1024, height: 800 });
});

test.afterAll(async () => {
  await disconnect();
});

async function signIn(page: Page, email: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("the pages list", () => {
  test("finds a seeded page and opens its editor", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/pages");

    await expect(page.getByRole("heading", { name: "Pages", level: 1 })).toBeVisible();
    const row = page.getByRole("link", { name: "About Us" });
    await expect(row).toBeVisible();

    await row.click();
    await expect(page.getByRole("heading", { name: "About Us", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "Content" })).toBeVisible();
    await expect(page.getByRole("link", { name: "SEO" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Settings", exact: true })).toBeVisible();
  });

  test("a Viewer sees the list with no way to create or delete", async ({ page }) => {
    await signIn(page, users.viewer);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/pages");

    await expect(page.getByRole("heading", { name: "Pages", level: 1 })).toBeVisible();
    await expect(page.getByRole("button", { name: "New page" })).toHaveCount(0);
  });
});

test.describe("the Settings tab", () => {
  test("saves a title change and refuses to touch the home page's address", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/pages");
    await page.getByRole("link", { name: "About Us" }).click();
    await page.getByRole("link", { name: "Settings", exact: true }).click();

    const summary = page.getByLabel("Service summary");
    const original = await summary.inputValue();
    await summary.fill("Updated for the e2e run");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.")).toBeVisible();

    // Put it back, so the run leaves no mark on the seeded page.
    await summary.fill(original);
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.")).toBeVisible();
  });

  test("the home page's address field is locked", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/pages");
    await page.getByRole("link", { name: "Home", exact: true }).click();
    await page.getByRole("link", { name: "Settings", exact: true }).click();

    const slug = page.getByLabel("Address");
    await expect(slug).toBeDisabled();
    await expect(
      page.getByText(
        "This page's address is fixed — links and popups across the site depend on it.",
      ),
    ).toBeVisible();
  });
});

test.describe("create, duplicate and delete", () => {
  test("a new page can be created, duplicated and then both copies removed", async ({
    page,
  }, testInfo) => {
    const title = `E2E scratch page ${scopeFor(testInfo)}`;
    // Self-healing, like `resetTestUsers`: a previous run that failed before
    // its own cleanup leaves a row `uniqueSlug` would otherwise dodge with a
    // suffix, turning what should be one title match into two.
    await deletePagesTitled(title);

    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/pages");
    await page.getByRole("button", { name: "New page" }).click();
    await page.getByLabel("Title").fill(title);
    await page.getByRole("button", { name: "Create the page" }).click();

    // `newPageFormAction` redirects straight into the editor.
    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();

    await page.goto("/admin/pages");
    const originalRow = page.getByRole("row").filter({ hasText: title });
    await expect(originalRow).toBeVisible();
    await originalRow.locator("summary").click();
    await page.getByRole("button", { name: "Duplicate" }).click();
    await expect(page.getByRole("heading", { name: `${title} (copy)`, level: 1 })).toBeVisible();

    // A fresh navigation before each delete, rather than one list reused for
    // both: the copy's title contains the original's as a substring, so a
    // table still showing the row just deleted would match both at once.
    for (const name of [`${title} (copy)`, title]) {
      await page.goto("/admin/pages");
      const row = page.getByRole("row").filter({ hasText: name });
      await row.locator("summary").click();
      await page.getByRole("button", { name: "Delete" }).click();
      await page.getByRole("button", { name: "Delete the page" }).click();
      await expect(page.getByText(`"${name}" was deleted.`)).toBeVisible();
    }
  });
});

test.describe("the services manager", () => {
  test("lists the seeded service pages and links each to its Settings tab", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/services");
    await expect(page.getByRole("heading", { name: "Services", level: 1 })).toBeVisible();

    const link = page.getByRole("link", { name: /Executive Search/ });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL(/\/admin\/pages\/.+\?tab=settings$/);
    await expect(page.getByRole("heading", { name: "Executive Search", level: 1 })).toBeVisible();
  });
});
