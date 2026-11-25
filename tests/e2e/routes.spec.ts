import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Every public page, checked by a test rather than by clicking — docs/14,
 * Phase 3 acceptance.
 *
 * Eighteen pages meet real layouts here for the first time, so the checks that
 * matter are the ones that catch a page nobody looked at: it loads, it has one
 * h1, it does not log errors, it has no axe violations, and it does not
 * overflow at any supported width.
 */
const ROUTES = [
  "/",
  "/about-us",
  "/gallery",
  "/legal-documents",
  "/success-records",
  "/letter-of-appreciation",
  "/overseas-recruitment",
  "/local-recruitment",
  "/construction-manpower-solutions",
  "/hospitality-facility-management",
  "/assessment-and-testing-services",
  "/executive-search",
  "/bulk-requirement",
  "/contact-us",
  "/job-order-form",
  "/candidate-cv-form",
  "/privacy-policy",
  "/terms-and-conditions",
] as const;

test.describe("public routes", () => {
  for (const route of ROUTES) {
    test(`${route} loads cleanly`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(errors, errors.join("\n")).toEqual([]);

      // No link may point at "#": docs/00 section 6 records it as one of the
      // reference site's defects.
      expect(await page.locator('a[href="#"]').count()).toBe(0);
    });
  }

  for (const route of ROUTES) {
    test(`${route} has no axe violations`, async ({ page }) => {
      await page.goto(route);
      await page.waitForTimeout(300);

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();

      const summary = results.violations.map(
        (v) => `${v.id} (${v.impact}): ${v.help} [${v.nodes.length} node(s)]`,
      );
      expect(summary, summary.join("\n")).toEqual([]);
    });
  }

  for (const [label, width, height] of [
    ["360", 360, 740],
    ["768", 768, 1024],
    ["1280", 1280, 800],
    ["1536", 1536, 900],
  ] as const) {
    test(`no page overflows at ${label}`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width, height });

      const overflowing: string[] = [];
      for (const route of ROUTES) {
        await page.goto(route);
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        if (scrollWidth > clientWidth + 1) {
          overflowing.push(`${route} by ${scrollWidth - clientWidth}px`);
        }
      }

      expect(overflowing, overflowing.join("\n")).toEqual([]);
    });
  }

  test("breadcrumbs appear on interior pages and not on the home page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toHaveCount(0);

    await page.goto("/gallery");
    const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(crumbs).toBeVisible();
    // Gallery's parent is About Us (docs/03 section 1), and the trail is built
    // by walking parentId rather than by splitting the URL — the URLs are flat.
    await expect(crumbs.getByRole("link", { name: "About Us" })).toBeVisible();
  });

  test("an unknown path answers 404", async ({ page }) => {
    // Warmed first: the very first render of the 404 route in a process still
    // streams, so it answers 200 once per deploy (see src/proxy.ts).
    await page.goto("/warm-the-404-route");

    const response = await page.goto("/this-page-does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "That page is not here" })).toBeVisible();
  });
});
