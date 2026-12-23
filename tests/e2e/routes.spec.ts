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

/** The blog has its own spec; here it joins the width sweep. */
const BLOG_ROUTES = ["/blog", "/blog/what-a-demand-letter-should-say", "/blog/category/process"];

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
      for (const route of [...ROUTES, ...BLOG_ROUTES]) {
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

  test("canonical and share URLs are absolute and the title is not doubled", async ({ page }) => {
    await page.goto("/about-us");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /^https?:\/\/.+\/about-us$/,
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", /^https?:/);
    await expect(page).toHaveTitle("About us | Mehman Global Services");
  });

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

  test("Gallery is a top-level menu item, after Services", async ({ page }) => {
    // The primary nav only exists from `lg`; below it the drawer renders the
    // same list, so checking it here checks both.
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Primary" });

    const labels = await nav.locator("> *").allInnerTexts();
    const flat = labels.join(" ").replace(/\s+/g, " ");
    expect(flat).toContain("Gallery");
    expect(flat.indexOf("Gallery")).toBeGreaterThan(flat.indexOf("Services"));

    // And it left the About Us dropdown, so it is in the menu once.
    await expect(nav.getByRole("link", { name: "Gallery", exact: true })).toHaveCount(1);
    await expect(nav.getByRole("link", { name: "Gallery", exact: true })).toHaveAttribute(
      "href",
      "/gallery",
    );
  });

  test("the floating actions sit clear of the sticky bar", async ({ page }) => {
    await page.goto("/");
    // On a hero page they wait until the hero has scrolled by (D-162), where
    // the browser supports scroll-driven animations.
    if (await page.evaluate(() => CSS.supports("animation-timeline: scroll()"))) {
      await expect(page.getByRole("link", { name: "Back to the top" })).toBeHidden();
    }
    await page.evaluate(() => window.scrollTo(0, 2000));

    const whatsapp = page.getByRole("link", { name: "Chat on WhatsApp" });
    // Digits only: wa.me rejects spaces and a leading plus.
    await expect(whatsapp).toHaveAttribute("href", /^https:\/\/wa\.me\/[1-9]\d{7,}$/);
    await expect(whatsapp).toHaveAttribute("rel", /noopener/);

    const top = page.getByRole("link", { name: "Back to the top" });
    const chat = await whatsapp.boundingBox();
    const scroll = await top.boundingBox();
    expect(chat && scroll, "no floating actions").toBeTruthy();
    // Back to the top is the convenience, so it sits above the action.
    expect(scroll!.y + scroll!.height).toBeLessThanOrEqual(chat!.y);

    // On a phone they must not land on top of the sticky CTA bar.
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 2000));
    const bar = await page.locator("[data-sticky-cta]").boundingBox();
    const chatMobile = await whatsapp.boundingBox();
    if (bar && chatMobile) {
      expect(chatMobile.y + chatMobile.height).toBeLessThanOrEqual(bar.y);
    }
  });

  test("a page without a form ships neither zod nor react-hook-form", async ({ page }) => {
    // Both have leaked into every page's bundle once already: one static form
    // import, then one helper imported from a module that parses links.
    const bodies: Promise<string>[] = [];
    page.on("response", (response) => {
      if (response.url().endsWith(".js")) bodies.push(response.text());
    });
    await page.goto("/privacy-policy", { waitUntil: "networkidle" });

    const scripts = (await Promise.all(bodies)).join("");
    expect(scripts.length).toBeGreaterThan(0);
    expect(scripts.includes("ZodError"), "zod reached the client bundle").toBe(false);
    expect(scripts.includes("useFieldArray") || scripts.includes("_formState")).toBe(false);
  });

  test("a page never ends in two calls to action", async ({ page }) => {
    const footerCta = page.locator("footer [data-footer-cta]");

    // Ends in its own band, so the footer's is hidden.
    for (const route of ["/about-us", "/blog/what-a-demand-letter-should-say"]) {
      await page.goto(route);
      await expect(footerCta, route).toBeHidden();
    }

    // Ends in something else, including a page with a band further up.
    for (const route of ["/", "/overseas-recruitment", "/construction-manpower-solutions"]) {
      await page.goto(route);
      await expect(footerCta, route).toBeVisible();
    }
  });

  test("an unknown path answers 404 on the first request", async ({ page }) => {
    // No warm-up. `/_404` is a static route whose only job is `notFound()`
    // (D-092), so the status does not depend on anything having been rendered
    // before — which it did while the rewrite landed on the catch-all.
    const response = await page.goto("/this-page-does-not-exist");

    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "That page is not here" })).toBeVisible();
  });

  test("a guessed filename answers 404, not 200", async ({ page }) => {
    // The proxy used to treat any path with a dot in it as a file in
    // `public/` and let it through to the catch-all, which cannot set a 404
    // status — so every name a scanner guessed came back 200 with an error
    // page, and so did every URL a crawler had wrong (docs/08 section A1).
    for (const path of ["/.env", "/db-backup.sql", "/wp-config.bak", "/.git/config"]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
    }
  });

  test("the files that are real still answer 200", async ({ page }) => {
    // The other half of the rule above: narrowing it must not take out the
    // assets `public/` actually serves, or the manifest and the icons 404.
    for (const path of ["/manifest.webmanifest", "/robots.txt", "/sitemap.xml"]) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
    }
  });
});
