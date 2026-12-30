import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  applicationOf,
  conditionsOf,
  deleteJobOrdersFor,
  deleteCandidatesFrom,
  deleteSiteModulesLike,
  disconnect,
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
    await page.getByRole("dialog").getByText("More options").click();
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

    // The heading is on the version from before the save too, so wait for the text.
    await openWith(page, address, page.getByText("What the work involves"));
    await expect(page.getByRole("heading", { level: 1, name: first })).toBeVisible();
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

test("a country gets its own page, with no form on it", async ({ page }) => {
  test.setTimeout(120_000);
  const active = `${prefix} Oman`;
  const more = `${prefix} Malta`;
  const address = `/countries/${slugOf(active)}`;

  await signIn(page);
  await page.goto("/admin/countries");
  for (const [name, home] of [
    [active, true],
    [more, false],
  ] as const) {
    await page.getByRole("button", { name: "Add country" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/^Country/).fill(name);
    if (home) {
      await dialog.getByLabel(/^Cities/).fill("Muscat, Sohar");
      await dialog.getByLabel(/^Type of work/).fill("Mechanical trades");
      await dialog.locator(".ProseMirror").fill("What to know before you go");
      await dialog.getByLabel(/Show on the home page/).check();
    }
    await dialog.getByText("More options").click();
    await dialog.getByLabel(/^Two-letter code/).fill(home ? "OM" : "MT");
    await dialog.getByRole("button", { name: "Add country" }).click();
    await expect(page.getByRole("button", { name: `Edit ${name}` })).toBeVisible();
  }

  for (const path of ["/overseas-recruitment", "/"]) {
    await openWith(page, path, page.locator(`main a[href="${address}"]`));
    // Every country moves past; the ones marked for the home page come first.
    await expect(page.locator("main").getByRole("link", { name: more })).toHaveCount(1);
  }
  await page.getByRole("link", { name: /^View all \d+ countries$/ }).click();
  await expect(page).toHaveURL(/\/countries$/);
  await expect(page.locator("main").getByRole("link", { name: more })).toBeVisible();
  await expect(page.locator("main form:visible")).toHaveCount(0);

  await page.locator(`main a[href="${address}"]:visible`).click();
  await expect(page.getByRole("heading", { level: 1, name: active })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  for (const words of ["Muscat, Sohar", "Mechanical trades", "What to know before you go"]) {
    await expect(
      page.locator("main").getByText(words, { exact: true }).filter({ visible: true }),
    ).toBeVisible();
  }
  await expect(page.locator("main form:visible")).toHaveCount(0);
  await expect(page.locator("main").getByRole("link", { name: /CV/ })).toHaveCount(0);

  await page.goto("/admin/countries");
  await page.getByRole("button", { name: `Edit ${active}` }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/on the website/).uncheck();
  await dialog.getByRole("button", { name: "Save country" }).click();
  await expect(page.getByText("Hidden on the site")).toBeVisible();
  await expect
    .poll(async () => (await page.request.get(address)).status(), { timeout: 15_000 })
    .toBe(404);
});

test("a service: add, read, hide, and an old one can go back to its earlier page", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const title = `${prefix} Service`;
  const address = `/${slugOf(title)}`;
  await signIn(page);
  await page.goto("/admin/services");
  await page.getByRole("button", { name: "Add service" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/^Title/).fill(title);
  await dialog.getByLabel(/^Category/).fill("Overseas work");
  await dialog.getByLabel(/^Subtitle/).fill("A line under the title");
  await dialog.getByLabel(/^Short description/).fill("What it is in short");
  await dialog.locator(".ProseMirror").fill("Everything about it");
  await dialog.getByRole("button", { name: "Add service" }).click();
  await expect(page.getByRole("button", { name: `Edit ${title}` })).toBeVisible();

  await openWith(page, address, page.getByRole("heading", { level: 1, name: title }));
  for (const words of [
    "Overseas work",
    "A line under the title",
    "What it is in short",
    "Everything about it",
  ]) {
    await expect(page.locator("main").getByText(words)).toBeVisible();
  }

  await page.goto("/admin/services");
  await page.getByRole("button", { name: `Edit ${title}` }).click();
  await dialog.getByLabel(/on the website/).uncheck();
  await dialog.getByRole("button", { name: "Save service" }).click();
  await expect(page.getByText("Service saved.")).toBeVisible();
  await expect
    .poll(async () => (await page.request.get(address)).status(), { timeout: 15_000 })
    .toBe(404);

  // A page built from sections: its words are offered in the form, saving
  // switches the website over, and going back brings the sections back.
  const old = page.getByRole("button", { name: "Edit Local Recruitment" });
  await page.goto("/admin/services");
  await old.click();
  await expect(dialog.getByText("This service still uses its older page.")).toBeVisible();
  await expect(dialog.locator(".ProseMirror")).not.toBeEmpty();
  await dialog.getByLabel(/^Subtitle/).fill(`${prefix} subtitle`);
  await dialog.getByRole("button", { name: "Save service" }).click();
  await expect(page.getByText("Service saved.")).toBeVisible();
  try {
    await openWith(page, "/local-recruitment", page.getByText(`${prefix} subtitle`));
  } finally {
    await page.goto("/admin/services");
    await old.click();
    await dialog.getByText("More options").click();
    await dialog.getByRole("button", { name: "Use the older page again" }).click();
    await dialog.getByRole("button", { name: "Yes, use the older page" }).click();
    await expect(page.getByText("The older page is back on the website.")).toBeVisible();
  }
  await expect
    .poll(
      async () => (await (await page.request.get("/local-recruitment")).text()).includes(prefix),
      { timeout: 15_000 },
    )
    .toBe(false);
});

test("every service address from before still opens", async ({ request }) => {
  for (const path of [
    "/overseas-recruitment",
    "/local-recruitment",
    "/construction-manpower-solutions",
    "/hospitality-facility-management",
    "/assessment-and-testing-services",
    "/executive-search",
    "/bulk-requirement",
  ]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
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

test("a long description takes a picture, a table and a video, and nothing harmful", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const title = `${prefix} Rich`;
  await signIn(page);
  await page.goto("/admin/job-categories");
  await addOffering(page, "category", title, false);
  await page.getByRole("button", { name: `Edit ${title}` }).click();
  const dialog = page.getByRole("dialog");
  const editor = dialog.locator(".ProseMirror");

  // Pasted the way a browser hands over copied web content.
  await editor.click();
  await editor.evaluate((node) => {
    const data = new DataTransfer();
    data.setData(
      "text/html",
      `<p onclick="window.hacked=1">Pasted words</p><script>window.hacked=1</script>
       <h3>A smaller heading</h3><p><a href="/contact-us">good link</a></p>
       <img src="x" onerror="window.hacked=1"><img src="data:image/png;base64,AAAA">
       <a href="javascript:window.hacked=1">bad link</a>
       <iframe src="https://evil.example/"></iframe>
       <iframe src="https://player.vimeo.com/video/123456789"></iframe>`,
    );
    node.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true }));
  });
  await expect(editor.getByText("Pasted words")).toBeVisible();

  await dialog.getByRole("button", { name: "Video", exact: true }).click();
  await dialog.getByLabel("YouTube or Vimeo link").fill("https://evil.example/video");
  await dialog.getByRole("button", { name: "Add video" }).click();
  await expect(dialog.getByText("That is not a YouTube or Vimeo link.")).toBeVisible();
  await dialog.getByLabel("YouTube or Vimeo link").fill("https://youtu.be/dQw4w9WgXcQ");
  await dialog.getByRole("button", { name: "Add video" }).click();

  await dialog
    .locator("input[data-rich-picture]")
    .setInputFiles({ name: "body.png", mimeType: "image/png", buffer: pngOf(800, 500) });
  await expect(editor.locator("img")).toHaveCount(1, { timeout: 45_000 });
  await editor.locator("img").click();
  await dialog.getByLabel("Describe this picture").fill("Inside the text");

  // The toolbar's own styles, on a line of their own.
  await editor.getByText("A smaller heading").click();
  await dialog.getByRole("button", { name: "Align centre" }).click();
  await editor.getByText("Pasted words").click({ clickCount: 3 });
  await dialog.getByRole("button", { name: "Underline" }).click();
  await dialog.getByLabel("Text colour").selectOption({ label: "Green" });

  await editor.getByText("Pasted words").click();
  await page.keyboard.press("End");
  await dialog.getByRole("button", { name: "Table", exact: true }).click();
  // The editor takes the focus back on the next frame.
  await expect(editor).toBeFocused();
  await page.keyboard.type("Trade tested");
  await dialog.getByRole("button", { name: "Add row" }).click();
  await dialog.getByRole("button", { name: "Save category" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await openWith(page, `/job-categories/${slugOf(title)}`, page.getByText("Pasted words"));
  const main = page.locator("main");
  await expect(main.getByRole("columnheader", { name: "Trade tested" })).toBeVisible();
  await expect(main.locator(".rich tr")).toHaveCount(4);
  const picture = main.getByRole("img", { name: "Inside the text" });
  await picture.scrollIntoViewIfNeeded();
  await expect
    .poll(() => picture.evaluate((node: HTMLImageElement) => node.naturalWidth))
    .toBeGreaterThan(0);
  expect(
    await main.locator("iframe").evaluateAll((nodes) => nodes.map((n) => n.getAttribute("src"))),
  ).toEqual(
    expect.arrayContaining([
      "https://player.vimeo.com/video/123456789?dnt=1",
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
    ]),
  );
  // What a node carries besides its words survives the save too.
  await expect(main.locator(".rich h3").getByText("A smaller heading")).toHaveCSS(
    "text-align",
    "center",
  );
  await expect(main.locator(".rich u").getByText("Pasted words")).toHaveCSS(
    "color",
    "rgb(8, 106, 55)",
  );
  await expect(main.getByRole("link", { name: "good link" })).toHaveAttribute(
    "href",
    "/contact-us",
  );
  const html = await main.innerHTML();
  expect(html).not.toMatch(/evil\.example|javascript:|onerror|onclick|data:image\/png/);
  expect(await page.evaluate(() => "hacked" in window)).toBe(false);

  // On a phone the table scrolls inside itself and the page does not.
  await page.setViewportSize({ width: 375, height: 740 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test("the CV form's lists come from the dashboard, and the CV stays private", async ({
  page,
  browser,
}) => {
  test.setTimeout(120_000);
  const trade = `${prefix} Trade`;
  const email = `e2e-private-${Date.now()}@example.com`;
  await signIn(page);
  await page.goto("/admin/job-categories");
  await addOffering(page, "category", trade, false);

  try {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${Date.now()}` });
    await openWith(
      page,
      "/candidate-cv-form",
      page
        .getByRole("combobox", { name: /^Trade/ })
        .and(page.locator(`:has(option[value="${trade}"])`)),
    );
    await page.getByLabel(/Full name/).fill("E2E Private");
    await page.getByLabel(/^Phone/).fill("+880 1700 000000");
    await page.getByLabel(/^Email/).fill(email);
    await page.getByRole("combobox", { name: /^Trade/ }).selectOption(trade);
    await page.getByLabel(/^Years of experience/).fill("7");
    await page.getByLabel(/^Preferred country/).selectOption({ index: 1 });
    // A photograph of a CV, which is what many applicants have.
    await page
      .getByLabel(/Your CV/)
      .setInputFiles({ name: "my cv.png", mimeType: "image/png", buffer: pngOf(300, 400) });
    await answerCaptcha(page);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Submit CV" }).click();
    await expect(page.getByText("Thank you — this has been sent")).toBeVisible();

    const saved = (await applicationOf(email))!;
    expect(saved.experience).toBe("7 years");
    expect(saved.path).toMatch(/^\d{4}\/\d{2}\/[0-9a-f]{32}\.png$/);

    // Nobody without a login reaches it, by its id or by its stored path.
    const stranger = await browser.newContext();
    for (const path of [
      `/api/private/${saved.cvFileId}`,
      `/media/${saved.path}`,
      `/api/media/${saved.path}`,
      `/private/${saved.path}`,
      `/storage/private/${saved.path}`,
    ]) {
      const response = await stranger.request.get(path, { maxRedirects: 0 });
      // An address the site does not have may answer with its "not found" page,
      // so what matters is that the file is not in the answer.
      expect(response.headers()["content-type"] ?? "", path).not.toMatch(/^image|octet-stream/);
      expect((await response.body()).includes(Buffer.from("IHDR")), path).toBe(false);
      if (path.startsWith("/api/")) expect([401, 403, 404]).toContain(response.status());
    }
    await stranger.close();
    const mine = await page.request.get(`/api/private/${saved.cvFileId}`);
    expect(mine.status()).toBe(200);
    expect(mine.headers()["content-type"]).toBe("image/png");

    // Found by trade and country in the dashboard, and shown as reviewed.
    await page.goto("/admin/leads/candidates");
    await page.getByLabel("Trade").selectOption(trade);
    await page.getByRole("button", { name: "Filter" }).click();
    await expect(page).toHaveURL(/position=/);
    await expect(page.getByRole("row")).toHaveCount(2);
    await page.getByRole("link", { name: "E2E Private" }).click();
    // The list has a "Status" of its own, so wait until its page is gone.
    await expect(page.getByRole("heading", { name: "E2E Private", level: 1 })).toBeVisible();
    await page.getByLabel("Status").selectOption({ label: "Reviewed" });
    await page.getByRole("button", { name: "Save" }).first().click();
    await expect(page.getByText("Status changed to Reviewed.")).toBeVisible();
    await expect(
      page.getByRole("main").getByText("Reviewed", { exact: true }).first(),
    ).toBeVisible();
  } finally {
    await deleteCandidatesFrom(email);
  }
});

test("a job demand with two trades keeps the added answers", async ({ page }) => {
  test.setTimeout(90_000);
  const company = `${prefix} Company`;
  const next = () => page.getByRole("button", { name: "Continue" }).click();
  try {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": `e2e-${Date.now()}` });
    await page.goto("/job-order-form");
    await page.getByLabel(/Company name/).fill(company);
    await page.getByLabel(/Country of deployment/).selectOption({ index: 1 });
    await page.getByLabel(/Contact person/).fill("Rafiqul Islam");
    await page.getByLabel(/Business email/).fill("rafiq@example.com");
    await page.getByLabel(/Phone or WhatsApp/).fill("+880 1700 000000");
    await next();
    await page.getByLabel(/^Trade and grade/).fill("Welder, 6G");
    await page.getByLabel(/^Headcount/).fill("40");
    await page.getByRole("button", { name: "Add another trade" }).click();
    await page
      .getByLabel(/^Trade and grade/)
      .nth(1)
      .fill("Fitter");
    await page
      .getByLabel(/^Headcount/)
      .nth(1)
      .fill("5");
    await page.getByLabel(/^Test criteria/).fill("6G plate test");
    await page.getByLabel(/^Staged departures/).selectOption("Acceptable");
    await page.getByLabel(/^Needed on site by/).fill("2027-03-01");
    await next();
    await page.getByLabel(/^Overtime basis/).fill("1.5 times");
    await next();
    await page.getByLabel(/^Demand letter/).setInputFiles({
      name: "letter.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\nnot a real document, but real bytes"),
    });
    await next();
    await expect(page.getByText("letter.pdf")).toBeVisible();
    await expect(page.getByText("6G plate test")).toBeVisible();
    await answerCaptcha(page);
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Submit job order" }).click();
    await expect(page.getByText(/^JO-\d{4}-\d{6}$/)).toBeVisible();

    const saved = await conditionsOf(company);
    for (const value of ["6G plate test", "Acceptable", "2027-03-01", "1.5 times"]) {
      expect(saved).toContain(value);
    }
  } finally {
    await deleteJobOrdersFor(company);
  }
});

test("an address nobody made is a real 404", async ({ request }) => {
  for (const path of [
    "/job-categories/nope",
    "/for-employers/nope",
    "/clients/nope",
    "/countries/nope",
  ]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});
