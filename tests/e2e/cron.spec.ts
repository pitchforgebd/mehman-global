import { expect, test } from "@playwright/test";

/**
 * The cron dispatcher — docs/13 section 7, Phase 8b. No session involved at
 * all: cPanel's scheduler calls this over plain HTTP with one shared
 * header, so this suite hits the route directly rather than driving a
 * signed-in page. `CRON_SECRET` is read from the same `.env` the dev server
 * runs against (`tests/e2e/helpers/valid-env`-style fixtures are for unit
 * tests; here the running app's own env is what the route checks against).
 */
const CRON_SECRET = process.env.CRON_SECRET ?? "";

test.describe("the cron dispatcher", () => {
  test("refuses a request with no secret", async ({ request, baseURL }) => {
    const response = await request.get(`${baseURL}/api/cron/emails`);
    expect(response.status()).not.toBe(200);
  });

  test("refuses a request with the wrong secret", async ({ request, baseURL }) => {
    const response = await request.get(`${baseURL}/api/cron/emails`, {
      headers: { "x-cron-secret": "the-wrong-secret-entirely" },
    });
    expect(response.status()).toBe(401);
  });
});

test.describe("the cron dispatcher, with the real secret", () => {
  test.skip(!CRON_SECRET, "CRON_SECRET is not set for this run");

  test("404s on an unknown job name, even with the right secret", async ({ request, baseURL }) => {
    const response = await request.get(`${baseURL}/api/cron/not-a-real-job`, {
      headers: { "x-cron-secret": CRON_SECRET },
    });
    expect(response.status()).toBe(404);
  });

  test("runs each known job and returns its summary", async ({ request, baseURL }) => {
    for (const job of ["emails", "cleanup", "retention", "scheduled-posts"]) {
      const response = await request.get(`${baseURL}/api/cron/${job}`, {
        headers: { "x-cron-secret": CRON_SECRET },
      });
      expect(response.status(), `job: ${job}`).toBe(200);
      const body = await response.json();
      expect(body).toBeTruthy();
    }
  });
});
