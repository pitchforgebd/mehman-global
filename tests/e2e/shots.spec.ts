import { test } from "@playwright/test";

// Full-page captures run with reduced motion. The scroll-driven reveals mean
// anything below the fold is mid-animation in a stitched screenshot, so this
// renders the same page with the reveals inert rather than a page of blanks.
test.use({ reducedMotion: "reduce" });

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
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `docs/screenshots/${shot.name}.png`, fullPage: true });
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
    // CountUp runs for 1.2s; wait it out so the capture shows the final figures.
    await page.waitForTimeout(2200);
    await page.screenshot({ path: `docs/screenshots/${shot.name}.png`, fullPage: true });
  });
}
