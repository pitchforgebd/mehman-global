import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  clearSiteSetting,
  disconnect,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";

/**
 * The Phase 9a settings module — docs/14 Phase 9a acceptance.
 *
 * What is worth asserting through a browser, same test as every other
 * permission-gated screen in this suite (`users.spec.ts`): that the
 * Viewer role can open a screen but not save it, that a real save goes
 * through the whole pipeline to the public page (not just that the schema
 * parses), and that maintenance mode actually gates the public site for
 * everyone except a signed-in admin.
 *
 * **The maintenance test mutates a setting every other spec's public pages
 * implicitly depend on.** It restores it in `afterEach`, win or lose, and
 * keeps the window as short as a sign-in plus two page loads — but under
 * uncapped local parallelism (not this project's quality gate, which runs at
 * `workers: 1`, same caveat D-107 already accepted for a different
 * globally-shared value) another file's page load could land inside that
 * window and see the maintenance page. Documented rather than chased, for
 * the same reason D-107 was: tightening it further would mean either
 * scoping maintenance mode per test (which is not how the feature works) or
 * serialising the whole suite (which would remove the parallelism it is
 * built around).
 */
test.describe.configure({ mode: "serial" });

let users: TestUsers;

test.beforeEach(async ({ context }, testInfo) => {
  await context.clearCookies();
  users = await resetTestUsers(scopeFor(testInfo));
});

test.afterEach(async () => {
  // Belt and braces: whichever test ran, maintenance must never be left on.
  await clearSiteSetting("maintenance");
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

/**
 * Visits a public path expecting `text` to show up within the version-bump
 * window the plan's own acceptance line names: "within 5s" — not instantly.
 * Same pattern and reasoning as `pages-publish.spec.ts`'s `expectLiveWithin`:
 * `getContentVersion()` memoises for five seconds per process, so a single
 * `goto` right after a save can still read the pre-save version. Polling a
 * reload rather than sleeping keeps the test as fast as the server actually
 * is.
 */
async function expectLiveWithin(page: Page, path: string, text: string): Promise<void> {
  await expect(async () => {
    await page.goto(path);
    await expect(page.getByText(text).first()).toBeVisible();
  }).toPass({ timeout: 12_000, intervals: [500] });
}

test("a Viewer can open a settings screen but not save it", async ({ page }) => {
  await signIn(page, users.viewer);

  await page.goto("/admin/settings/general");
  await expect(page.getByLabel("Site name")).toBeVisible();

  await page.getByLabel("Tagline").fill("A Viewer should not be able to save this");
  await page.getByRole("button", { name: "Save settings" }).click();

  await expect(notice(page)).toHaveText("You do not have permission to do that.");
});

test("saving general settings reflects on the public home page", async ({ page }) => {
  // Meaningless under the fixtures source, same reasoning as
  // `pages-publish.spec.ts`: the public read never touches the database
  // there, so a save through this screen has nothing to reflect.
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  await signIn(page, users.super);
  await page.goto("/admin/settings/general");

  const original = await page.getByLabel("Site name").inputValue();
  const testName = `E2E Settings Co ${Date.now()}`;

  try {
    await page.getByLabel("Site name").fill(testName);
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(notice(page)).toHaveText("General settings saved.");

    await expectLiveWithin(page, "/", testName);
  } finally {
    await page.goto("/admin/settings/general");
    await page.getByLabel("Site name").fill(original);
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(notice(page)).toHaveText("General settings saved.");
  }
});

test("maintenance mode hides the public site from everyone except a signed-in admin", async ({
  page,
  browser,
}) => {
  // Same reason as the general-settings save test above: the public read
  // never touches the database under fixtures, so the gate has nothing to
  // react to.
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  await signIn(page, users.super);
  await page.goto("/admin/settings/maintenance");

  await page.getByRole("checkbox", { name: /Take the public site offline/ }).check();
  await page.getByLabel("Message shown to visitors").fill("Testing the e2e maintenance gate.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(notice(page)).toHaveText("Maintenance mode is on.");

  // An anonymous visitor, in a context with no admin session at all.
  const anon = await browser.newContext();
  try {
    const anonPage = await anon.newPage();
    await expectLiveWithin(anonPage, "/", "Testing the e2e maintenance gate.");
    await expect(anonPage.getByRole("heading", { name: "Back shortly" })).toBeVisible();
  } finally {
    await anon.close();
  }

  // The signed-in admin who just turned it on still sees the real site.
  await expect(async () => {
    await page.goto("/");
    await expect(page.locator("[data-site-header]")).toBeVisible();
  }).toPass({ timeout: 12_000, intervals: [500] });
  await expect(page.getByRole("heading", { name: "Back shortly" })).not.toBeVisible();

  await page.goto("/admin/settings/maintenance");
  await page.getByRole("checkbox", { name: /Take the public site offline/ }).uncheck();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(notice(page)).toHaveText("Maintenance mode is off.");
});
