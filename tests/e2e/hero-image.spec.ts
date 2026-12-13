import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deletePagesTitled,
  disconnect,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";
import { pngOf } from "./helpers/png";

/**
 * A photograph added to a hero in the page editor has to show on the page.
 *
 * Two things were wrong at once, and both only for an *uploaded* picture (the
 * fixtures use real `.jpg` files, so nothing caught them): the "Background
 * photograph" was a CSS `url()` on a bare base path, which is a 404, and a
 * section's own photograph on a hero that had none saved a plain string where
 * its schema wants an object, so it was dropped. This adds both through the
 * editor and checks that the browser really loaded them.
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
  await expect(page).toHaveURL(/\/admin$/);
}

test("a photograph and a background photograph added to a hero both load on the page", async ({
  page,
}, testInfo) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  const title = `E2E hero image ${scopeFor(testInfo)}`;
  await deletePagesTitled(title);
  await signIn(page, users.super);

  await page.goto("/admin/pages");
  await page.getByRole("button", { name: "New page" }).click();
  await page.getByLabel("Title").fill(title);
  await page.getByRole("button", { name: "Create the page" }).click();
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();

  const publicPath = `/${title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}`;

  await page.getByRole("button", { name: "Add section" }).click();
  await page.getByRole("button", { name: "Page hero", exact: true }).click();

  // The text-only layout still offers a Photograph, and says what the
  // background one is for.
  await expect(page.getByText("Photograph", { exact: true })).toBeVisible();
  await expect(page.getByText(/faint texture behind the whole section/)).toBeVisible();

  const pickers = page.locator('input[type="file"]');
  await expect(pickers).toHaveCount(2);
  await pickers
    .nth(0)
    .setInputFiles({ name: "hero-one.png", mimeType: "image/png", buffer: pngOf(640, 360) });
  await expect(page.getByText(/hero-one/).first()).toBeVisible({ timeout: 45_000 });
  await pickers
    .nth(1)
    .setInputFiles({ name: "hero-two.png", mimeType: "image/png", buffer: pngOf(660, 360) });
  await expect(page.getByText(/hero-two/).first()).toBeVisible({ timeout: 45_000 });

  await page.keyboard.press("Control+s");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published. Visitors see this within a few seconds.")).toBeVisible();

  await expect(async () => {
    await page.goto(publicPath);
    const photograph = page.locator("main img").first();
    await expect(photograph).toBeVisible({ timeout: 2000 });
    await expect
      .poll(() => photograph.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);

    // The background photograph is a CSS image, so ask for the URL it names.
    const background = await page
      .locator("[data-parallax-layer]")
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundImage);
    const url = /url\("?([^")]+)"?\)/.exec(background)?.[1];
    expect(url, background).toBeTruthy();
    const response = await page.request.get(url as string);
    expect(response.status()).toBe(200);
  }).toPass({ timeout: 30_000, intervals: [1000] });

  await deletePagesTitled(title);
});
