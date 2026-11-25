import { expect, test, type Page } from "@playwright/test";

/**
 * Entrance animation must never be the reason something cannot be read.
 *
 * Two earlier attempts failed this: D-030's viewport-entry reveals left two
 * whole sections blank, and the scroll-driven CSS that replaced them only ran
 * in Chromium. The current version (D-047) is built on Motion with three
 * guards — nothing hidden in the server HTML, nothing hidden that is already
 * on screen, and nothing armed at all under reduced motion — and this spec
 * exercises each of them.
 */

const hiddenReveals = async (page: Page) =>
  page.evaluate(() =>
    Array.from(document.querySelectorAll("[data-reveal]"))
      .filter((el) => Number(getComputedStyle(el).opacity) < 0.99)
      .map((el) => (el.textContent ?? "").trim().slice(0, 40)),
  );

test.describe("motion", () => {
  test("content animates in when scrolled to", async ({ page }) => {
    await page.goto("/");

    const target = page.locator("[data-reveal]").last();
    await target.scrollIntoViewIfNeeded();
    await page.waitForTimeout(900);

    const opacity = await target.evaluate((el) => Number(getComputedStyle(el).opacity));
    expect(opacity).toBeGreaterThan(0.99);
  });

  test("nothing is left hidden after reading the whole page", async ({ page }) => {
    // Reading a 20,000px page in 400px steps takes most of the default
    // timeout on WebKit before anything is even asserted.
    test.slow();
    await page.goto("/");

    // Walk down rather than jumping: an element is revealed as it enters.
    // `behavior: "instant"` matters — the page sets `scroll-behavior: smooth`,
    // so a plain scrollTo animates and `window.scrollY` read straight after is
    // still the old value, which makes a loop that watches it exit at once.
    const readToTheBottom = async () => {
      for (let step = 0; step < 300; step++) {
        const done = await page.evaluate((i) => {
          const top = i * 400;
          window.scrollTo({ top, behavior: "instant" });
          return top + window.innerHeight >= document.documentElement.scrollHeight;
        }, step);
        await page.waitForTimeout(70);
        if (done) break;
      }
      await page.waitForTimeout(400);
      return (await hiddenReveals(page)).length;
    };

    // Walked more than once, because the lazy images below the fold make the
    // page grow while this runs: the first pass can end above content that
    // only existed once it finished. Polling also absorbs the half-second
    // animations when several browsers are running at the same time.
    await expect.poll(readToTheBottom, { timeout: 60_000, intervals: [0] }).toBe(0);
  });

  test.describe("reduced motion", () => {
    test.use({ reducedMotion: "reduce" });

    test("everything is visible without scrolling at all", async ({ page }) => {
      await page.goto("/");
      await page.waitForTimeout(600);

      const hidden = await hiddenReveals(page);
      expect(hidden, `these were not visible: ${hidden.join(" | ")}`).toEqual([]);
    });

    test("the hero does not advance on its own", async ({ page }) => {
      await page.goto("/");
      const index = page.getByRole("region", { name: "Highlights" }).getByText("01 / 03");
      await expect(index).toBeVisible();
      await page.waitForTimeout(2500);
      await expect(index).toBeVisible();
    });
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("every section is readable and nothing is transparent", async ({ page }) => {
      await page.goto("/");

      // Nothing can animate here, so the question is what the server sent:
      // the text must be in it, and no reveal may carry an inline opacity.
      const html = (await page.content()) ?? "";
      expect(html).toContain("The crew that lands is the crew you approved");
      // A phrase from the last section, so a page that renders only its top
      // fails here.
      expect(html).toContain("Request a consultation");

      const hiddenInline = html.match(/data-reveal[^>]*style="[^"]*opacity:\s*0/g) ?? [];
      expect(hiddenInline, "a reveal shipped hidden in the HTML").toEqual([]);
    });
  });
});
