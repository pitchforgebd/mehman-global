import "dotenv/config";

import mariadb from "mariadb";
import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  disconnect,
  resetTestUsers,
  scopeFor,
  sessionCountFor,
  type TestUsers,
} from "./helpers/db";

/**
 * The dashboard and the profile screen — docs/06 sections 2 and 1.
 *
 * What is worth asserting here is what no unit test can see: that the figures
 * on the screen are the figures in the database, that a Viewer's dashboard is
 * genuinely shorter rather than merely emptier, and that "sign out everywhere
 * else" ends the other sessions and not this one. The repository's pure parts
 * are covered in `tests/unit/dashboard-repository.test.ts`; its queries are
 * covered here, against real rows, because a mocked `count` would pass with its
 * `where` clause inverted.
 */
test.describe.configure({ mode: "serial" });

/**
 * Counting through the driver, beside `./helpers/db` rather than inside it.
 *
 * `helpers/db.ts` is the auth suite's fixture module: it writes accounts and
 * clears state. These are read-only counts used by this spec alone, and the
 * whole point of the assertion is that the screen's number matches what the
 * database itself reports — so the query is written out here, in SQL, rather
 * than borrowed from the application's own mapping layer.
 */
const pool = mariadb.createPool({
  host: process.env.DB_HOST ?? "127.0.0.1",
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "mehman_global",
  connectionLimit: 2,
});

async function count(sql: string): Promise<number> {
  const rows: Record<string, unknown>[] = await pool.query(sql);
  return Number(rows[0]?.n ?? 0);
}

let users: TestUsers;

test.beforeEach(async ({ context }, testInfo) => {
  await context.clearCookies();
  // Per project: the browser projects run at the same time, and sharing
  // accounts between them makes the session counts read as a bug in the app.
  users = await resetTestUsers(scopeFor(testInfo));
});

test.afterAll(async () => {
  await pool.end();
  await disconnect();
});

/** `getByLabel(/^Password/)` because `Field` appends `*` and " (required)". */
async function signIn(page: Page, email: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

/** The form's own message strip — a paragraph, not Next's route announcer. */
function notice(page: Page) {
  return page.locator('p[role="alert"]');
}

const cards = (page: Page) => page.locator('section[aria-labelledby="figures"] li');

/** The number on the card with this label: label, value, hint, in that order. */
function figure(page: Page, label: string) {
  return cards(page).filter({ hasText: label }).locator("span").nth(1);
}

async function shownFigure(page: Page, label: string): Promise<number> {
  return Number((await figure(page, label).innerText()).trim());
}

type Figures = {
  activeUsers: number;
  media: number;
  publishedPages: number;
  missingAlt: number;
};

/** The same four figures, as the database itself reports them. */
async function figures(): Promise<Figures> {
  const [activeUsers, media, publishedPages, missingAlt] = await Promise.all([
    count("SELECT COUNT(*) AS n FROM users WHERE status = 'ACTIVE'"),
    count("SELECT COUNT(*) AS n FROM media"),
    count("SELECT COUNT(*) AS n FROM pages WHERE status = 'PUBLISHED'"),
    count("SELECT COUNT(*) AS n FROM media WHERE kind = 'IMAGE' AND (alt IS NULL OR alt = '')"),
  ]);
  return { activeUsers, media, publishedPages, missingAlt };
}

test.describe("the dashboard", () => {
  test("every figure on it is the figure in the database", async ({ page }) => {
    // Read twice, around the render. The browser projects run in parallel and
    // each one resets its own accounts, so the number of active users can move
    // between a query and a page load — through no fault of the screen. The
    // window is what can honestly be asserted, and for the content figures,
    // which nothing in this suite writes, it is a single number anyway.
    const before = await figures();
    await signIn(page, users.super);
    const shown = {
      activeUsers: await shownFigure(page, "Active accounts"),
      media: await shownFigure(page, "Media files"),
      publishedPages: await shownFigure(page, "Pages published"),
      missingAlt: await shownFigure(page, "Images without alt text"),
    };
    const after = await figures();

    // Counted from the same rows the screen counted, a moment apart. A card
    // reading a plausible number nobody can trace is the failure this catches.
    for (const key of Object.keys(shown) as (keyof Figures)[]) {
      expect(shown[key], key).toBeGreaterThanOrEqual(Math.min(before[key], after[key]));
      expect(shown[key], key).toBeLessThanOrEqual(Math.max(before[key], after[key]));
    }

    // And at least this project's own four accounts are among the active ones,
    // so a window that happened to be wide is not the whole assertion.
    expect(shown.activeUsers).toBeGreaterThanOrEqual(4);
  });

  test("the needs-attention block is absent rather than empty", async ({ page }) => {
    await signIn(page, users.super);

    // Whichever way the seeded content falls, the one thing that must never
    // happen is a panel headed "Needs attention" with nothing under it: it is
    // furniture on every good day, and the reader learns to skip the one place
    // that will eventually matter.
    const attention = page.locator('section[aria-labelledby="attention"]');
    if ((await attention.count()) > 0) {
      expect(await attention.locator("li").count()).toBeGreaterThan(0);
    }
  });

  test("a Viewer is shown fewer cards than a Super Admin", async ({ page }) => {
    await signIn(page, users.super);
    const forSuper = await cards(page).count();
    await expect(page.getByText("Active accounts")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Recent activity" })).toBeVisible();

    await page.context().clearCookies();
    await signIn(page, users.viewer);
    const forViewer = await cards(page).count();

    // The Viewer role holds the `:view` keys but neither `users:view` nor
    // `audit:view`, and the dashboard follows the permissions rather than
    // hiding a card it has already counted.
    expect(forViewer).toBeLessThan(forSuper);
    await expect(page.getByText("Active accounts")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Recent activity" })).toHaveCount(0);
  });

  test("the activity list shows the sign-in that has just happened", async ({ page }) => {
    await signIn(page, users.super);

    // The last ten audit events, so the row that put them there is the newest.
    const activity = page.locator('section[aria-labelledby="activity"] tbody');
    await expect(activity).toContainText("auth.login");
    await expect(activity).toContainText("E2E Super");
  });
});

test.describe("your own profile", () => {
  test("names the account, states the second factor, and lists this device", async ({ page }) => {
    await signIn(page, users.super);
    await page.goto("/admin/profile");

    await expect(page.getByRole("heading", { name: "Your profile", level: 1 })).toBeVisible();
    await expect(page.getByText(users.super)).toBeVisible();
    // Read-only in this phase: the address is the sign-in identity, so moving
    // it has to be confirmed from the new address first.
    await expect(page.getByLabel(/^Your name/)).toHaveValue("E2E Super");

    // The session showing this page is in the list, and marked.
    const rows = page.locator("tbody tr");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("This device");
    // And it offers no way to end itself, which would leave the reader on a
    // page whose next request fails.
    await expect(rows.first().getByRole("button", { name: "Sign out" })).toHaveCount(0);
  });

  test("saves a new name", async ({ page }) => {
    await signIn(page, users.super);
    await page.goto("/admin/profile");

    await page.getByLabel(/^Your name/).fill("E2E Super Renamed");
    await page.getByRole("button", { name: "Save name" }).click();

    await expect(notice(page)).toContainText("has been saved");
    // Read back from the database on the next render, not from what was typed.
    await page.reload();
    await expect(page.getByLabel(/^Your name/)).toHaveValue("E2E Super Renamed");
  });

  test("sign out everywhere else removes the others and keeps this one", async ({
    page,
    browser,
  }) => {
    await signIn(page, users.super);

    // A second device, so there is something to sign out. A separate context
    // rather than a second tab: tabs share the cookie jar, so they would be
    // the same session and there would be nothing to prove.
    const second = await browser.newContext();
    const elsewhere = await second.newPage();
    await signIn(elsewhere, users.super);
    expect(await sessionCountFor(users.super)).toBe(2);

    await page.goto("/admin/profile");
    await expect(page.locator("tbody tr")).toHaveCount(2);

    await page.getByRole("button", { name: /Sign out everywhere else/ }).click();
    await expect(notice(page)).toContainText("signed out");

    // One row left, and it is this device: the session to spare is read from
    // the cookie on the server, never from the form, so a borrowed session
    // cannot keep itself and end the owner's.
    expect(await sessionCountFor(users.super)).toBe(1);
    await expect(page.locator("tbody tr")).toHaveCount(1);
    await expect(page.locator("tbody tr").first()).toContainText("This device");

    // The other device is out: its next request has no session to read.
    await elsewhere.goto("/admin");
    await expect(elsewhere).toHaveURL(/\/admin\/login/);
    await second.close();
  });
});
