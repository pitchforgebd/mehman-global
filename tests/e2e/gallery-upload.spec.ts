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
 * D-154: several images dropped into a gallery at once become rows, survive a
 * save and a publish, and — the part that was broken for every raster upload
 * until this phase — actually load on the public page. A stored image is an
 * extensionless base path; a bare `<img src>` on it 404s, so the assertion is
 * `naturalWidth > 0`, not "an img exists".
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
  await expect(page).toHaveURL(/\/admin$/);
}

test("several images dropped into a gallery become rows and load on the public page", async ({
  page,
}, testInfo) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  const title = `E2E gallery upload ${scopeFor(testInfo)}`;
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
  await page.getByRole("button", { name: "Image gallery" }).click();
  // A new gallery starts on the Gallery screen (D-159); this checks the
  // typed-in list, which is what the multi-drop control fills.
  await page.getByLabel("Where the items come from").last().selectOption("manual");

  await expect(page.getByText("Drop several images here")).toBeVisible();
  await expect(page.getByPlaceholder(/Search media/)).toHaveCount(0);

  await page.locator('input[type="file"][multiple]').setInputFiles([
    { name: "gallery-test-one.png", mimeType: "image/png", buffer: pngOf(400, 300) },
    { name: "gallery-test-two.png", mimeType: "image/png", buffer: pngOf(420, 300) },
    { name: "gallery-test-three.png", mimeType: "image/png", buffer: pngOf(440, 300) },
  ]);

  for (const stem of ["gallery-test-one", "gallery-test-two", "gallery-test-three"]) {
    await expect(page.getByText(new RegExp(stem)).first()).toBeVisible({ timeout: 45_000 });
  }

  await page.keyboard.press("Control+s");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published. Visitors see this within a few seconds.")).toBeVisible();

  await expect(async () => {
    await page.goto(publicPath);
    const images = page.locator("main figure img");
    await expect(images.first()).toBeVisible({ timeout: 2000 });
    expect(await images.count()).toBeGreaterThanOrEqual(3);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect
        .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    }
  }).toPass({ timeout: 30_000, intervals: [1000] });
});
