import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * The home page is the one a client will be shown, so it carries the same bar
 * as the styleguide: zero axe violations, no overflow at any supported width,
 * and real content in the HTML rather than content that depends on JavaScript.
 */
test.describe("home", () => {
  test("renders with one h1 and no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test("the hero does not change height between slides", async ({ page }) => {
    // The owner's report was that the headline "boro hoye jacche, kome" and
    // glitches. It was literal: the active slide was the only one in flow, so
    // a longer headline made the section taller and the whole page jumped at
    // every rotation. The slides share one grid cell now, so the hero is
    // always as tall as its tallest slide.
    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");

      const hero = page.getByRole("region", { name: "Highlights" });
      const first = await hero.boundingBox();
      expect(first, `no hero at ${width}`).not.toBeNull();

      const heights = [first?.height ?? 0];
      for (let i = 0; i < 2; i += 1) {
        await hero.getByRole("button", { name: "Next slide" }).click();
        await page.waitForTimeout(600); // the crossfade is 450ms
        heights.push((await hero.boundingBox())?.height ?? 0);
      }

      expect(new Set(heights).size, `hero heights at ${width}px: ${heights.join(", ")}`).toBe(1);
    }
  });

  test("has no axe violations", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(400);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    const summary = results.violations.map(
      (v) => `${v.id} (${v.impact}): ${v.help} [${v.nodes.length} node(s)]`,
    );
    expect(summary, summary.join("\n")).toEqual([]);
  });

  test("every section is server-rendered, not revealed by JavaScript", async ({ page }) => {
    // Two sections once used viewport-entry animations that started at
    // opacity 0, which left them invisible until scrolled to and absent from
    // any full-page capture. This pins the content into the HTML itself.
    const response = await page.goto("/");
    const html = (await response?.text()) ?? "";

    for (const phrase of [
      "The crew that lands is the crew you approved",
      "Recruitment, testing and deployment",
      "Executive search",
      "From demand letter to departure",
      "Active corridors",
      "Open categories",
      // The last two sections on the page: a phrase from the foot is what
      // catches a page that stops being server-rendered part way down.
      "What employers say",
      "Request a consultation",
    ]) {
      expect(html, `"${phrase}" is missing from the server HTML`).toContain(phrase);
    }
  });

  test("the real figures are in the HTML, not only animated in", async ({ page }) => {
    // docs/08 section A1 and docs/00 section 6 — the reference site rendered
    // "0+" to crawlers because its counters were JavaScript-only.
    const response = await page.goto("/");
    const html = (await response?.text()) ?? "";
    expect(html).toContain("12,400");
    expect(html).toContain("340");
  });

  test("unconfirmed figures are visibly marked", async ({ page }) => {
    await page.goto("/");
    // Three of the four stats are placeholders. Scoped to the markers in the
    // stats row: the footnote below also contains the words "to confirm".
    await expect(page.locator('dt span[title*="Placeholder"]')).toHaveCount(3);
  });

  test("no link points at '#'", async ({ page }) => {
    await page.goto("/");
    expect(await page.locator('a[href="#"]').count()).toBe(0);
  });

  for (const [label, width, height] of [
    ["360 (minimum supported)", 360, 740],
    ["768 (tablet)", 768, 1024],
    ["1280 (desktop)", 1280, 800],
  ] as const) {
    test(`no horizontal overflow at ${label}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/");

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
