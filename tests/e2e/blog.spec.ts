import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** The blog — docs/03 section 3.8. */
const POST = "/blog/what-a-demand-letter-should-say";

test.describe("blog", () => {
  for (const route of ["/blog", POST, "/blog/category/process"]) {
    test(`${route} loads cleanly and passes axe`, async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      expect(errors, errors.join("\n")).toEqual([]);

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const summary = results.violations.map((v) => `${v.id}: ${v.help}`);
      expect(summary, summary.join("\n")).toEqual([]);
    });
  }

  test("the index features the newest post and lists the rest", async ({ page }) => {
    await page.goto("/blog");
    // Four fixture posts: one featured, three in the grid.
    await expect(page.locator('a[href^="/blog/"]').filter({ hasText: /min read/ })).toHaveCount(4);
  });

  test("a category chip filters the list", async ({ page }) => {
    await page.goto("/blog");
    await page
      .getByRole("navigation", { name: "Post categories" })
      .getByRole("link", { name: /Process/ })
      .click();

    await expect(page).toHaveURL(/\/blog\/category\/process$/);
    await expect(page.getByRole("heading", { level: 1, name: "Process" })).toBeVisible();
    // The active chip says so to assistive technology, not only in colour.
    await expect(
      page
        .getByRole("navigation", { name: "Post categories" })
        .getByRole("link", { name: /Process/ }),
    ).toHaveAttribute("aria-current", "page");
  });

  test("a post's table of contents points at headings that exist", async ({ page }) => {
    await page.goto(POST);

    const toc = page.getByRole("navigation", { name: "On this page" });
    await expect(toc).toBeVisible();

    const hrefs = await toc
      .getByRole("link")
      .evaluateAll((links) =>
        links.map((link) => (link as HTMLAnchorElement).getAttribute("href") ?? ""),
      );
    expect(hrefs.length).toBeGreaterThan(1);

    // The ids come from the stored document, not from the rendered DOM, so
    // this is the check that the two agree.
    for (const href of hrefs) {
      await expect(page.locator(href), `${href} has no target`).toHaveCount(1);
    }
  });

  test("a post carries share links and related posts", async ({ page }) => {
    await page.goto(POST);

    const share = page.getByRole("link", { name: "Share on LinkedIn" });
    await expect(share).toHaveAttribute("rel", /noopener/);
    await expect(share).toHaveAttribute("href", /linkedin\.com/);

    await expect(
      page.getByRole("navigation", { name: "More from the desk" }).getByRole("link").first(),
    ).toBeVisible();
  });

  test("the post body is in the server HTML, not fetched", async ({ page }) => {
    const response = await page.goto(POST);
    const html = (await response?.text()) ?? "";
    expect(html).toContain("Settle these before sourcing");
  });

  test("an unknown post or category answers 404", async ({ page }) => {
    // No warm-up: the 404 comes from a static route now, not from the first
    // render of a streaming one (D-092).
    expect((await page.goto("/blog/no-such-post"))?.status()).toBe(404);
    expect((await page.goto("/blog/category/no-such-category"))?.status()).toBe(404);
  });
});
