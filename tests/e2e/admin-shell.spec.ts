import { expect, test, type Page } from "@playwright/test";

import { TEST_PASSWORD, disconnect, resetTestUsers, scopeFor, type TestUsers } from "./helpers/db";

/**
 * The admin shell — docs/06 sections 1 and 4.
 *
 * What is worth asserting here is the boundary, not the decoration: that the
 * sidebar shows a Viewer only what a Viewer may open, that the sign-in screens
 * do **not** get the shell, and that the audit log is read-only. The look is
 * checked by eye; these are the things that would be wrong silently.
 */
test.describe.configure({ mode: "serial" });

let users: TestUsers;

test.beforeEach(async ({ context, page }, testInfo) => {
  await context.clearCookies();
  users = await resetTestUsers(scopeFor(testInfo));

  // The sidebar is `hidden md:flex` by design (docs/06 section 4 only
  // commits the admin to "responsive down to 768px (tablet)"), and the
  // mobile-webkit project emulates an iPhone 13 at 390px — a phone, not a
  // tablet. Left at that width, every assertion about the sidebar's content
  // reports it hidden, which is the layout working as designed rather than a
  // defect this file is for. Widened here, once, to the tablet floor docs/06
  // actually promises.
  await page.setViewportSize({ width: 1024, height: 800 });
});

test.afterAll(async () => {
  await disconnect();
});

/** `getByLabel(/^Password/)` because `Field` appends `*` and " (required)". */
async function signIn(page: Page, email: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

function sidebar(page: Page) {
  return page.locator('nav[aria-label="Admin sections"] a');
}

test.describe("the shell", () => {
  test("wraps the dashboard but not the sign-in screens", async ({ page }) => {
    // Signed out: the login page is under /admin too, and a sidebar there
    // would be furniture nobody can use.
    await page.goto("/admin/login");
    await expect(sidebar(page)).toHaveCount(0);

    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    await expect(sidebar(page).first()).toBeVisible();
  });

  test("shows a Viewer only what a Viewer may open", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    const forSuper = await sidebar(page).allInnerTexts();

    await page.context().clearCookies();
    await signIn(page, users.viewer);
    await expect(page).toHaveURL(/\/admin$/);
    const forViewer = await sidebar(page).allInnerTexts();

    // The Viewer role holds the `:view` permissions and neither `users:view`
    // nor `roles:manage` nor `audit:view`, so its sidebar is strictly shorter.
    expect(forSuper).toContain("Users");
    expect(forSuper).toContain("Audit log");
    expect(forViewer).not.toContain("Users");
    expect(forViewer).not.toContain("Roles");
    expect(forViewer).not.toContain("Audit log");
    expect(forViewer.length).toBeLessThan(forSuper.length);
  });

  test("a hidden section is still closed when the URL is typed", async ({ page }) => {
    await signIn(page, users.viewer);
    await expect(page).toHaveURL(/\/admin$/);

    // The sidebar filter is a convenience. This is the boundary: the page
    // itself calls `requireScreen`, so the link being absent is not what keeps
    // a Viewer out.
    // The status stays 200, and that is a known limit rather than an
    // oversight: the admin shell is an async layout, so the response has begun
    // streaming before the page's permission check runs and nothing can change
    // the status afterwards — the same constraint D-092 records for
    // `notFound()`. What is asserted is the thing that matters, which is that
    // the screen was not rendered.
    await page.goto("/admin/audit-log");

    await expect(page.getByText("This section is not part of your role")).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
  });

  test("the account menu opens, names the account, and closes on Escape", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);

    const trigger = page.getByRole("button", { name: /E2E Super/ });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");

    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("menu")).toContainText(users.super);
    await expect(page.getByRole("menuitem", { name: "Sign out" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    // Focus goes back to the trigger: a menu that closes and drops focus on
    // the body leaves a keyboard user at the top of the page.
    await expect(trigger).toBeFocused();
  });

  test("signing out from the menu ends the session", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);

    await page.getByRole("button", { name: /E2E Super/ }).click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();

    await expect(page).toHaveURL(/\/admin\/login/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});

test.describe("the audit log", () => {
  test("lists events, filters by URL, and offers no way to delete one", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/audit-log");
    await expect(page.getByRole("heading", { name: "Audit log", level: 1 })).toBeVisible();

    // Signing in just now wrote a row, so the table cannot be empty.
    const rows = page.locator("tbody tr");
    await expect(rows.first()).toBeVisible();
    await expect(page.locator("tbody")).toContainText("auth.login");

    // The filter is a GET form, so the filtered view is a URL somebody can
    // send to somebody else (docs/06 section 4).
    await page.goto("/admin/audit-log?action=auth.");
    await expect(page.locator("tbody")).toContainText("auth.");

    // Read-only, permanently: a log an administrator can edit proves nothing.
    await expect(page.getByRole("button", { name: /delete/i })).toHaveCount(0);
  });

  test("an impossible filter says so and offers a way back", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/audit-log?from=2030-01-01");

    await expect(page.getByText("Nothing matches those filters")).toBeVisible();
    await expect(page.getByRole("link", { name: "Clear filters" })).toBeVisible();
  });
});
