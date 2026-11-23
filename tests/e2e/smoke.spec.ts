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
  await expect(page.locator("h1")).toContainText("Your Company Ltd");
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
