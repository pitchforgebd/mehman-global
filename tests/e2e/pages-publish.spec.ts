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
 * Phase 7a's own acceptance line, as a test — docs/04 section 6, docs/14.
 *
 * Everything else in this phase is in service of three guarantees: an edit
 * goes live when, and only when, Publish is pressed; a draft edit made after
 * publishing never leaks to a visitor on its own (D-108 — this is the one
 * regression this file exists to catch, since the bug it fixed would not
 * otherwise show up until some unrelated page's publish happened to bump the
 * same cache tag); and restoring a past revision changes the draft, never
 * what is live. Exercised on a page this file makes for itself, never on the
 * seeded pages other specs read.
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

async function openPullQuote(page: Page) {
  await page.getByRole("button", { name: "Pull quote" }).click();
}

/**
 * Visits a public path expecting `text` to show up within the version-bump
 * window the plan's own acceptance line names: "within 5s" — not instantly.
 * `getContentVersion()` (`src/server/cache/version.ts`) memoises the content
 * version for five seconds **per process**, deliberately and by design (its
 * own comment explains why a tag-based cache would be circular), so a single
 * `goto` taken right after Publish can still read the pre-publish version for
 * up to five seconds. A real visitor's browser would simply be asked to
 * reload; this reloads for them, polling rather than sleeping, so the test is
 * as fast as the server actually is and still passes right at the boundary.
 */
async function expectLiveWithin(page: Page, path: string, text: string): Promise<void> {
  await expect(async () => {
    await page.goto(path);
    await expect(page.getByText(text)).toBeVisible();
  }).toPass({ timeout: 12_000, intervals: [500] });
}

test("an edit goes live on Publish, a later draft edit does not leak, and restoring a revision does not publish", async ({
  page,
}, testInfo) => {
  // Meaningless under the fixtures source: a fixture is compiled-in content
  // with no publish concept at all, so a page this test creates through the
  // admin can never become visible to `content.getPageByPath` regardless of
  // whether Publish worked correctly. Run with `CONTENT_SOURCE=database`.
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  const scope = scopeFor(testInfo);
  const title = `E2E publish check ${scope}`;
  // Self-healing, like `pages.spec.ts`'s own create/duplicate/delete test: a
  // previous run that failed before its own cleanup would otherwise dodge
  // `uniqueSlug` with a suffix and break this test's assumption that the slug
  // below is exactly what `createPage` will produce.
  await deletePagesTitled(title);

  await signIn(page, users.super);
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto("/admin/pages");
  await page.getByRole("button", { name: "New page" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByRole("button", { name: "Create the page" }).click();
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();

  const pageUrl = page.url();
  const publicPath = `/${title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}`;

  await page.goto(pageUrl);
  await page.getByRole("button", { name: "Add section" }).click();
  await openPullQuote(page);

  const v1 = `V1 says the quote, ${scope}`;
  const quote = page.getByLabel("Quote");
  await quote.fill(v1);
  await page.keyboard.press("Control+s");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published. Visitors see this within a few seconds.")).toBeVisible();

  // The first guarantee: Publish makes it live.
  await expectLiveWithin(page, publicPath, v1);

  // The second, and the one D-108 exists for: a draft edit after publishing
  // must not change what a visitor sees until it is published too.
  await page.goto(pageUrl);
  await openPullQuote(page);
  const v2 = `V2 says the quote, ${scope}`;
  await quote.fill(v2);
  await page.keyboard.press("Control+s");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page.goto(publicPath);
  await expect(page.getByText(v1)).toBeVisible();
  await expect(page.getByText(v2)).toHaveCount(0);

  // Publish v2, so there are now two revisions to restore between.
  await page.goto(pageUrl);
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published. Visitors see this within a few seconds.")).toBeVisible();

  await expectLiveWithin(page, publicPath, v2);

  // The third guarantee: restoring the first revision changes the draft, and
  // the public page — already showing v2 — must not change until Publish is
  // pressed again.
  await page.goto(pageUrl);
  await page.locator("summary", { hasText: "Revisions" }).click();
  await page.getByRole("button", { name: "Restore" }).last().click();
  await page.getByRole("button", { name: "Restore to draft" }).click();
  await expect(
    page.getByText("Draft updated from that revision. Publish to make it live."),
  ).toBeVisible();

  // Deliberately no `page.goto` here: `RevisionsPanel` reloads the page
  // itself a moment after the toast (its own comment explains why — the
  // already-mounted editor's fields are seeded from props only on mount, so
  // a plain `router.refresh()` leaves it showing the pre-restore draft, and
  // its *next* autosave would silently write that stale draft straight back
  // over what was just restored). This waits for that reload rather than
  // triggering a fresh navigation by hand, so it is this behaviour being
  // checked, not merely that visiting the page again works.
  await page.waitForEvent("load", { timeout: 5_000 });
  await openPullQuote(page);
  await expect(page.getByLabel("Quote")).toHaveValue(v1);

  await page.goto(publicPath);
  await expect(page.getByText(v2)).toBeVisible();

  // Clean up: nothing about this page should outlive the test.
  await deletePagesTitled(title);
});
