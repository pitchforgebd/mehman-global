import { expect, test, type Page } from "@playwright/test";

import {
  TEST_PASSWORD,
  deleteInquiriesFrom,
  disconnect,
  findEmailLogFor,
  insertTestInquiry,
  resetTestUsers,
  scopeFor,
  userByEmail,
  type TestUsers,
} from "./helpers/db";

/**
 * The Inquiries admin module — docs/10 section 6, Phase 8b. The lead itself
 * is seeded directly (`insertTestInquiry`); the public submission pipeline
 * that would otherwise create one is `forms-submission.spec.ts`'s subject.
 */
test.describe.configure({ mode: "serial" });

let users: TestUsers;
const email = "e2e-inquiry-lead@example.test";

test.beforeEach(async ({ context }, testInfo) => {
  await context.clearCookies();
  users = await resetTestUsers(scopeFor(testInfo));
  await deleteInquiriesFrom(email);
});

test.afterAll(async () => {
  await deleteInquiriesFrom(email);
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

test("the list finds a seeded inquiry and opens its detail page", async ({ page }) => {
  await insertTestInquiry({ email, name: "Rashida Khatun" });
  await signIn(page, users.super);
  await page.goto("/admin/leads/inquiries");

  await expect(page.getByRole("heading", { name: "Inquiries", level: 1 })).toBeVisible();
  const row = page.getByRole("link", { name: "Rashida Khatun" });
  await expect(row).toBeVisible();
  await row.click();

  await expect(page.getByRole("heading", { name: "Rashida Khatun", level: 1 })).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
});

test("changing status, assigning, noting, replying and marking spam all persist", async ({
  page,
}) => {
  const id = await insertTestInquiry({ email, name: "Karim Uddin" });
  const actor = await userByEmail(users.super);
  await signIn(page, users.super);
  await page.goto(`/admin/leads/inquiries/${id}`);

  await page.getByLabel("Status").selectOption("QUOTED");
  await page.getByRole("button", { name: "Save" }).first().click();
  await expect(page.getByText("Status updated.")).toBeVisible();
  await expect(page.getByText("QUOTED").first()).toBeVisible();

  await page.getByLabel("Assigned to").selectOption({ label: "E2E Super" });
  await page.getByRole("button", { name: "Save" }).nth(1).click();
  await expect(page.getByText("Assignee updated.")).toBeVisible();

  await page.getByLabel("Add a note").fill("Called and confirmed the requirement.");
  await page.getByRole("button", { name: "Add note" }).click();
  await expect(page.getByText("Note added.")).toBeVisible();
  await expect(page.getByText("Called and confirmed the requirement.")).toBeVisible();

  await page.getByLabel("Reply by email").fill("Thanks for your inquiry — we will be in touch.");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(
    page.getByText(/^Nothing was sent: the site has no e-mail settings yet/),
  ).toBeVisible();

  const mail = await findEmailLogFor("inquiry", id);
  expect(mail).not.toBeNull();
  expect(mail?.toAddress).toBe(email);

  await page.getByRole("button", { name: "Mark as spam" }).click();
  await expect(page.getByText("Marked as spam.")).toBeVisible();
  await expect(page.getByText("SPAM").first()).toBeVisible();

  expect(actor).not.toBeNull();
});

test("CSV export is reachable with the right permission and returns a CSV", async ({
  page,
  request,
}) => {
  await insertTestInquiry({ email, name: "Export Target" });
  await signIn(page, users.super);

  const response = await request.get("/api/leads/inquiries/export", {
    headers: {
      cookie: (await page.context().cookies()).map((c) => `${c.name}=${c.value}`).join("; "),
    },
  });
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/csv");
  // Behind the mark that tells Excel it is UTF-8.
  const body = (await response.text()).replace(/^\uFEFF/, "");
  expect(body.startsWith("Name,Email,Company,Type,Subject,Status,Assigned to,Submitted")).toBe(
    true,
  );
});
