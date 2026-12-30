import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deleteJobOrdersFor,
  disconnect,
  findEmailLogFor,
  insertTestJobOrder,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";

/**
 * The Job Orders admin module — docs/10 section 6, Phase 8b. The lead
 * itself is seeded directly (`insertTestJobOrder`); the public submission
 * pipeline, including the original PDF generation, is
 * `forms-submission.spec.ts`'s subject. This file covers what the admin can
 * do with a job order once it exists, including regenerating its PDF from
 * scratch (the seeded row starts with none).
 */
test.describe.configure({ mode: "serial" });

let users: TestUsers;
const email = "e2e-joborder-lead@example.test";
const companyName = "E2E Desert Build LLC";

test.beforeEach(async ({ context }, testInfo) => {
  await context.clearCookies();
  users = await resetTestUsers(scopeFor(testInfo));
  await deleteJobOrdersFor(companyName);
});

test.afterAll(async () => {
  await deleteJobOrdersFor(companyName);
  await disconnect();
});

async function signIn(page: Page, signInEmail: string) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(signInEmail);
  await page.getByLabel(/^Password/).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  // Leaving before the session cookie arrives lands back on the login page.
  await expect(page).toHaveURL(/\/admin$/);
}

test("the list finds a seeded job order and opens its detail page", async ({ page }) => {
  await insertTestJobOrder({ email, companyName });
  await signIn(page, users.super);
  await page.goto("/admin/leads/job-orders");

  await expect(page.getByRole("heading", { name: "Job Orders", level: 1 })).toBeVisible();
  const row = page.getByRole("link", { name: /^JO-E2E-/ });
  await expect(row).toBeVisible();
  await row.click();

  await expect(page.getByRole("heading", { level: 1 })).toContainText(companyName);
});

test("status, assign, note, reply and regenerating the PDF all work", async ({ page }) => {
  const id = await insertTestJobOrder({ email, companyName });
  await signIn(page, users.super);
  await page.goto(`/admin/leads/job-orders/${id}`);

  // No PDF yet — the seeded row starts with none.
  await expect(page.getByText("Download PDF")).toHaveCount(0);

  await page.getByLabel("Status").selectOption("WON");
  await page.getByRole("button", { name: "Save" }).first().click();
  await expect(page.getByText("Status updated.")).toBeVisible();

  await page.getByLabel("Assigned to").selectOption({ label: "E2E Super" });
  await page.getByRole("button", { name: "Save" }).nth(1).click();
  await expect(page.getByText("Assignee updated.")).toBeVisible();

  await page.getByLabel("Add a note").fill("Confirmed the requirement by phone.");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("Note added.")).toBeVisible();

  await page.getByLabel("Reply by email").fill("Your job order is confirmed.");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(
    page.getByText(/^Nothing was sent: the site has no e-mail settings yet/),
  ).toBeVisible();

  const mail = await findEmailLogFor("job_order", id);
  expect(mail).not.toBeNull();
  expect(mail?.toAddress).toBe(email);

  await page.getByRole("button", { name: "Regenerate PDF" }).click();
  await expect(page.getByText("PDF regenerated.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: "Download PDF" })).toBeVisible();
});

test("CSV export is reachable with the right permission and returns a CSV", async ({
  page,
  request,
}) => {
  await insertTestJobOrder({ email, companyName });
  await signIn(page, users.super);

  const response = await request.get("/api/leads/job-orders/export", {
    headers: {
      cookie: (await page.context().cookies()).map((c) => `${c.name}=${c.value}`).join("; "),
    },
  });
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/csv");
  // Behind the mark that tells Excel it is UTF-8.
  const body = (await response.text()).replace(/^\uFEFF/, "");
  expect(
    body.startsWith(
      "Reference,Company,Contact person,Country,Headcount,Status,Assigned to,Submitted",
    ),
  ).toBe(true);
});
