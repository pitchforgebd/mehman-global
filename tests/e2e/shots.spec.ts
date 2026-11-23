import { test } from "@playwright/test";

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

test("capture home-desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await page.waitForTimeout(600);
  await page.screenshot({ path: "docs/screenshots/home-desktop.png", fullPage: true });
});
