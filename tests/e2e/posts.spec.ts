import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deletePostsTitled,
  disconnect,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";

/**
 * The blog admin — Phase 7b, docs/04 section 7.
 *
 * A post has no draft/publish split the way a page does: saving *is*
 * publishing whenever `status` is `PUBLISHED`, so what is worth proving here
 * is that one save action correctly does both halves of "save on a published
 * post = new revision + live update," that a `SCHEDULED` post whose date has
 * already passed is genuinely visible (the Stage 1 fix this phase is partly
 * for), and that restoring a revision changes the draft the editor is
 * looking at — without a manual navigation — rather than only the database
 * row underneath it.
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

async function fillBody(page: Page, text: string) {
  const editor = page.locator("#body-editor");
  await editor.click();
  // A fresh document already has one empty paragraph; select it all first so
  // repeated calls in the same test replace rather than append.
  await page.keyboard.press("Control+a");
  await page.keyboard.type(text);
}

test.describe("the posts list and categories", () => {
  test("finds a seeded category", async ({ page }) => {
    await signIn(page, users.super);
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/posts/categories");
    await expect(page.getByRole("heading", { name: "Post categories", level: 1 })).toBeVisible();
    await expect(page.getByRole("row", { name: /Corridors/ })).toBeVisible();
  });

  test("a Viewer cannot create a post", async ({ page }) => {
    await signIn(page, users.viewer);
    await expect(page).toHaveURL(/\/admin$/);

    await page.goto("/admin/posts");
    await expect(page.getByRole("button", { name: "New post" })).toHaveCount(0);
  });
});

test("saving a published post creates a revision and goes live, a SCHEDULED post whose date has passed is already visible, and restoring reverts the open editor", async ({
  page,
}, testInfo) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  const scope = scopeFor(testInfo);
  const title = `E2E post check ${scope}`;
  await deletePostsTitled(title);

  await signIn(page, users.super);
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto("/admin/posts");
  await page.getByRole("button", { name: "New post" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByRole("button", { name: "Create the post" }).click();
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();

  const postUrl = page.url();
  const publicPath = `/blog/${title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}`;

  // A category, a freshly-created tag, a body, and Published — one save.
  const v1 = `V1 body text, ${scope}`;
  await page.getByLabel("Corridors").check();
  await page.getByLabel("Add a tag").fill(`e2e-tag-${scope}`);
  await page.getByRole("button", { name: "Add" }).click();
  await expect(page.getByLabel(`e2e-tag-${scope}`)).toBeChecked();
  await fillBody(page, v1);
  await page.getByLabel("Status").selectOption("PUBLISHED");
  await page.getByRole("button", { name: "Save & publish" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await expect(async () => {
    await page.goto(publicPath);
    await expect(page.getByText(v1)).toBeVisible();
  }).toPass({ timeout: 12_000, intervals: [500] });

  // Edit it again while it stays Published: a second revision, not a
  // replacement, and the live page reflects the new text.
  await page.goto(postUrl);
  const v2 = `V2 body text, ${scope}`;
  await fillBody(page, v2);
  await page.getByRole("button", { name: "Save & publish" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await expect(async () => {
    await page.goto(publicPath);
    await expect(page.getByText(v2)).toBeVisible();
  }).toPass({ timeout: 12_000, intervals: [500] });

  // Restoring the first revision changes the open editor's own fields —
  // without a manual navigation — not only the row underneath it. And
  // because this post is currently Published, with no separate draft the
  // way a page has, the restore takes effect immediately rather than
  // waiting on a further save: that is the correction this phase made to
  // `restorePostRevision` after finding the alternative was the same D-108
  // failure shape, reachable a different way.
  await page.goto(postUrl);
  await page.locator("summary", { hasText: "Revisions" }).click();
  await page.getByRole("button", { name: "Restore" }).last().click();
  await page.getByRole("button", { name: "Restore to draft" }).click();
  await expect(
    page.getByText("Restored and live — this post is Published, so visitors see it now."),
  ).toBeVisible();
  await page.waitForEvent("load", { timeout: 5_000 });
  await expect(page.locator("#body-editor")).toContainText(v1);

  await expect(async () => {
    await page.goto(publicPath);
    await expect(page.getByText(v1)).toBeVisible();
  }).toPass({ timeout: 12_000, intervals: [500] });

  // A SCHEDULED post whose date has already passed is visible immediately —
  // the Stage 1 fix, exercised end to end rather than only at the query.
  await page.goto(postUrl);
  await page.getByLabel("Status").selectOption("SCHEDULED");
  await page.getByLabel("Publish on").fill("2020-01-01");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await expect(async () => {
    await page.goto(publicPath);
    await expect(page.getByText(v1)).toBeVisible();
  }).toPass({ timeout: 12_000, intervals: [500] });

  await deletePostsTitled(title);
});
