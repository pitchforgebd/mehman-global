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

  test("the testimonial slider shows three cards, two, then one", async ({ page }) => {
    // The owner asked for "testimonial 3ta card show korbe slide hobe". Which
    // cards are *visible* is the thing to assert: all six are always in the
    // DOM, because the track is a scroller rather than a swap.
    for (const [width, expected] of [
      [1280, 3],
      [768, 2],
      [360, 1],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");

      const track = page.getByRole("list", { name: "Client feedback" });
      await expect(track).toBeVisible();
      const cards = track.locator("> li");
      await expect(cards).toHaveCount(6);

      const box = await track.boundingBox();
      let whole = 0;
      for (const card of await cards.all()) {
        const c = await card.boundingBox();
        if (!c || !box) continue;
        // Fully inside the track's own width, allowing a pixel of rounding.
        if (c.x >= box.x - 1 && c.x + c.width <= box.x + box.width + 1) whole += 1;
      }
      expect(whole, `${whole} whole cards at ${width}px, expected ${expected}`).toBe(expected);
    }
  });

  test("every quote is reachable, and nothing moves under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");

    const track = page.getByRole("list", { name: "Client feedback" });
    const last = track.locator("> li").last();

    // Nothing may auto-advance when the visitor has asked for less motion.
    const before = await track.evaluate((el) => el.scrollLeft);
    await page.waitForTimeout(1500);
    expect(await track.evaluate((el) => el.scrollLeft)).toBe(before);

    // And the far end is still reachable, by the control rather than by luck.
    const nextButton = page
      .locator("section")
      .filter({ hasText: "What employers say" })
      .getByRole("button", { name: "Next" });

    /**
     * Wait for the track to stop moving rather than for a fixed delay. The
     * component reads its position from a scroll event, and on WebKit with
     * every worker busy that event can arrive late — which made this fail
     * intermittently and pass alone every time.
     */
    const settle = async () => {
      let previous = -1;
      for (let i = 0; i < 20; i += 1) {
        const now = await track.evaluate((el) => Math.round(el.scrollLeft));
        if (now === previous) return now;
        previous = now;
        await page.waitForTimeout(100);
      }
      return previous;
    };

    for (let i = 0; i < 6; i += 1) {
      // The control disables itself once the track is at its end, and WebKit
      // can report that a tick after the scroll that caused it. So a click
      // refused because the button has just become disabled means the same
      // thing as finding it disabled before clicking: we have arrived.
      if (await nextButton.isDisabled()) break;
      try {
        await nextButton.click({ timeout: 3000 });
      } catch {
        break;
      }
      await settle();
    }

    const box = await track.boundingBox();
    const lastBox = await last.boundingBox();
    expect(box && lastBox, "no boxes").toBeTruthy();
    expect(
      (lastBox?.x ?? 0) + (lastBox?.width ?? 0) <= (box?.x ?? 0) + (box?.width ?? 0) + 1,
      "the last quote never came fully into the track",
    ).toBe(true);
  });

  test("the floating header never covers the hero copy", async ({ page }) => {
    // The header comes out of flow and sits on the photograph (D-079), which
    // means nothing is reserving space for it. The hero adds its height to its
    // own top padding instead, and that is an arithmetic relationship between
    // two files — exactly the kind that drifts silently.
    for (const width of [360, 768, 1280, 1536]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");

      const header = page.locator("header[data-site-header]");
      const copy = page.locator('[aria-roledescription="slide"]:not([aria-hidden="true"])');

      const bar = await header.boundingBox();
      expect(bar, `no header at ${width}`).not.toBeNull();

      for (const selector of ["h1", "p"]) {
        const box = await copy.locator(selector).first().boundingBox();
        expect(box, `no ${selector} at ${width}`).not.toBeNull();
        expect(
          box!.y,
          `the hero ${selector} starts at ${box?.y} and the header ends at ${
            (bar?.y ?? 0) + (bar?.height ?? 0)
          } at ${width}px`,
        ).toBeGreaterThanOrEqual((bar?.y ?? 0) + (bar?.height ?? 0));
      }
    }
  });

  test("the header is solid on a page without a hero", async ({ page }) => {
    // Transparency is decided by the document, not by the pathname: a page
    // with no hero must not get a see-through bar over its own content.
    await page.goto("/about-us");
    const bar = page.locator("[data-header-bar]");
    const colour = await bar.evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(colour).not.toBe("rgba(0, 0, 0, 0)");
    expect(colour).not.toBe("transparent");
  });

  test("the stat cards straddle the hero without colliding with it", async ({ page }) => {
    // The cards are lifted into the hero with a negative margin (D-080), so
    // three things have to hold at once and none of them is visible from the
    // code: the cards overlap at lg, they never cover the slide copy or the
    // slider rail, and they do not overlap at all on a phone, where there is
    // no room for it.
    for (const width of [360, 768, 1280, 1536]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");

      const hero = page.getByRole("region", { name: "Highlights" });
      const heroBox = await hero.boundingBox();
      const firstCard = await page.locator("[data-stats-band] dl > div").first().boundingBox();
      expect(heroBox && firstCard, `no boxes at ${width}`).toBeTruthy();

      const heroBottom = (heroBox?.y ?? 0) + (heroBox?.height ?? 0);
      const overlap = heroBottom - (firstCard?.y ?? 0);

      if (width >= 1024) {
        expect(overlap, `cards overlap the hero by ${overlap}px at ${width}`).toBeGreaterThan(24);

        // Overlapping boxes are not a visible overlap. The hero's carousel is
        // positioned, so it painted *over* the cards while every measurement
        // here still passed (D-088). Hit testing follows paint order, so this
        // asks the browser what is actually on top at a point inside the card
        // but still inside the hero.
        // Scrolling, measuring and hit testing all happen in one evaluate:
        // hit testing is viewport-relative, and a box measured in an earlier
        // call is a coordinate from a layout that may have moved since.
        const onTop = await page.evaluate(() => {
          const card = document.querySelector("[data-stats-band] dl > div");
          if (!card) return "no card";

          // `instant` overrides `scroll-behavior: smooth` from globals.css,
          // which otherwise animates and leaves the rect below read from the
          // position the page has not moved to yet.
          card.scrollIntoView({ block: "center", behavior: "instant" });
          const box = card.getBoundingClientRect();
          const x = box.x + box.width / 2;
          const y = box.top + 8;

          const hit = document.elementFromPoint(x, y);
          if (!hit)
            return `nothing at ${Math.round(x)},${Math.round(y)} of ${innerWidth}x${innerHeight}`;
          return hit.closest("[data-stats-band]") ? "card" : hit.tagName;
        });

        expect(onTop, `the hero paints over the stat cards at ${width}px`).toBe("card");
      } else {
        expect(
          overlap,
          `cards overlap by ${overlap}px at ${width}, where they must not`,
        ).toBeLessThanOrEqual(0);
      }

      // Nothing the visitor needs may end up underneath them.
      for (const selector of [
        '[aria-roledescription="slide"]:not([aria-hidden="true"]) p',
        "a[data-popup]",
      ]) {
        const box = await hero.locator(selector).first().boundingBox();
        if (!box) continue;
        expect(
          box.y + box.height,
          `${selector} runs to ${box.y + box.height} and the cards start at ${firstCard?.y} at ${width}px`,
        ).toBeLessThanOrEqual(firstCard?.y ?? 0);
      }

      // The rail moved up to clear the cards, which is how it landed on top of
      // the licence badges the first time. It has to clear both.
      const rail = await hero.getByRole("button", { name: "Next slide" }).boundingBox();
      expect(rail, `no slider rail at ${width}`).not.toBeNull();
      expect(
        (rail?.y ?? 0) + (rail?.height ?? 0),
        `the slider rail runs under the stat cards at ${width}px`,
      ).toBeLessThanOrEqual(firstCard?.y ?? 0);

      const badges = await hero.getByText("RL-2337").first().boundingBox();
      if (badges) {
        expect(
          badges.y + badges.height,
          `the licence badges run to ${badges.y + badges.height} and the slider rail starts at ${rail?.y} at ${width}px`,
        ).toBeLessThanOrEqual(rail?.y ?? 0);
      }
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

  test("a counted figure ends on the text the editor typed", async ({ page }) => {
    // It used to end on its own formatting: "2026" became "2,026" and a
    // trailing "+" disappeared once the count finished (D-162).
    const response = await page.goto("/");
    const html = (await response?.text()) ?? "";
    const figures = page.locator("dd span.tabular");
    const count = await figures.count();
    expect(count).toBeGreaterThan(0);
    await figures.first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(2000);
    for (let i = 0; i < count; i++) {
      const shown = (await figures.nth(i).innerText()).trim();
      expect(html, `"${shown}" is not what the server rendered`).toContain(`>${shown}<`);
    }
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
