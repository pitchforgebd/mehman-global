import { readFileSync } from "node:fs";
import { join } from "node:path";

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
 * Every section type, added from the editor exactly as an editor would, saved,
 * published and rendered.
 *
 * Added because a hero that could not be saved (an unused optional group
 * failed its own schema) and one whose photograph vanished were both found by
 * an owner rather than a test: the unit tests check each type's defaults
 * against its schema, but nothing had driven the editor's *form* through a
 * save. The list of types is read from the registry's own labels, so a new
 * section type is covered the day it is added.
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

function sectionLabels(): string[] {
  const source = readFileSync(join(process.cwd(), "src/sections/registry.ts"), "utf8");
  return [...source.matchAll(/^\s{4}label: "((?:[^"\\]|\\.)*)",/gm)].map((match) =>
    (match[1] ?? "").replace(/\\'/g, "'"),
  );
}

test("every section type can be added, saved, published and rendered", async ({
  page,
}, testInfo) => {
  test.skip(process.env.CONTENT_SOURCE !== "database", "requires the database content source");
  test.setTimeout(300_000);

  const labels = sectionLabels();
  expect(labels.length).toBeGreaterThanOrEqual(27);

  const title = `E2E all sections ${scopeFor(testInfo)}`;
  await deletePagesTitled(title);
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => {
    // WebKit reports a link prefetch it cancelled on navigation as a page error
    // ("…?_rsc=… due to access control checks."). That is not a page fault.
    if (/\?_rsc=.*access control checks/.test(error.message)) return;
    pageErrors.push(error.message);
  });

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

  const refused: string[] = [];
  for (const label of labels) {
    await page.getByRole("button", { name: "Add section" }).click();
    await page.getByRole("button", { name: label, exact: true }).click();
    await page.keyboard.press("Control+s");
    const outcome = await Promise.race([
      page
        .getByText("Saved", { exact: true })
        .waitFor({ timeout: 15_000 })
        .then(() => "saved"),
      page
        .locator("p.text-danger")
        .filter({ hasText: /\S/ })
        .first()
        .waitFor({ timeout: 15_000 })
        .then(() => "error"),
    ]).catch(() => "timeout");
    if (outcome !== "saved") {
      const message = await page
        .locator("p.text-danger")
        .first()
        .textContent()
        .catch(() => "");
      refused.push(`${label}: ${outcome} ${message ?? ""}`.trim());
      break;
    }
  }
  expect(refused, refused.join("\n")).toEqual([]);

  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.getByText("Published. Visitors see this within a few seconds.")).toBeVisible();

  await expect(async () => {
    const response = await page.goto(publicPath);
    expect(response?.status()).toBe(200);
    expect(await page.locator("main section").count()).toBeGreaterThanOrEqual(labels.length - 6);
  }).toPass({ timeout: 30_000, intervals: [1000] });

  expect(pageErrors).toEqual([]);
  await deletePagesTitled(title);
});
