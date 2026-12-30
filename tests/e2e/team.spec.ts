import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deletePagesTitled,
  deleteSiteModulesLike,
  deleteTeamHeading,
  disconnect,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";
import { pngOf } from "./helpers/png";

/**
 * The Team screen and section (D-173), end to end: people added in the
 * dashboard reach a page's Team carousel and `/team`, the heading set once
 * renames both, and hiding someone takes them off both.
 *
 * In order in one worker: the team and its heading are the same for every
 * visitor of this database.
 */
test.describe.configure({ mode: "default" });
test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");

let users: TestUsers;
let prefix = "";

test.beforeEach(async ({ context, page }, testInfo) => {
  await context.clearCookies();
  const scope = scopeFor(testInfo);
  prefix = `E2E ${scope}`;
  users = await resetTestUsers(scope);
  await deleteSiteModulesLike(prefix);
  await deletePagesTitled(prefix);
  await page.setViewportSize({ width: 1280, height: 900 });
});

test.afterEach(async () => {
  await deleteSiteModulesLike(prefix);
  await deletePagesTitled(prefix);
  await deleteTeamHeading();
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

/** A save reaches the website within a few seconds, not at once. */
async function openWith(page: Page, path: string, seen: Locator) {
  await expect(async () => {
    await page.goto(path);
    await expect(seen).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

async function addPerson(page: Page, name: string, designation: string, photo: boolean) {
  await page.getByRole("button", { name: "Add person" }).click();
  const dialog = page.getByRole("dialog");
  if (photo) {
    await dialog
      .locator('input[type="file"]')
      .first()
      .setInputFiles({ name: "person.png", mimeType: "image/png", buffer: pngOf(800, 1000) });
    await expect(dialog.getByText("person.png")).toBeVisible({ timeout: 45_000 });
  }
  await dialog.getByLabel(/^Name/).fill(name);
  await dialog.getByLabel(/^Designation/).fill(designation);
  await dialog.getByRole("button", { name: "Add person" }).click();
  await expect(page.getByRole("button", { name: `Edit ${name}` })).toBeVisible();
}

test("people added on the Team screen reach the carousel and /team, and leave when hidden", async ({
  page,
}) => {
  test.setTimeout(180_000);
  const first = `${prefix} Nusrat Jahan`;
  const second = `${prefix} Kamal Hossain`;
  const title = `${prefix} Our people`;
  const pageTitle = `${prefix} Team page`;

  await signIn(page, users.super);
  await page.goto("/admin/team");
  await expect(page.getByRole("heading", { name: "Team", level: 1 })).toBeVisible();

  // One heading for both places.
  await page.getByLabel(/^Title/).fill(title);
  await page.getByLabel("Small label").fill("People");
  await page.getByRole("button", { name: "Save heading" }).click();
  await expect(page.getByText("Section heading saved.")).toBeVisible();

  await addPerson(page, first, "Recruitment Coordinator", true);
  await addPerson(page, second, "Documentation Officer", false);

  // A page with the Team section, made in the page editor.
  await page.goto("/admin/pages");
  await page.getByRole("button", { name: "New page" }).click();
  await page.getByLabel("Title").fill(pageTitle);
  await page.getByRole("button", { name: "Create the page" }).click();
  await expect(page.getByRole("heading", { name: pageTitle, level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Add section" }).click();
  await page.getByRole("button", { name: "Team", exact: true }).click();
  await page.keyboard.press("Control+s");
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published. Visitors see this within a few seconds.")).toBeVisible();

  const publicPath = `/${pageTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")}`;
  const carousel = page.getByRole("list", { name: title });
  await openWith(page, publicPath, carousel);
  await expect(page.getByRole("heading", { name: title, level: 2 })).toBeVisible();
  await expect(carousel.getByRole("heading", { name: first })).toBeVisible();
  await expect(carousel.getByText("Documentation Officer")).toBeVisible();
  const photo = carousel.getByRole("img", { name: first });
  await expect
    .poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);

  // The arrows work from the keyboard.
  await page.getByRole("button", { name: "Next" }).focus();
  await page.keyboard.press("Enter");

  // "View all team" leads to everyone, under the same heading.
  await page.getByRole("link", { name: "View all team" }).click();
  await expect(page).toHaveURL(/\/team$/);
  await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: second })).toBeVisible();

  // Hidden: off both.
  await page.goto("/admin/team");
  await page.getByRole("button", { name: `Edit ${second}` }).click();
  await page.getByRole("dialog").getByLabel("Show on the website").uncheck();
  await page.getByRole("dialog").getByRole("button", { name: "Save person" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();
  await expect(async () => {
    await page.goto("/team");
    await expect(page.getByRole("heading", { name: first })).toBeVisible({ timeout: 1_000 });
    await expect(page.getByRole("heading", { name: second })).toHaveCount(0);
  }).toPass({ timeout: 20_000 });
  await page.goto(publicPath);
  await expect(page.getByRole("heading", { name: second })).toHaveCount(0);
});

test("a viewer sees the Team screen but cannot change it", async ({ page }) => {
  await signIn(page, users.viewer);
  await page.goto("/admin/team");
  await expect(page.getByRole("heading", { name: "Team", level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add person" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Save heading" })).toHaveCount(0);
  await expect(page.getByLabel(/^Title/)).toBeDisabled();
});
