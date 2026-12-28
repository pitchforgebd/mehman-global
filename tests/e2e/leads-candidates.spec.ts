import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deleteCandidatesFrom,
  disconnect,
  resetTestUsers,
  scopeFor,
  seedCandidate,
  type TestUsers,
} from "./helpers/db";

/**
 * The Candidates lead-admin module — docs/10 section 6, Phase 8b. Rows are
 * seeded directly (`seedCandidate`) rather than submitted through the public
 * form, since this suite is about the admin screens, not the pipeline 8a
 * already covers in `tests/e2e/forms-submission.spec.ts`.
 */
test.describe.configure({ mode: "serial" });

let users: TestUsers;

test.beforeEach(async ({ context, page }, testInfo) => {
  await context.clearCookies();
  users = await resetTestUsers(scopeFor(testInfo));
  await page.setViewportSize({ width: 1280, height: 900 });
});

test.afterAll(async () => {
  await disconnect();
});

async function signIn(page: Page, email: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  // Leaving before the session cookie arrives lands back on the login page.
  await expect(page).toHaveURL(/\/admin$/);
}

/** Each of the detail page's several forms is scoped by its own hidden `intent` field. */
function formFor(page: Page, intent: string) {
  return page.locator(`form:has(input[name="intent"][value="${intent}"])`);
}

test.describe("the candidates admin", () => {
  test("lists a seeded candidate and the search filter narrows to it", async ({ page }) => {
    const email = "e2e-candidate-list@example.com";
    await deleteCandidatesFrom(email);
    await seedCandidate({ email, fullName: "E2E List Candidate", position: "Welder" });

    await signIn(page, users.super);
    await page.goto("/admin/leads/candidates");
    await expect(page.getByRole("heading", { name: "Candidates", level: 1 })).toBeVisible();
    await expect(page.getByRole("link", { name: "E2E List Candidate" })).toBeVisible();

    await page.getByLabel("Search").fill("E2E List Candidate");
    await page.getByLabel("Search").press("Enter");
    await expect(page.getByRole("link", { name: "E2E List Candidate" })).toBeVisible();

    await expect(page).toHaveURL(/q=E2E/);
    await page.getByLabel("Search").fill("Nobody matches this");
    await page.getByLabel("Search").press("Enter");
    await expect(page.getByText("No application matches that")).toBeVisible();

    await deleteCandidatesFrom(email);
  });

  test("the detail page: status, assignment, a note, a rating, and marking spam", async ({
    page,
  }) => {
    const email = "e2e-candidate-detail@example.com";
    await deleteCandidatesFrom(email);
    const candidate = await seedCandidate({
      email,
      fullName: "E2E Detail Candidate",
      position: "Welder",
    });

    await signIn(page, users.super);
    await page.goto(`/admin/leads/candidates/${candidate.id}`);
    await expect(
      page.getByRole("heading", { name: "E2E Detail Candidate", level: 1 }),
    ).toBeVisible();

    await formFor(page, "status").getByLabel("Status").selectOption("SHORTLISTED");
    await formFor(page, "status").getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Status changed to Shortlisted.")).toBeVisible();

    await formFor(page, "assign").getByLabel("Assigned to").selectOption({ label: "E2E Super" });
    await formFor(page, "assign").getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Assignee updated.")).toBeVisible();

    await formFor(page, "rate").getByLabel("Rating").selectOption("4");
    await formFor(page, "rate").getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Rating saved.")).toBeVisible();

    await formFor(page, "note").getByLabel("Add a note").fill("Called, promising candidate.");
    await formFor(page, "note").getByRole("button", { name: "Add note" }).click();
    await expect(page.getByText("Note added.")).toBeVisible();
    await expect(page.getByText("Called, promising candidate.")).toBeVisible();

    // The CV preview points at the permission-checked download route, not a
    // guessable storage path.
    await expect(page.locator('iframe[title$="\'s CV"]')).toHaveAttribute(
      "src",
      /^\/api\/private\//,
    );

    await formFor(page, "spam").getByRole("button", { name: "Mark as spam" }).click();
    await expect(page.getByText("Marked as spam.")).toBeVisible();

    await deleteCandidatesFrom(email);
  });

  test("the CSV export is denied without leads:export and succeeds with it", async ({ page }) => {
    const email = "e2e-candidate-export@example.com";
    await deleteCandidatesFrom(email);
    await seedCandidate({ email, fullName: "E2E Export Candidate", position: "Welder" });

    // `page.request` shares the browser context's cookies, so each sign-in
    // below is reflected in the request that follows it.
    await signIn(page, users.viewer);
    const denied = await page.request.get("/api/leads/candidates/export");
    expect(denied.status()).toBe(403);

    await page.context().clearCookies();
    await signIn(page, users.super);
    const allowed = await page.request.get("/api/leads/candidates/export?q=E2E+Export+Candidate");
    expect(allowed.status()).toBe(200);
    expect(allowed.headers()["content-type"]).toContain("text/csv");
    const body = await allowed.text();
    expect(body).toContain("E2E Export Candidate");

    await deleteCandidatesFrom(email);
  });
});
