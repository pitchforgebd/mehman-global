import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  disconnect,
  resetTestUsers,
  scopeFor,
  sessionCountFor,
  userByEmail,
  type TestUsers,
} from "./helpers/db";

/**
 * Users and roles — docs/06 section 3, docs/14 Phase 6 acceptance.
 *
 * What is worth asserting through a browser is the part that cannot be checked
 * anywhere else: that the screen is closed to somebody without the permission,
 * that a suspension really ends the sessions (a claim about rows, not about a
 * message), and that the filters live in the URL so a filtered list can be
 * sent to a colleague. The rules themselves are unit tested in
 * `tests/unit/users-service.test.ts`, which also asserts the thing a browser
 * cannot see — that a refused action never reached the service.
 *
 * Conventions are the auth suite's, deliberately identical: serial, accounts
 * reset per Playwright project, and the form's own notice located as
 * `p[role="alert"]`.
 */
test.describe.configure({ mode: "serial" });

let users: TestUsers;

test.beforeEach(async ({ context }, testInfo) => {
  await context.clearCookies();
  // Per project, for the reason written up in `helpers/db.ts`: the browser
  // projects run at the same time and shared accounts made the session counts
  // read as a bug in the application.
  users = await resetTestUsers(scopeFor(testInfo));
});

test.afterAll(async () => {
  await disconnect();
});

/**
 * The form's own message strip.
 *
 * Not `getByRole("alert")`: Next renders its route announcer as
 * `<div role="alert">`, so that matches two elements and fails strict mode.
 */
function notice(page: Page) {
  return page.locator('p[role="alert"]');
}

/**
 * `getByLabel(/^Password/)`, not an exact string: `Field` appends a `*` and a
 * screen-reader-only " (required)", so the accessible name is
 * "Password* (required)".
 */
async function signIn(page: Page, email: string, password = TEST_PASSWORD) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

/** The table row for one account, found by the address in it. */
function rowFor(page: Page, email: string) {
  return page.getByRole("row").filter({ hasText: email });
}

test.describe("who can open the screens", () => {
  test("a Viewer is turned away from both, even by typing the URL", async ({ page }) => {
    await signIn(page, users.viewer);
    await expect(page).toHaveURL(/\/admin$/);

    // The Viewer role holds the `:view` keys and neither `users:view` nor
    // `roles:manage`. The sidebar hides both links, and that is a convenience
    // — this is the boundary: the page itself calls `requirePermission`.
    // The status stays 200, and that is a known limit rather than an
    // oversight: the admin shell is an async layout, so the response has begun
    // streaming before the page's permission check runs and nothing can change
    // the status afterwards — the same constraint D-092 records for
    // `notFound()`. What is asserted is the thing that matters, which is that
    // the screen was not rendered.
    for (const path of ["/admin/users", "/admin/roles"]) {
      await page.goto(path);
      await expect(
        page.getByText("This section is not part of your role"),
        `${path} must not render for a Viewer`,
      ).toBeVisible();
      await expect(page.getByRole("table")).toHaveCount(0);
    }
  });

  test("a Super Admin sees the accounts and the invite button", async ({ page }, testInfo) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);

    // Filtered to this spec's own scope, not the unfiltered first page.
    // Every file and project that has ever run this suite leaves its four
    // accounts behind (`resetTestUsers` resets them, it does not delete
    // them), and the list is 25 rows a page — comfortably enough for one
    // scope, not for the dozens that accumulate across every file, every
    // project and every day this suite has been run. The scope string is a
    // substring of nothing else, so filtering by it finds exactly these two
    // rows regardless of how many other scopes' accounts exist.
    await page.goto(`/admin/users?q=${encodeURIComponent(scopeFor(testInfo))}`);

    await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
    await expect(rowFor(page, users.super)).toBeVisible();
    await expect(rowFor(page, users.viewer)).toBeVisible();
    // Their own row says so, because the menu on it offers less than the rest.
    await expect(rowFor(page, users.super)).toContainText("you");
    await expect(page.getByRole("button", { name: "Invite someone" })).toBeVisible();
  });
});

test.describe("the list", () => {
  test("the filters go in the URL, so a filtered list can be sent to somebody", async ({
    page,
  }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/users");

    // By address: earlier runs under other names leave their own "E2E Viewer".
    await page.getByLabel("Search").fill(users.viewer);
    await page.getByRole("button", { name: "Filter" }).click();

    await expect(page).toHaveURL(/\/admin\/users\?.*q=e2e-viewer/);
    await expect(rowFor(page, users.viewer)).toBeVisible();
    await expect(rowFor(page, users.super)).toHaveCount(0);

    // And the URL on its own is the view, with no JavaScript involved in
    // filtering (docs/06 section 4).
    await page.goto("/admin/users?status=SUSPENDED");
    await expect(page.getByText("No account matches that")).toBeVisible();
  });

  test("an address that already has an account cannot be invited again", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/users");

    await page.getByRole("button", { name: "Invite someone" }).click();
    await page.getByLabel("Their name").fill("Another Viewer");
    await page.getByLabel("Their email").fill(users.viewer);
    await page.getByRole("button", { name: "Send the invitation" }).click();

    // Refused before anything is sent, and said under the field as well as in
    // the strip. A real invitation is not sent here on purpose: it would leave
    // a token row behind that `resetTestUsers` does not clear.
    await expect(notice(page)).toContainText("already an account");
  });
});

test.describe("suspending an account", () => {
  test("ends every session it had and says so in the row", async ({ page, browser }) => {
    // A session that exists before the suspension, so the revocation is
    // observable rather than asserted on a message.
    const theirs = await browser.newContext();
    const theirPage = await theirs.newPage();
    await signIn(theirPage, users.locked);
    await expect(theirPage).toHaveURL(/\/admin$/);
    expect(await sessionCountFor(users.locked)).toBe(1);

    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto(`/admin/users?q=${encodeURIComponent(users.locked)}`);

    const row = rowFor(page, users.locked);
    await row.locator("summary").click();
    await page.getByRole("button", { name: "Suspend this account" }).click();
    await page.getByRole("button", { name: "Suspend the account" }).click();

    // The toast is the action's answer; the row behind it is re-rendered by
    // Next after the action. Reloaded rather than trusting that refresh, so
    // what is asserted is the database and not the client router.
    await expect(page.getByText(/is suspended/)).toBeVisible();
    expect(await sessionCountFor(users.locked)).toBe(0);

    await page.reload();
    await expect(rowFor(page, users.locked)).toContainText("Suspended");

    // And the account cannot get back in while it is suspended.
    await theirs.clearCookies();
    await signIn(theirPage, users.locked);
    await expect(notice(theirPage)).toContainText("suspended");
    await theirs.close();
  });

  test("but not your own, and the menu says why", async ({ page }, testInfo) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    // Scoped, not the bare list: every "E2E Super" row across every file and
    // project sorts to the same name, and with more than a page of them only
    // a few win the tiebreak for page one. Whether this scope's row is one of
    // them is not something this test should depend on.
    await page.goto(`/admin/users?q=${encodeURIComponent(scopeFor(testInfo))}`);

    const mine = rowFor(page, users.super);
    await mine.locator("summary").click();

    // `removalProblem`'s own sentence, rendered under a greyed item: the reason
    // shown is the reason the action would have given.
    await expect(mine.getByRole("button", { name: "Suspend this account" })).toBeDisabled();
    await expect(mine).toContainText("cannot suspend or delete your own account");
  });

  test("reactivating clears a lockout at the same time", async ({ page }) => {
    // Lock the account the way a person would: five wrong passwords.
    //
    // Each attempt is waited out to its own notice rather than fired in a tight
    // loop. The form posts through `useActionState`, which is a client-side
    // fetch rather than a full navigation, so `.click()` resolves once the
    // click is dispatched and not once the server has answered. Looping
    // straight into the next `signIn()` — which calls `page.goto()` — can
    // navigate away while the previous request is still in flight, and the
    // assertion below then reads the account before all five writes have
    // landed. It is exactly the race `auth.spec.ts`'s lockout test already
    // guards against by waiting on the notice after every attempt.
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      await signIn(page, users.locked, `wrong attempt ${attempt}`);
      await expect(notice(page)).toBeVisible();
    }
    const locked = await userByEmail(users.locked);
    expect(locked?.lockedUntil).not.toBeNull();

    await page.context().clearCookies();
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto(`/admin/users?q=${encodeURIComponent(users.locked)}`);

    const row = rowFor(page, users.locked);
    await row.locator("summary").click();
    await page.getByRole("button", { name: "Suspend this account" }).click();
    await page.getByRole("button", { name: "Suspend the account" }).click();
    await expect(page.getByText(/is suspended/)).toBeVisible();

    await page.reload();
    const suspended = rowFor(page, users.locked);
    await suspended.locator("summary").click();
    await page.getByRole("button", { name: "Reactivate this account" }).click();
    await page.getByRole("button", { name: "Reactivate the account" }).click();
    await expect(page.getByText(/is active again/)).toBeVisible();

    // An account suspended while locked out would otherwise come back still
    // locked, and nobody looking at the row could see why signing in fails.
    const after = await userByEmail(users.locked);
    expect(after?.lockedUntil).toBeNull();
    expect(after?.failedLoginCount).toBe(0);
  });
});

test.describe("the permission matrix", () => {
  /**
   * Nothing here saves.
   *
   * The roles table is seeded once and shared by every spec and both browser
   * projects — the sidebar a Viewer sees in `admin-shell.spec.ts` is the
   * Viewer role's permissions. A test that edited a role would change what the
   * next test is asserting, and `resetTestUsers` resets accounts, not roles.
   * So these check the form's own rules, and the service's are unit tested.
   */
  test("Super Admin is read-only, and says so", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/roles");

    await page.getByRole("link", { name: /Super Admin/ }).click();

    await expect(page.getByText(/cannot be changed/)).toBeVisible();
    // Every box, not only the first: a read-only form with one live checkbox
    // is worse than none.
    const boxes = page.locator('input[type="checkbox"]');
    const count = await boxes.count();
    expect(count).toBeGreaterThan(30);
    for (let index = 0; index < count; index += 1) {
      await expect(boxes.nth(index)).toBeDisabled();
    }
    await expect(page.getByRole("button", { name: /^Save / })).toHaveCount(0);
  });

  test("select all in a module ticks that module, and save waits for a change", async ({
    page,
  }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);
    await page.goto("/admin/roles");

    await page.getByRole("link", { name: /Editor/ }).click();

    // Nothing has changed yet, so there is nothing to save.
    const save = page.getByRole("button", { name: /^Save Editor/ });
    await expect(save).toBeDisabled();

    const posts = page.locator("fieldset").filter({ hasText: "Blog posts" }).first();
    // The module's own box is the first input in its fieldset. Located by
    // position rather than by label because the label carries the count as
    // well — "Blog posts 2/5" — so the accessible name moves with the state
    // being asserted.
    await posts.locator('input[type="checkbox"]').first().check();

    const boxes = posts.locator('input[name="permissions"]');
    const count = await boxes.count();
    for (let index = 0; index < count; index += 1) {
      await expect(boxes.nth(index)).toBeChecked();
    }
    await expect(save).toBeEnabled();

    // Left unsaved on purpose — see the note on this block.
    await page.goto("/admin/roles");
  });
});
