import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deletePagesTitled,
  disconnect,
  readSiteSetting,
  resetTestUsers,
  scopeFor,
  upsertSiteSetting,
} from "./helpers/db";

/**
 * What the system test of 2026-12-30 found broken for an editor doing ordinary
 * things (D-175, D-176), kept so that it stays fixed.
 */
test.describe.configure({ mode: "serial" });
test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

test.beforeEach(async ({ page }, testInfo) => {
  const users = await resetTestUsers(scopeFor(testInfo));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(users.super);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

test.afterAll(async () => {
  await disconnect();
});

async function publish(page: Page) {
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published. Visitors see this within a few seconds.")).toBeVisible();
}

async function answers(page: Page, path: string, status: number, text?: string) {
  await expect(async () => {
    const response = await page.request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(status);
    if (text) expect(await response.text()).toContain(text);
  }).toPass({ timeout: 20_000 });
}

test("publishing takes the last words typed, and an address can be changed and changed back", async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);
  const title = `E2E finding ${testInfo.project.name}`;
  const slug = `e2e-finding-${testInfo.project.name}`;
  await deletePagesTitled(title);
  try {
    await page.goto("/admin/pages");
    await page.getByRole("button", { name: "New page" }).click();
    await page.getByLabel("Title").fill(title);
    await page.getByRole("button", { name: "Create the page" }).click();
    await page.getByRole("button", { name: "Add section" }).click();
    await page.getByRole("button", { name: "Pull quote", exact: true }).click();
    // Straight to Publish: the editor's own save is three seconds away.
    await page.getByLabel("Quote").fill("Words typed a moment ago");
    await publish(page);
    await answers(page, `/${slug}`, 200, "Words typed a moment ago");

    const settings = `${page.url().split("?")[0] ?? ""}?tab=settings`;
    for (const [next, previous] of [
      [`${slug}-moved`, slug],
      [slug, `${slug}-moved`],
    ] as const) {
      await page.goto(settings);
      await page.getByLabel("Address").fill(next);
      await page.getByRole("button", { name: "Save settings" }).click();
      await expect(page.getByText("Settings saved.")).toBeVisible();
      await answers(page, `/${next}`, 200, "Words typed a moment ago");
      await answers(page, `/${previous}`, 301);
    }

    await page.goto(settings);
    await page.getByLabel("Include in the sitemap").uncheck();
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.")).toBeVisible();
    await expect(async () => {
      expect(await (await page.request.get("/sitemap.xml")).text()).not.toContain(`/${slug}<`);
    }).toPass({ timeout: 20_000 });
  } finally {
    await deletePagesTitled(title);
  }
});

test("saving one setting after another keeps both", async ({ page }) => {
  const before = await readSiteSetting("general");
  try {
    await page.goto("/admin/settings/general");
    await page.locator('[name="siteName"]').fill("E2E Site Name");
    await page.getByRole("button", { name: /^Save/ }).click();
    await expect(page.getByText(/saved/i).first()).toBeVisible();
    await expect(page.locator('[name="siteName"]')).toHaveValue("E2E Site Name");
    await page.locator('[name="tagline"]').fill("E2E tagline");
    await page.getByRole("button", { name: /^Save/ }).click();
    await expect
      .poll(async () => (await readSiteSetting("general"))?.["tagline"])
      .toBe("E2E tagline");
    expect((await readSiteSetting("general"))?.["siteName"]).toBe("E2E Site Name");
  } finally {
    if (before) await upsertSiteSetting("general", before);
  }
});
