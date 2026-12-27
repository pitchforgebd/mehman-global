import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * The conversion popups — docs/10 section 7.
 *
 * Every trigger is a real link to a real page, so these check two separate
 * things: that the dialog opens when it should, and that the link still works
 * when it cannot.
 */
const DEMAND = "Submit a job demand";

test.describe("popups", () => {
  test("a header CTA opens the dialog without leaving the page", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/about-us");

    await page.locator("header").getByRole("link", { name: "Submit Job Demand" }).click();

    await expect(page.getByRole("dialog", { name: DEMAND })).toBeVisible();
    await expect(page).toHaveURL(/\/about-us$/);
  });

  test("the mobile menu opens the CV dialog", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/gallery");

    await page.getByRole("button", { name: "Open menu" }).click();
    await page
      .getByRole("dialog", { name: "Menu" })
      .getByRole("link", { name: "Submit CV" })
      .click();

    await expect(page.getByRole("dialog", { name: "Submit your CV" })).toBeVisible();
    await expect(page).toHaveURL(/\/gallery$/);
  });

  test("a card link opens the dialog", async ({ page }) => {
    await page.goto("/");
    await page.locator('#categories a[data-popup="cv"]').first().click();
    await expect(page.getByRole("dialog", { name: "Submit your CV" })).toBeVisible();
  });

  for (const [hash, title] of [
    ["#job-order", DEMAND],
    ["#submit-cv", "Submit your CV"],
  ] as const) {
    test(`${hash} opens its dialog, and closing clears the hash`, async ({ page }) => {
      await page.goto(`/about-us${hash}`);

      const dialog = page.getByRole("dialog", { name: title });
      await expect(dialog).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(page).toHaveURL(/\/about-us$/);
    });
  }

  test("Escape returns focus to the link that opened it", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/about-us");

    const trigger = page.locator("header").getByRole("link", { name: "Submit Job Demand" });
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: DEMAND })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test("an open dialog has no axe violations", async ({ page }) => {
    await page.goto("/about-us#job-order");
    await expect(page.getByLabel(/Full name/)).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .include("dialog")
      .analyze();
    const summary = results.violations.map((v) => `${v.id}: ${v.help}`);
    expect(summary, summary.join("\n")).toEqual([]);
  });

  test("nothing opens on its own", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(2500);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("the link goes to the full form page", async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto("/about-us");
      await page.locator("header").getByRole("link", { name: "Submit Job Demand" }).click();
      await expect(page).toHaveURL(/\/job-order-form$/);
      await expect(page.locator("h1")).toHaveText("Submit a job demand");
    });
  });
});
