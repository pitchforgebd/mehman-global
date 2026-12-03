import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deleteMenuItemsLabelled,
  disconnect,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";

/**
 * The menu manager — Phase 7b, docs/06 section 3.
 *
 * Exercised on an item this file adds to the real `header` menu for itself,
 * never on the seeded items `routes.spec.ts` already reads — add, move it
 * under an existing top-level item (the inline "Parent" select, not drag;
 * actual sibling reordering is the service layer's own unit tests' job, not
 * this file's), and delete, each checked against both the admin's own
 * preview and the real public header.
 */
test.describe.configure({ mode: "serial" });

let users: TestUsers;

test.beforeEach(async ({ context, page }, testInfo) => {
  await context.clearCookies();
  users = await resetTestUsers(scopeFor(testInfo));
  await page.setViewportSize({ width: 1280, height: 900 });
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

test("a Viewer cannot reach the menu manager", async ({ page }) => {
  await signIn(page, users.viewer);
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto("/admin/menus");
  await expect(page.getByText("This section is not part of your role")).toBeVisible();
});

test("adding, re-parenting and removing a menu item each show up in the real public header", async ({
  page,
}, testInfo) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  const scope = scopeFor(testInfo);
  const label = `E2E menu item ${scope}`;
  await deleteMenuItemsLabelled(label);

  await signIn(page, users.super);
  await expect(page).toHaveURL(/\/admin$/);

  // `listMenus()` sorts `header` first, so the picker opens on it already.
  await page.goto("/admin/menus");
  await expect(page.getByRole("heading", { name: "Menus", level: 1 })).toBeVisible();

  await page.getByRole("button", { name: "Add item" }).click();
  await page.getByLabel("Label").fill(label);
  await page.getByLabel("Links to").selectOption("url");
  await page.getByLabel("Address").fill("https://example.test/e2e-menu-check");
  await page.getByRole("button", { name: "Save" }).click();

  // In the top-level list. (Not asserted by counting `getByText(label)`
  // matches on this screen: every *other* top-level item's own "Parent"
  // `<select>` now lists this one as an option too, which is correct and not
  // something worth a fragile count against.)
  await expect(page.getByRole("button", { name: `Edit "${label}"` })).toBeVisible();

  // And on the real public header, as a top-level item.
  await expect(async () => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav.getByRole("link", { name: label })).toBeVisible();
  }).toPass({ timeout: 12_000, intervals: [500] });

  // Move it under "About Us" — an existing top-level item — via the row's
  // own "Parent" select, not drag.
  await page.goto("/admin/menus");
  await page.getByLabel(`Parent of "${label}"`).selectOption({ label: "About Us" });

  await expect(async () => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Primary" });
    await nav.getByRole("button", { name: "Show About Us submenu" }).click();
    await expect(page.getByRole("link", { name: label })).toBeVisible();
  }).toPass({ timeout: 12_000, intervals: [500] });

  // Remove it, and confirm the public header stops showing it.
  await page.goto("/admin/menus");
  await page.getByRole("button", { name: `Remove "${label}"` }).click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.getByRole("button", { name: `Edit "${label}"` })).toHaveCount(0);

  await expect(async () => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: label })).toHaveCount(0);
  }).toPass({ timeout: 12_000, intervals: [500] });

  await deleteMenuItemsLabelled(label);
});
