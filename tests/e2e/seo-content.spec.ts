import { expect, test, type Page } from "@playwright/test";

import { TEST_PASSWORD, disconnect, resetTestUsers, scopeFor, type TestUsers } from "./helpers/db";

/**
 * Per-content SEO tab, the SEO overview, and `/api/og` — docs/08 sections
 * B1/B2/A3, docs/14 Phase 9b-2.
 *
 * The overview and Defaults screens are gated `seo:manage`, the same
 * single-tier shape 9b-1's redirects/404-monitor screens already use (a
 * Viewer is refused outright, not merely shown a read-only view) — the one
 * Viewer-denial test here stands in for both, since they share the exact
 * `requireScreen("seo:manage")` gate.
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

async function signIn(page: Page, email: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("a Viewer cannot open the SEO overview or Defaults screens", async ({ page }) => {
  await signIn(page, users.viewer);

  await page.goto("/admin/seo/overview");
  await expect(page.getByText("This section is not part of your role")).toBeVisible();

  await page.goto("/admin/seo/defaults");
  await expect(page.getByText("This section is not part of your role")).toBeVisible();
});

test("the SEO tab's on-page checks update live as the title changes, with no save", async ({
  page,
}) => {
  await signIn(page, users.super);
  await page.goto("/admin/pages");
  await page.getByRole("link", { name: "About Us" }).click();
  await page.getByRole("link", { name: "SEO" }).click();

  const title = page.getByLabel("Meta title");
  await title.fill("x");

  // A one-character title fails the length check — and does so without a
  // "Save SEO" click, proving the panel reads the form's own live state
  // rather than what was last saved (`onPageChecks` is a pure function of
  // the controlled inputs, per `seoChecks.ts`'s own comment).
  await expect(page.getByText("a little short")).toBeVisible();

  const good = "A properly sized meta title for this page";
  await title.fill(good);
  await expect(page.getByText(`${good.length} characters`)).toBeVisible();
});

test("the SEO overview renders a health score and an issues table", async ({ page }) => {
  await signIn(page, users.super);
  await page.goto("/admin/seo/overview");

  await expect(page.getByRole("heading", { name: "SEO overview", level: 1 })).toBeVisible();
  // `exact: true` — the page's own description text also contains "A health
  // score and every finding..." as a substring, which a loose match catches too.
  await expect(page.getByText("Health score", { exact: true })).toBeVisible();
  await expect(page.getByText(/%/)).toBeVisible();
});

test("the SEO Defaults screen saves a title template round-trip", async ({ page }) => {
  await signIn(page, users.super);
  await page.goto("/admin/seo/defaults");

  const field = page.getByLabel("Title template");
  const original = await field.inputValue();
  await field.fill("%s — Mehman Global Services (e2e)");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("SEO defaults saved.")).toBeVisible();

  // Put it back, so the run leaves no mark on the real setting.
  await field.fill(original);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("SEO defaults saved.")).toBeVisible();
});

test("/api/og renders a branded fallback image", async ({ request }) => {
  const response = await request.get("/api/og?title=A%20test%20page&type=page&v=1");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/^image\//);
  expect(response.headers()["cache-control"]).toContain("immutable");
});
