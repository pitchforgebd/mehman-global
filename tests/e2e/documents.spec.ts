import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { strToU8, zipSync } from "fflate";

import {
  TEST_PASSWORD,
  deleteDocumentsLike,
  disconnect,
  resetTestUsers,
  scopeFor,
  type TestUsers,
} from "./helpers/db";

/**
 * Office spreadsheets (CSV/XLSX) under Admin > Documents.
 *
 * The story the owner described: a staff member with the Documents Manager role
 * adds a sheet with a title and a date, it opens as a table, they correct a
 * cell and mark it, and an admin opening the same file sees exactly that. Then
 * the file can be deleted. The role is the other half: a Viewer is refused the
 * screen outright, and the sheet is never on the public site.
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

/** A small, real .xlsx: two sheets, a shared string, a number, a date and a formula. */
function workbook(): Buffer {
  const xml = (body: string) => strToU8(`<?xml version="1.0"?>${body}`);
  return Buffer.from(
    zipSync({
      "xl/workbook.xml": xml(
        `<workbook xmlns:r="x"><sheets><sheet name="Payroll" sheetId="1" r:id="rId1"/><sheet name="Leave" sheetId="2" r:id="rId2"/></sheets></workbook>`,
      ),
      "xl/_rels/workbook.xml.rels": xml(
        `<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>`,
      ),
      "xl/sharedStrings.xml": xml(
        `<sst><si><t>Name</t></si><si><t>Amount</t></si><si><t>Rahim Uddin</t></si><si><t>Karim</t></si></sst>`,
      ),
      "xl/styles.xml": xml(
        `<styleSheet><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>`,
      ),
      "xl/worksheets/sheet1.xml": xml(
        `<worksheet><sheetData>` +
          `<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="inlineStr"><is><t>Paid on</t></is></c></row>` +
          `<row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><f>600+600</f><v>1200</v></c><c r="C2" s="1"><v>46000</v></c></row>` +
          `<row r="3"><c r="A3" t="s"><v>3</v></c><c r="B3"><v>1100</v></c></row>` +
          `</sheetData></worksheet>`,
      ),
      "xl/worksheets/sheet2.xml": xml(
        `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Days off</t></is></c></row></sheetData></worksheet>`,
      ),
    }),
  );
}

test("a Viewer is refused the Documents screen and its files", async ({ page }) => {
  await signIn(page, users.viewer);
  await page.goto("/admin/documents");
  await expect(page.getByText("This section is not part of your role")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add document" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Documents", exact: true })).toHaveCount(0);

  // The write endpoints refuse a caller without the permission too, with the
  // site's own cookie and origin, not only a hidden button.
  const attempt = await page.request.post("/api/documents", {
    headers: { origin: new URL(page.url()).origin },
    data: {
      title: "Sneaky",
      docDate: "2026-12-01",
      sourceFormat: "CSV",
      originalName: "s.csv",
      sheets: [{ name: "S", rows: [["a"]], marks: {} }],
    },
  });
  expect(((await attempt.json()) as { ok: boolean }).ok).toBe(false);
});

test("an HR user adds a sheet, edits and marks it, and an admin sees the same file; then it is deleted", async ({
  browser,
  page,
}, testInfo) => {
  const scope = scopeFor(testInfo);
  const title = `E2E ${scope} payroll`;
  await deleteDocumentsLike(`E2E ${scope}`);

  /* ── HR adds an XLSX ───────────────────────────────────────────────────── */
  await signIn(page, users.hr);
  await page.goto("/admin/documents");
  await expect(page.getByRole("heading", { name: "Documents", level: 1 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Gallery" })).toHaveCount(0);

  await page.getByRole("button", { name: "Add document" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("File").setInputFiles({
    name: "payroll.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("nope"),
  });
  await expect(dialog.getByText("Choose a .csv or .xlsx file.")).toBeVisible();

  await dialog.getByLabel("File").setInputFiles({
    name: "payroll-dec.xlsx",
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer: workbook(),
  });
  await expect(dialog.getByText(/2 sheets, 4 rows/)).toBeVisible();
  await dialog.getByLabel(/^Title/).fill(title);
  await dialog.getByLabel(/^Document date/).fill("2026-12-01");
  await dialog.getByRole("button", { name: "Add document" }).click();

  /* ── the table: columns, rows, values as shown, both sheets ────────────── */
  const grid = page.getByRole("grid");
  await expect(grid).toBeVisible();
  await expect(grid.getByRole("columnheader", { name: "C", exact: true })).toBeVisible();
  await expect(grid.getByRole("gridcell", { name: "Rahim Uddin" })).toBeVisible();
  await expect(grid.getByRole("gridcell", { name: "1200" })).toBeVisible();
  await expect(grid.getByRole("gridcell", { name: "2025-12-09" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Leave" })).toBeVisible();

  /* ── edit a cell by typing, mark it, save ──────────────────────────────── */
  await grid.getByRole("gridcell", { name: "1100" }).click();
  await page.keyboard.type("1150");
  // Enter commits and tries to move down; it is the last row, so the edited
  // cell stays the active one and is what the mark lands on.
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Mark yellow" }).click();
  await expect(grid.getByRole("gridcell", { name: /Yellow mark\. 1150/ })).toBeVisible();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();

  // A second tab edited the same file earlier would now be stale; keep a handle
  // on this document's address for the admin and the conflict check below.
  const address = page.url();

  /* ── an admin opens the same file and sees the same thing ──────────────── */
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await adminPage.setViewportSize({ width: 1280, height: 900 });
  await signIn(adminPage, users.super);
  await adminPage.goto(address);
  const adminGrid = adminPage.getByRole("grid");
  await expect(adminGrid.getByRole("gridcell", { name: /Yellow mark\. 1150/ })).toBeVisible();
  await expect(adminPage.getByRole("button", { name: "Delete file" })).toBeVisible();

  /* ── two people saving: the second is told, and loses nothing on screen ── */
  await adminGrid.getByRole("gridcell", { name: "Karim" }).click();
  await adminPage.keyboard.type("Karim Hossain");
  await adminPage.keyboard.press("Enter");
  await adminPage.getByRole("button", { name: "Save changes" }).click();
  await expect(adminPage.getByRole("button", { name: "Saved" })).toBeVisible();

  await grid.getByRole("gridcell", { name: "Rahim Uddin" }).click();
  await page.keyboard.type("Rahim U.");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "saved this document" })).toBeVisible();
  await expect(grid.getByRole("gridcell", { name: "Rahim U." })).toBeVisible();

  /* ── it is not on the public site ──────────────────────────────────────── */
  const publicTry = await adminPage.request.get("/documents");
  expect(publicTry.status()).toBe(404);

  /* ── HR can delete (their role includes it); the file is gone for everyone */
  await page.reload();
  await page.getByRole("button", { name: "Delete file" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete document" }).click();
  await expect(page).toHaveURL(/\/admin\/documents$/);
  await expect(page.getByRole("link", { name: title })).toHaveCount(0);

  // The page streams, so the status line is already 200; what matters is that
  // no table and no title come back for the deleted file.
  await adminPage.goto(address);
  await expect(adminPage.getByRole("heading", { name: title })).toHaveCount(0);
  await expect(adminPage.getByRole("grid")).toHaveCount(0);
  await adminContext.close();
});

test("a CSV opens as a table and a bad one is refused", async ({ page }, testInfo) => {
  const scope = scopeFor(testInfo);
  await deleteDocumentsLike(`E2E ${scope}`);
  await signIn(page, users.super);
  await page.goto("/admin/documents");
  await page.getByRole("button", { name: "Add document" }).first().click();
  const dialog = page.getByRole("dialog");

  await dialog.getByLabel("File").setInputFiles({
    name: "empty.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(""),
  });
  await expect(dialog.getByText("That file is empty.")).toBeVisible();

  await dialog.getByLabel("File").setInputFiles({
    name: "staff.csv",
    mimeType: "text/csv",
    buffer: Buffer.from('Name,Role\r\n"Rahim, M.",Welder\r\n=2+2,Driver\r\n'),
  });
  await expect(dialog.getByText(/1 sheet, 3 rows/)).toBeVisible();
  await dialog.getByLabel(/^Title/).fill(`E2E ${scope} staff`);
  await dialog.getByRole("button", { name: "Add document" }).click();

  const grid = page.getByRole("grid");
  await expect(grid.getByRole("gridcell", { name: "Rahim, M." })).toBeVisible();
  // The editor, with a table on screen, has no axe violations.
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations.map(
      (v) => `${v.id}: ${v.help} ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`,
    ),
  ).toEqual([]);

  // A formula in the file is kept as text, never run.
  await expect(grid.getByRole("gridcell", { name: "=2+2" })).toBeVisible();

  // The CSV download neutralises it for whoever opens the file next.
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download CSV" }).click(),
  ]);
  const text = await (await import("node:fs/promises")).readFile(await download.path(), "utf8");
  expect(text).toContain("'=2+2");

  await page.getByRole("button", { name: "Delete file" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete document" }).click();
  await expect(page).toHaveURL(/\/admin\/documents$/);
  await deleteDocumentsLike(`E2E ${scope}`);
});
