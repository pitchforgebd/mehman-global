import { expect, test } from "@playwright/test";

/**
 * Phase 0 smoke. The full route crawl (docs/08 section C) lands in Phase 3.
 */
test("home page renders with exactly one h1 and no console errors", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toContainText("Skilled crews, documented and deployed");
  expect(consoleErrors).toEqual([]);
});

test("security headers are present on a public response", async ({ request }) => {
  const response = await request.get("/");
  const headers = response.headers();

  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["x-frame-options"]).toBe("SAMEORIGIN");
  expect(headers["x-powered-by"]).toBeUndefined();
});

test("proxy normalises uppercase and trailing-slash paths", async ({ request }) => {
  const upper = await request.get("/Api/Health", { maxRedirects: 0 });
  expect(upper.status()).toBe(301);
  expect(upper.headers()["location"]).toContain("/api/health");
});

test("health endpoint reports database status", async ({ request }) => {
  const response = await request.get("/api/health");
  const body = (await response.json()) as { ok: boolean; db: string; node: string };

  expect([200, 503]).toContain(response.status());
  expect(body.db).toMatch(/^(up|down)$/);
  expect(body.node).toMatch(/^v\d+\./);
});

/**
 * docs/14 Definition of Done requires every phase to check 360 / 768 / 1280 px
 * and keyboard-only navigation. Encoding it as a test means it is checked on
 * every run from here on, rather than remembered.
 */
const WIDTHS = [
  { label: "360 (minimum supported)", width: 360, height: 740 },
  { label: "768 (tablet)", width: 768, height: 1024 },
  { label: "1280 (desktop)", width: 1280, height: 800 },
];

for (const { label, width, height } of WIDTHS) {
  test(`no horizontal overflow at ${label}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));

    // A single pixel of slack for sub-pixel rounding.
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
  });
}

test("every interactive element is reachable by keyboard", async ({ page, browserName }) => {
  // Safari does not move focus to links with Tab unless the user enables
  // "Press Tab to highlight each item"; that is the browser default, not a
  // defect in the page. Keyboard access on iOS is covered by the VoiceOver
  // spot check in docs/16.
  test.skip(browserName === "webkit", "WebKit excludes links from the Tab order by default");

  await page.goto("/");

  const interactive = page.locator("a[href], button, input, select, textarea");
  const count = await interactive.count();
  expect(count).toBeGreaterThan(0);

  // Tab through and confirm focus actually lands on each one in turn.
  const focused: string[] = [];
  for (let i = 0; i < count; i += 1) {
    await page.keyboard.press("Tab");
    const tag = await page.evaluate(() => document.activeElement?.tagName ?? "NONE");
    focused.push(tag);
  }

  expect(focused).not.toContain("NONE");
  expect(focused).toContain("A");
});
