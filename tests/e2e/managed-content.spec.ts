import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deleteManagedContentLike,
  deletePagesTitled,
  disconnect,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";
import { pngOf } from "./helpers/png";

/**
 * Gallery, Videos, Clients and Company documents: each is added on its own
 * admin screen, and a page section set to "the ... screen" shows it. The
 * assertions that matter are the public ones: a stored image has to actually
 * load (`naturalWidth > 0`, the same trap `gallery-upload.spec.ts` closed), a
 * video must cost nothing until it is clicked, and something hidden or deleted
 * on the admin side must be gone from the page.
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

test("a Viewer can read the new screens but is offered nothing to change", async ({ page }) => {
  await signIn(page, users.viewer);

  await page.goto("/admin/gallery");
  await expect(page.getByRole("heading", { name: "Gallery", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "New album" })).toHaveCount(0);

  await page.goto("/admin/videos");
  await expect(page.getByRole("button", { name: "Add video" })).toHaveCount(0);

  await page.goto("/admin/clients");
  await expect(page.locator('input[type="file"][multiple]')).toHaveCount(0);

  await page.goto("/admin/company-documents");
  await expect(page.getByRole("button", { name: "Add document" })).toHaveCount(0);
});

test("what is added on the four screens shows on a page, and what is hidden or deleted does not", async ({
  page,
}, testInfo) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

  const scope = scopeFor(testInfo);
  const prefix = `E2E ${scope}`;
  const pageTitle = `${prefix} managed page`;
  await deleteManagedContentLike(prefix);
  await deletePagesTitled(pageTitle);

  await signIn(page, users.super);

  /* ── gallery ───────────────────────────────────────────────────────────── */
  await page.goto("/admin/gallery");
  await page.getByRole("button", { name: "New album" }).click();
  await page.getByLabel(/Album title/).fill(`${prefix} Album`);
  await page.getByRole("button", { name: "Create album" }).click();
  await expect(page).toHaveURL(/\/admin\/gallery\/.+/);

  await page.locator('input[type="file"][multiple]').setInputFiles([
    { name: "managed-one.png", mimeType: "image/png", buffer: pngOf(400, 300) },
    { name: "managed-two.png", mimeType: "image/png", buffer: pngOf(420, 300) },
  ]);
  await expect(page.getByText("managed one").first()).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText("managed two").first()).toBeVisible({ timeout: 45_000 });

  /* ── videos ────────────────────────────────────────────────────────────── */
  await page.goto("/admin/videos");
  await page.getByRole("button", { name: "Add video" }).click();
  await page.getByLabel(/YouTube link/).fill("not a link");
  await page.getByLabel(/^Title/).fill(`${prefix} Video`);
  await page.getByRole("dialog").getByRole("button", { name: "Add video" }).click();
  await expect(page.getByText("That is not a YouTube link.")).toBeVisible();

  await page.getByLabel(/YouTube link/).fill("https://youtu.be/dQw4w9WgXcQ");
  await page.getByRole("dialog").getByRole("button", { name: "Add video" }).click();
  await expect(page.getByText(`${prefix} Video`).first()).toBeVisible();

  /* ── clients ───────────────────────────────────────────────────────────── */
  await page.goto("/admin/clients");
  await page
    .locator('input[type="file"][multiple]')
    .setInputFiles([
      { name: `${scope}-client-logo.png`, mimeType: "image/png", buffer: pngOf(300, 120) },
    ]);
  const clientRow = page.getByRole("listitem").filter({ hasText: "client logo" }).first();
  await expect(clientRow).toBeVisible({ timeout: 45_000 });
  await clientRow.getByRole("button", { name: /^Edit/ }).click();
  await page.getByLabel(/^Name/).fill(`${prefix} Client`);
  await page.getByLabel(/^Website/).fill("https://example.com");
  await page.getByRole("dialog").getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText(`${prefix} Client`).first()).toBeVisible();

  /* ── company documents ─────────────────────────────────────────────────── */
  await page.goto("/admin/company-documents");
  await page.getByRole("button", { name: "Add document" }).click();
  await page.getByLabel(/Heading it is filed under/).fill(`${prefix} Licences`);
  await page.getByLabel(/^Title/).fill(`${prefix} Licence`);
  await page.getByLabel("Reference number").fill("RL-0000");
  await page.getByRole("dialog").getByRole("button", { name: "Add document" }).click();
  await expect(page.getByText("Add at least one page scan")).toBeVisible();

  await page
    .getByRole("dialog")
    .locator('input[type="file"][multiple]')
    .setInputFiles([
      { name: "managed-licence.png", mimeType: "image/png", buffer: pngOf(360, 480) },
    ]);
  await expect(page.getByRole("dialog").getByLabel("Alt text for page 1")).toHaveValue(
    "managed licence",
    { timeout: 45_000 },
  );
  await page.getByRole("dialog").getByRole("button", { name: "Add document" }).click();
  await expect(page.getByText(`${prefix} Licence`).first()).toBeVisible();

  /* ── a page that shows all four from the dashboard ─────────────────────── */
  await page.goto("/admin/pages");
  await page.getByRole("button", { name: "New page" }).click();
  await page.getByLabel("Title").fill(pageTitle);
  await page.getByRole("button", { name: "Create the page" }).click();
  await expect(page.getByRole("heading", { name: pageTitle, level: 1 })).toBeVisible();

  const publicPath = `/${pageTitle
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}`;

  for (const type of ["Image gallery", "Videos", "Logo wall", "Documents"]) {
    await page.getByRole("button", { name: "Add section" }).click();
    await page.getByRole("button", { name: type, exact: true }).click();
    await page.getByLabel("Where the items come from").last().selectOption("dashboard");
    if (type === "Image gallery") {
      // The album picker (D-161): only this run's album, so the page shows
      // exactly its two photographs whatever else is on the Gallery screen.
      await expect(page.getByText("Showing every album.")).toBeVisible();
      await page.getByRole("checkbox", { name: new RegExp(`^${prefix} Album`) }).check();
      await expect(page.getByText(/^Showing 1 of \d+ albums\.$/)).toBeVisible();
    }
  }

  await page.keyboard.press("Control+s");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published. Visitors see this within a few seconds.")).toBeVisible();

  await expect(async () => {
    await page.goto(publicPath);
    await expect(page.getByRole("heading", { name: `${prefix} Licences` })).toBeVisible({
      timeout: 2000,
    });
  }).toPass({ timeout: 30_000, intervals: [1000] });

  // Gallery: both images load (a bare stored path would 404 here).
  const photos = page.locator("main figure img");
  await expect(photos).toHaveCount(2);
  for (const image of await photos.all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
  }

  // Video: a poster button, and no YouTube iframe until it is clicked.
  await expect(page.getByRole("button", { name: `Play video: ${prefix} Video` })).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);

  // Client: linked to its own page on this site (D-168), not to its website.
  await expect(page.getByRole("link", { name: `${prefix} Client` })).toHaveAttribute(
    "href",
    /^\/clients\/[a-z0-9-]+$/,
  );

  // Document: grouped under its heading, with the reference number.
  await expect(page.getByText("RL-0000").first()).toBeVisible();

  /* ── hide and delete on the admin side ─────────────────────────────────── */
  await page.goto("/admin/videos");
  const videoRow = page
    .getByRole("listitem")
    .filter({ hasText: `${prefix} Video` })
    .first();
  await videoRow.getByRole("button", { name: /^Edit/ }).click();
  await page.getByLabel("Show this video on the website").uncheck();
  await page.getByRole("dialog").getByRole("button", { name: "Save video" }).click();
  await expect(page.getByText("Hidden on the site")).toBeVisible();

  await page.goto("/admin/clients");
  const clientRowAgain = page
    .getByRole("listitem")
    .filter({ hasText: `${prefix} Client` })
    .first();
  await clientRowAgain.getByRole("button", { name: /^Delete/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete it" }).click();
  await expect(page.getByText(`${prefix} Client`)).toHaveCount(0);

  await expect(async () => {
    await page.goto(publicPath);
    await expect(page.getByText(`${prefix} Licences`).first()).toBeVisible({ timeout: 2000 });
    await expect(page.getByRole("button", { name: `Play video: ${prefix} Video` })).toHaveCount(0);
    await expect(page.getByRole("link", { name: `${prefix} Client` })).toHaveCount(0);
  }).toPass({ timeout: 30_000, intervals: [1000] });

  await deleteManagedContentLike(prefix);
  await deletePagesTitled(pageTitle);
});
