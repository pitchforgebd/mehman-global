import { test, type Page } from "@playwright/test";

// Full-page captures run with reduced motion: the reveals are inert then
// (D-047), so the capture is the page rather than a column of half-faded
// blocks.
test.use({ reducedMotion: "reduce" });

/**
 * Read the page to the bottom before capturing.
 *
 * A full-page screenshot resizes the viewport rather than scrolling, so
 * `loading="lazy"` images below the first fold are never requested and the
 * capture shows empty frames where the logo wall and the photographs are —
 * which is exactly the part of the page being reviewed.
 */
async function loadEverything(page: Page) {
  for (let step = 0; step < 300; step++) {
    const done = await page.evaluate((i) => {
      const top = i * 400;
      window.scrollTo({ top, behavior: "instant" });
      return top + window.innerHeight >= document.documentElement.scrollHeight;
    }, step);
    await page.waitForTimeout(60);
    if (done) break;
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(500);
}

/**
 * Phase 1 acceptance (docs/14) asks for desktop and mobile screenshots of the
 * styleguide in PROGRESS. Run with: pnpm exec playwright test shots
 */
const SHOTS = [
  { name: "styleguide-desktop", width: 1280, height: 900 },
  { name: "styleguide-mobile", width: 390, height: 844 },
] as const;

for (const shot of SHOTS) {
  test(`capture ${shot.name}`, async ({ page }) => {
    await page.setViewportSize({ width: shot.width, height: shot.height });
    await page.goto("/_styleguide");
    await loadEverything(page);
    await page.waitForTimeout(700);
    await page.screenshot({
      path: `docs/screenshots/${shot.name}.jpg`,
      quality: 70,
      fullPage: true,
    });
  });
}

const HOME_SHOTS = [
  { name: "home-desktop", width: 1280, height: 900 },
  { name: "home-mobile", width: 390, height: 844 },
] as const;

for (const shot of HOME_SHOTS) {
  test(`capture ${shot.name}`, async ({ page }) => {
    await page.setViewportSize({ width: shot.width, height: shot.height });
    await page.goto("/");
    await loadEverything(page);
    // CountUp runs for 1.2s; wait it out so the capture shows the final figures.
    await page.waitForTimeout(2200);
    await page.screenshot({
      path: `docs/screenshots/${shot.name}.jpg`,
      quality: 70,
      fullPage: true,
    });
  });
}

/** Phase 3: one page of each kind, for the owner's review. */
const PAGE_SHOTS = [
  { name: "about", path: "/about-us" },
  { name: "service", path: "/overseas-recruitment" },
  { name: "gallery", path: "/gallery" },
  { name: "documents", path: "/legal-documents" },
  { name: "contact", path: "/contact-us" },
  { name: "job-order", path: "/job-order-form" },
  { name: "blog", path: "/blog" },
  { name: "post", path: "/blog/what-a-demand-letter-should-say" },
] as const;

for (const shot of PAGE_SHOTS) {
  for (const [size, width, height] of [
    ["desktop", 1280, 900],
    ["mobile", 390, 844],
  ] as const) {
    test(`capture ${shot.name}-${size}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(shot.path);
      await loadEverything(page);
      await page.waitForTimeout(1500);
      await page.screenshot({
        path: `docs/screenshots/${shot.name}-${size}.jpg`,
        quality: 70,
        fullPage: true,
      });
    });
  }
}
