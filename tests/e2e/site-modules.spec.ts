import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deleteCandidatesFrom,
  deleteSiteModulesLike,
  disconnect,
  preferredCountryOf,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";
import { answerCaptcha } from "./helpers/forms";
import { pngOf } from "./helpers/png";

/**
 * The D-168 screens, end to end: what is added in the dashboard reaches the
 * website with no code change, and what is hidden or deleted leaves it.
 *
 * In order in one worker, and each test clears its own rows: a hero slide or a country changes
 * the home page for every visitor of this database.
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
  await page.setViewportSize({ width: 1280, height: 900 });
});

test.afterEach(async () => {
  await deleteSiteModulesLike(prefix);
});

test.afterAll(async () => {
  await disconnect();
});

async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(users.super);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

const slugOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * Load `path` until `seen` is on it. A save reaches the website within five
 * seconds (`MEMO_MS` in the version cache and in the proxy), not at once.
 */
async function openWith(page: Page, path: string, seen: Locator) {
  await expect(async () => {
    await page.goto(path);
    await expect(seen).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
}

async function upload(dialog: Locator, nth: number, name: string, width: number, height: number) {
  await dialog
    .locator('input[type="file"]')
    .nth(nth)
    .setInputFiles({ name, mimeType: "image/png", buffer: pngOf(width, height) });
  await expect(dialog.getByText(name)).toBeVisible({ timeout: 45_000 });
}

async function deleteRow(page: Page, name: string) {
  await page.getByRole("button", { name: `Delete ${name}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete it" }).click();
  await expect(page.getByRole("button", { name: `Delete ${name}` })).toHaveCount(0);
}

async function addOffering(page: Page, noun: string, title: string, home = true) {
  await page.getByRole("button", { name: `Add ${noun}` }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^Title/).fill(title);
  await dialog.getByLabel(/^Short description/).fill(`About ${title}`);
  if (home) await dialog.getByLabel(/Show on the home page/).check();
  await dialog.getByRole("button", { name: `Add ${noun}` }).click();
  await expect(page.getByRole("button", { name: `Edit ${title}` })).toBeVisible();
}

for (const kind of [
  { screen: "/admin/job-categories", noun: "category", path: "/job-categories" },
  { screen: "/admin/employer-solutions", noun: "solution", path: "/for-employers" },
]) {
  test(`${kind.noun}: add, edit, reorder, search, hide and delete`, async ({ page }) => {
    test.setTimeout(120_000);
    const first = `${prefix} Alpha`;
    const second = `${prefix} Beta`;
    const address = `${kind.path}/${slugOf(first)}`;

    await signIn(page);
    await page.goto(kind.screen);
    await addOffering(page, kind.noun, first);
    await addOffering(page, kind.noun, second);

    // The same address twice is refused on the field, and nothing is saved.
    await page.getByRole("button", { name: `Edit ${second}` }).click();
    await page
      .getByRole("dialog")
      .getByLabel(/^Address/)
      .fill(slugOf(first));
    await page
      .getByRole("dialog")
      .getByRole("button", { name: `Save ${kind.noun}` })
      .click();
    await expect(page.getByText(/already uses that address/).first()).toBeVisible();
    await page.keyboard.press("Escape");

    // A picture and a long description, through the real uploader and editor.
    await page.getByRole("button", { name: `Edit ${first}` }).click();
    const dialog = page.getByRole("dialog");
    await upload(dialog, 0, "card.png", 600, 400);
    await dialog.getByLabel(/Picture description/).fill("A tested crew");
    await dialog.locator(".ProseMirror").fill("What the work involves");
    await dialog.getByRole("button", { name: `Save ${kind.noun}` }).click();
    await expect(page.getByText("Saved.")).toBeVisible();

    await openWith(page, address, page.getByRole("heading", { level: 1, name: first }));
    await expect(page.getByText("What the work involves")).toBeVisible();
    const picture = page.getByRole("img", { name: "A tested crew" });
    await expect
      .poll(() => picture.evaluate((node: HTMLImageElement) => node.naturalWidth))
      .toBeGreaterThan(0);
    await expect(page.getByRole("link", { name: new RegExp(second) })).toBeVisible();

    await openWith(page, "/", page.locator(`main a[href="${address}"]`));

    // Keyboard reordering, then the public list follows.
    await page.goto(kind.screen);
    const handle = page
      .getByRole("listitem")
      .filter({ hasText: second })
      .getByRole("button", { name: "Reorder" });
    await handle.focus();
    await page.keyboard.press("Space");
    await page.waitForTimeout(300);
    await page.keyboard.press("ArrowUp");
    await page.waitForTimeout(300);
    await page.keyboard.press("Space");
    await expect(page.locator("main li").first()).toContainText(second);
    await expect
      .poll(async () => {
        await page.goto(kind.path);
        const titles = await page.locator("main li h3").allTextContents();
        return titles.indexOf(second) < titles.indexOf(first);
      })
      .toBe(true);

    await page.goto(kind.screen);
    await page.getByLabel("Search this list").fill("beta");
    await expect(page.getByRole("button", { name: `Edit ${first}` })).toHaveCount(0);
    await expect(page.getByRole("button", { name: `Edit ${second}` })).toBeVisible();
    await page.getByLabel("Search this list").fill("");

    await page.getByRole("button", { name: `Edit ${first}` }).click();
    await dialog.getByLabel(/on the website/).uncheck();
    await dialog.getByRole("button", { name: `Save ${kind.noun}` }).click();
    await expect(page.getByText("Hidden on the site")).toBeVisible();
    // The proxy remembers known addresses for five seconds.
    await expect
      .poll(async () => (await page.request.get(address)).status(), { timeout: 15_000 })
      .toBe(404);

    await deleteRow(page, second);
    await expect
      .poll(async () => (await page.request.get(`${kind.path}/${slugOf(second)}`)).status(), {
        timeout: 15_000,
      })
      .toBe(404);
    expect((await page.request.get(kind.path)).status()).toBe(200);
  });
}

test("a country opens the CV form with itself chosen, and the choice is saved", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const active = `${prefix} Oman`;
  const more = `${prefix} Malta`;
  const email = `e2e-country-${Date.now()}@example.com`;

  await signIn(page);
  await page.goto("/admin/countries");
  for (const [name, group] of [
    [active, "ACTIVE"],
    [more, "MORE"],
  ] as const) {
    await page.getByRole("button", { name: "Add country" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/^Country/).fill(name);
    await dialog.getByLabel(/^Two-letter code/).fill(group === "ACTIVE" ? "OM" : "MT");
    await dialog.getByLabel(/^Where it appears/).selectOption(group);
    if (group === "ACTIVE") {
      await dialog.getByLabel(/^Cities/).fill("Muscat, Sohar");
      await dialog.getByLabel(/^Type of work/).fill("Mechanical trades");
    }
    await dialog.getByRole("button", { name: "Add country" }).click();
    await expect(page.getByRole("button", { name: `Edit ${name}` })).toBeVisible();
  }

  for (const path of ["/overseas-recruitment", "/"]) {
    await openWith(page, path, page.getByRole("link", { name: active }));
    await expect(page.getByRole("link", { name: more })).toBeHidden();
    await page.getByText(/^View all \d+ countries$/).click();
    await expect(page.getByRole("link", { name: more })).toBeVisible();
  }

  try {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${Date.now()}` });
    await page.getByRole("link", { name: active }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Muscat, Sohar")).toBeVisible();
    await expect(dialog.getByText("Mechanical trades")).toBeVisible();
    await expect(dialog.getByLabel(/^Preferred country/)).toHaveValue(active);

    await dialog.getByLabel(/Full name/).fill("Jahanara Begum");
    await dialog.getByLabel(/^Phone/).fill("+880 1700 000000");
    await dialog.getByLabel(/^Email/).fill(email);
    await dialog.getByLabel(/^Position/).selectOption("Plumbing");
    await dialog.getByLabel(/Your CV/).setInputFiles({
      name: "cv.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\nnot a real document, but real bytes"),
    });
    await answerCaptcha(dialog);
    await dialog.getByRole("checkbox").check();
    await dialog.getByRole("button", { name: "Submit CV" }).click();
    await expect(page.getByText("Thank you — this has been sent")).toBeVisible();
    expect(await preferredCountryOf(email)).toBe(active);
  } finally {
    await deleteCandidatesFrom(email);
  }

  // Opened from anywhere else, no country is chosen.
  await page.goto("about:blank");
  await page.goto("/#submit-cv");
  await expect(page.getByRole("dialog").getByLabel(/^Preferred country/)).toHaveValue("");
});

test("a hero slide replaces the typed ones, and leaving takes it away", async ({ page }) => {
  test.setTimeout(90_000);
  const title = `${prefix} Slide`;
  await signIn(page);
  await page.goto("/admin/hero-slides");
  await page.getByRole("button", { name: "Add slide" }).click();
  const dialog = page.getByRole("dialog");

  await dialog.getByLabel(/^Picture description/).fill("A crew at work");
  await dialog.getByLabel(/^Title/).fill(title);
  await dialog.getByLabel(/^Text/).fill("Words over the picture");
  await dialog.getByRole("button", { name: "Add a button" }).click();
  // The browser cannot require a picture, so the server's answer has to show.
  await dialog.getByRole("button", { name: "Add slide" }).click();
  await expect(dialog.getByText("Choose a picture").first()).toBeVisible();
  await upload(dialog, 0, "slide.png", 1200, 600);
  await dialog.getByRole("button", { name: "Add slide" }).click();
  await expect(page.getByRole("button", { name: `Edit ${title}` })).toBeVisible();

  await openWith(page, "/", page.getByRole("heading", { level: 1, name: title }));
  await page.locator("[data-hero]").getByRole("link", { name: "Submit your CV" }).click();
  await expect(page.getByRole("dialog", { name: "Submit your CV" })).toBeVisible();

  await page.goto("/admin/hero-slides");
  await deleteRow(page, title);
  await expect(async () => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1, name: title })).toHaveCount(0);
  }).toPass({ timeout: 20_000 });
});

test("the welcome popup opens on arrival and refresh only, and obeys its switch and dates", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const name = `${prefix} Popup`;
  const alt = "Looking for work abroad";
  const popup = page.getByRole("dialog", { name: alt });

  await signIn(page);
  await page.goto("/admin/welcome-popup");
  await page.getByRole("button", { name: "Add popup" }).click();
  const form = page.getByRole("dialog");
  await form.getByLabel(/^Name/).fill(name);
  await upload(form, 0, "wide.png", 1600, 960);
  await upload(form, 1, "tall.png", 960, 1200);
  await form.getByLabel(/^What the picture says/).fill(alt);
  await form.getByLabel(/^Link/).fill("/candidate-cv-form");
  await form.getByRole("button", { name: "Add popup" }).click();
  await expect(page.getByRole("button", { name: `Edit ${name}` })).toBeVisible();

  const printed = async () => (await (await page.request.get("/")).text()).includes(alt);
  await expect.poll(printed, { timeout: 15_000 }).toBe(true);

  // Arrive: a fresh tab has no referrer.
  await page.goto("about:blank");
  await page.goto("/");
  await expect(popup).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();

  await page.reload();
  await expect(popup).toBeVisible();
  await popup.getByRole("button", { name: "Close" }).click();
  await expect(popup).toBeHidden();

  // Away and back inside the site.
  await page.getByRole("contentinfo").getByRole("link", { name: "About Us" }).first().click();
  await expect(page).toHaveURL(/about-us/);
  await page.getByRole("banner").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForTimeout(1200);
  await expect(popup).toBeHidden();

  // Landing elsewhere, then going to Home, is not arriving at Home.
  await page.goto("about:blank");
  await page.goto("/about-us");
  await page.getByRole("banner").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForTimeout(1200);
  await expect(popup).toBeHidden();

  // The phone picture, whole on the screen, and a click outside closes it.
  await page.setViewportSize({ width: 375, height: 740 });
  await page.reload();
  await expect(popup).toBeVisible();
  const box = await popup.boundingBox();
  expect(box!.width).toBeLessThanOrEqual(375);
  expect(box!.height).toBeLessThanOrEqual(740);
  expect(box!.height).toBeGreaterThan(box!.width);
  await page.mouse.click(4, 4);
  await expect(popup).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 900 });

  const edit = async (change: (dialog: Locator) => Promise<void>) => {
    await page.goto("/admin/welcome-popup");
    await page.getByRole("button", { name: `Edit ${name}` }).click();
    await change(page.getByRole("dialog"));
    await page.getByRole("dialog").getByRole("button", { name: "Save popup" }).click();
    await expect(page.getByText("Popup saved.")).toBeVisible();
  };
  await edit((dialog) => dialog.getByLabel(/^Show from/).fill("2099-01-01T00:00"));
  await expect.poll(printed, { timeout: 15_000 }).toBe(false);
  await edit(async (dialog) => {
    await dialog.getByLabel(/^Show from/).fill("2020-01-01T00:00");
    await dialog.getByLabel(/^Show until/).fill("2021-01-01T00:00");
  });
  await expect.poll(printed, { timeout: 15_000 }).toBe(false);
  await edit((dialog) => dialog.getByLabel(/^Show until/).fill("2099-01-01T00:00"));
  await expect.poll(printed, { timeout: 15_000 }).toBe(true);
  await edit((dialog) => dialog.getByLabel(/popup is on/).uncheck());
  await expect.poll(printed, { timeout: 15_000 }).toBe(false);
});

test("a client gets a page with and without a description", async ({ page }) => {
  test.setTimeout(90_000);
  const name = `${prefix} Client`;
  await signIn(page);
  await page.goto("/admin/clients");
  await page
    .locator('input[type="file"][multiple]')
    .setInputFiles([{ name: `${name}.png`, mimeType: "image/png", buffer: pngOf(300, 120) }]);
  const row = page
    .getByRole("listitem")
    .filter({ hasText: new RegExp(slugOf(name).replaceAll("-", "."), "i") })
    .first();
  await expect(row).toBeVisible({ timeout: 45_000 });
  const address = (await row.getByText("/clients/").textContent())!;

  // Never opened in the dashboard, so its address is made from the name.
  await expect
    .poll(async () => (await page.request.get(address)).status(), { timeout: 15_000 })
    .toBe(200);

  await row.getByRole("button", { name: /^Edit/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^Name/).fill(name);
  await dialog.getByLabel(/^Short description/).fill("Moves sea cargo");
  await dialog.locator(".ProseMirror").fill("They have shipped with us");
  await dialog.getByRole("button", { name: "Save client" }).click();
  await expect(page.getByText("Client saved.")).toBeVisible();

  await openWith(page, address, page.getByRole("heading", { level: 1, name }));
  await openWith(page, "/", page.locator(`main a[href="${address}"]`).first());
  await page.locator(`main a[href="${address}"]`).first().click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByText("Moves sea cargo")).toBeVisible();
  await expect(page.getByText("They have shipped with us")).toBeVisible();
});

test("an address nobody made is a real 404", async ({ request }) => {
  for (const path of ["/job-categories/nope", "/for-employers/nope", "/clients/nope"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});
