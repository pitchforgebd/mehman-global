import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { TEST_PASSWORD, disconnect, resetTestUsers, scopeFor, type TestUsers } from "./helpers/db";

/**
 * Admin accessibility audit — docs/16's own checklist ("axe: 0 violations on
 * key pages and admin forms"), docs/14 Phase 10.
 *
 * Every public template already has its own axe test (`home.spec.ts`,
 * `blog.spec.ts`, `sections.spec.ts`, `forms.spec.ts`, `popups.spec.ts`,
 * `styleguide.spec.ts`, `routes.spec.ts`) — the real, confirmed gap this
 * phase closes is that not one admin screen had ever been checked. One
 * screen per admin module, signed in as Super Admin (the one role that can
 * reach every screen), rather than every screen: this is a representative
 * sweep for a shell and a component set shared across the whole admin, not
 * an exhaustive one — a violation in a shared component (`Field`, `DataTable`,
 * the shell's own nav) would show up on any of these.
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
  await expect(page).toHaveURL(/\/admin$/);
}

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const summary = results.violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help} [${v.nodes.length} node(s)] ` +
      v.nodes.map((n) => `${n.target.join(" ")} — ${n.any[0]?.message ?? ""}`).join(" | "),
  );
  expect(summary, summary.join("\n")).toEqual([]);
}

const SCREENS: ReadonlyArray<{ readonly name: string; readonly path: string }> = [
  { name: "dashboard", path: "/admin" },
  { name: "pages list", path: "/admin/pages" },
  { name: "posts list", path: "/admin/posts" },
  { name: "leads inquiries", path: "/admin/leads/inquiries" },
  { name: "media library", path: "/admin/media" },
  { name: "documents", path: "/admin/documents" },
  { name: "gallery", path: "/admin/gallery" },
  { name: "hero slides", path: "/admin/hero-slides" },
  { name: "welcome popup", path: "/admin/welcome-popup" },
  { name: "job categories", path: "/admin/job-categories" },
  { name: "employer solutions", path: "/admin/employer-solutions" },
  { name: "countries", path: "/admin/countries" },
  { name: "videos", path: "/admin/videos" },
  { name: "clients", path: "/admin/clients" },
  { name: "company documents", path: "/admin/company-documents" },
  { name: "menus", path: "/admin/menus" },
  { name: "users", path: "/admin/users" },
  { name: "roles", path: "/admin/roles" },
  { name: "audit log", path: "/admin/audit-log" },
  { name: "general settings", path: "/admin/settings/general" },
  { name: "SEO overview", path: "/admin/seo/overview" },
  { name: "SEO defaults", path: "/admin/seo/defaults" },
  { name: "redirects", path: "/admin/seo/redirects" },
];

for (const screen of SCREENS) {
  test(`${screen.name} has no axe violations`, async ({ page }) => {
    await signIn(page, users.super);
    await page.goto(screen.path);
    await page.waitForTimeout(300);
    await expectNoViolations(page);
  });
}

test("a page editor's three tabs have no axe violations", async ({ page }) => {
  await signIn(page, users.super);
  await page.goto("/admin/pages");
  await page.getByRole("link", { name: "About Us" }).click();

  for (const tab of ["Content", "SEO", "Settings"] as const) {
    await page.getByRole("link", { name: tab, exact: true }).click();
    await page.waitForTimeout(300);
    await expectNoViolations(page);
  }
});
