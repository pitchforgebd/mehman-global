import { expect, test } from "@playwright/test";

/**
 * The reveal must animate for users who want motion, and must never be the
 * reason content cannot be seen. A previous attempt left whole sections blank.
 */
test("reveal animates on scroll and never hides content permanently", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await page.waitForTimeout(600);

  const target = page.locator("[data-reveal]").nth(6);
  await target.scrollIntoViewIfNeeded();
  await page.waitForTimeout(900);

  const opacity = await target.evaluate((el) => Number(getComputedStyle(el).opacity));
  expect(opacity, "a revealed element should be fully visible once scrolled to").toBeGreaterThan(
    0.9,
  );
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("every data-reveal element is fully visible without scrolling", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(600);

    const hidden = await page.evaluate(() =>
      Array.from(document.querySelectorAll("[data-reveal]"))
        .filter((el) => Number(getComputedStyle(el).opacity) < 0.99)
        .map((el) => (el.textContent ?? "").trim().slice(0, 40)),
    );
    expect(hidden, `these were not visible: ${hidden.join(" | ")}`).toEqual([]);
  });
});
