import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * The section gallery — docs/14, Phase 2 acceptance.
 *
 * Every type in every variant on one page, rendered from its own defaults.
 * That makes it the cheapest regression check in the suite: a change to the
 * envelope, the heading block or a shared component shows up here across all
 * 27 types at once.
 */
test.describe("section gallery", () => {
  test("renders every registered type and variant", async ({ page }) => {
    const response = await page.goto("/_styleguide/sections");
    expect(response?.status()).toBe(200);

    // The page states its own counts; this asserts the samples actually
    // rendered rather than trusting the sentence.
    const labelled = await page.locator("section[aria-label]").count();
    expect(labelled).toBeGreaterThanOrEqual(27);

    const failures = await page.locator("text=do not parse against its schema").count();
    expect(failures, "a section type's defaults do not parse").toBe(0);
  });

  test("has no axe violations", async ({ page }) => {
    await page.goto("/_styleguide/sections");
    await page.waitForTimeout(500);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    const summary = results.violations.map(
      (v) => `${v.id} (${v.impact}): ${v.help} [${v.nodes.length} node(s)]`,
    );
    expect(summary, summary.join("\n")).toEqual([]);
  });

  for (const [label, width, height] of [
    ["360 (minimum supported)", 360, 740],
    ["1280 (desktop)", 1280, 800],
  ] as const) {
    test(`no horizontal overflow at ${label}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/_styleguide/sections");

      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));

      expect(
        scrollWidth,
        `${label} overflows by ${scrollWidth - clientWidth}px`,
      ).toBeLessThanOrEqual(clientWidth + 1);
    });
  }
});
