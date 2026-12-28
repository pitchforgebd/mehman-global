import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { deleteInquiriesFrom, deleteJobOrdersFor } from "./helpers/db";
import { answerCaptcha } from "./helpers/forms";

/** The forms — docs/10 sections 2 and 3. Submission is real as of Phase 8a. */

test.describe("short forms", () => {
  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });

    test("cannot submit natively and leak details into the URL", async ({ page }) => {
      await page.goto("/contact-us");
      // The form arrives in a streamed block that stays hidden without scripts,
      // so this reads the markup: whatever becomes visible must ship disabled.
      await expect(page.locator('button[type="submit"]')).toHaveAttribute("disabled", "");
    });

    for (const path of ["/candidate-cv-form", "/job-order-form", "/contact-us"]) {
      test(`${path} says how to reach the agency instead of an empty box`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByText(/This form needs JavaScript/)).toBeVisible();
        await expect(page.locator("main [aria-busy]").first()).toBeHidden();
      });
    }
  });

  test("an empty contact form shows errors and sends nothing", async ({ page }) => {
    await page.goto("/contact-us");
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(page.getByText("Enter your full name")).toBeVisible();
    await expect(page.getByText("Please agree before sending this")).toBeVisible();
    await expect(page.getByLabel(/Full name/)).toHaveAttribute("aria-invalid", "true");
  });

  test("a valid contact form sends and shows a thank-you", async ({ page }) => {
    const email = `e2e-contact-${Date.now()}@example.com`;
    try {
      await page.goto("/contact-us");
      await page.getByLabel(/Full name/).fill("Rafiqul Islam");
      await page.getByLabel(/^Email/).fill(email);
      await page.getByLabel(/Subject/).fill("Welders");
      await page.getByLabel(/^Message/).fill("We need forty welders in March.");
      await answerCaptcha(page);
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: "Send message" }).click();

      await expect(page.getByText("Thank you — this has been sent")).toBeVisible();
    } finally {
      await deleteInquiriesFrom(email);
    }
  });

  test("the CV form requires a file and refuses the wrong kind", async ({ page }) => {
    await page.goto("/candidate-cv-form");
    const submit = page.getByRole("button", { name: "Submit CV" });
    await submit.click();
    await expect(page.getByText("Attach your CV")).toBeVisible();

    await page.getByLabel(/Your CV/).setInputFiles({
      name: "cv.exe",
      mimeType: "application/octet-stream",
      buffer: Buffer.from("x"),
    });
    await submit.click();
    await expect(page.getByText("cv.exe is not a PDF, DOC, DOCX, JPG or PNG file")).toBeVisible();
  });

  test("the candidate CV page renders its form", async ({ page }) => {
    await page.goto("/candidate-cv-form");
    await expect(page.getByRole("combobox", { name: /^Trade/ })).toBeVisible();
    await expect(page.getByLabel(/^Preferred country/)).toBeVisible();
  });

  test("a form whose code never arrives gives the phone number instead", async ({ page }) => {
    // Everything a page needs to start is in its HTML; the form's own file is not.
    const html = await (await page.request.get("/candidate-cv-form")).text();
    await page.route("**/_next/static/chunks/*.js*", async (route) => {
      const name = new URL(route.request().url()).pathname;
      const response = await route.fetch();
      const body = await response.text();
      if (!html.includes(name) || body.includes("Certificates, countries you have worked in")) {
        await route.abort();
      } else await route.fulfill({ response, body });
    });
    await page.goto("/candidate-cv-form");
    await expect(page.getByText("The form did not load.")).toBeVisible();
    await expect(page.locator("main").getByRole("link", { name: /@/ })).toBeVisible();
  });
});

test("the home page consultation form stays readable on the dark band", async ({ page }) => {
  // The card is paper inside an inverse section: the states after submitting
  // are where the dark-band colours would leak back in.
  const email = `e2e-consultation-${Date.now()}@example.com`;
  try {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const form = page.locator("#consultation");
    await form.getByLabel(/Full name/).fill("Rafiqul Islam");
    await form.getByLabel(/Business email/).fill(email);
    await form.getByLabel(/Phone or WhatsApp/).fill("+880 1700 000000");
    await form.getByLabel(/Service needed/).selectOption("Overseas recruitment");
    await form.getByLabel(/Requirement/).fill("Forty welders for March.");
    await answerCaptcha(form);
    await form.getByRole("checkbox").check();
    await form.getByRole("button", { name: "Request a consultation" }).click();
    await expect(form.getByText("Thank you — this has been sent")).toBeVisible();
    await page.waitForTimeout(400);

    const results = await new AxeBuilder({ page })
      .include("#consultation")
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  } finally {
    await deleteInquiriesFrom(email);
  }
});

async function fillEmployer(page: Page, company = "Al Noor Contracting") {
  await page.getByLabel(/Company name/).fill(company);
  await page.getByLabel(/Country of deployment/).selectOption("Saudi Arabia");
  await page.getByLabel(/Contact person/).fill("Rafiqul Islam");
  await page.getByLabel(/Business email/).fill("rafiq@example.com");
  await page.getByLabel(/Phone or WhatsApp/).fill("+880 1700 000000");
}

async function fillRow(page: Page, index: number, quantity: string) {
  await page
    .getByLabel(/^Trade and grade/)
    .nth(index)
    .fill(`Welder ${index + 1}`);
  await page
    .getByLabel(/^Headcount/)
    .nth(index)
    .fill(quantity);
  await page
    .getByLabel(/^Monthly salary/)
    .nth(index)
    .fill("SAR 1800");
}

const next = (page: Page) => page.getByRole("button", { name: "Continue" }).click();

test.describe("job order", () => {
  // Reveals inert: stepping through changes the page height, so axe would
  // otherwise measure the closing band part-way through its fade-in.
  test.use({ reducedMotion: "reduce" });

  test.beforeEach(async ({ page }) => {
    await page.goto("/job-order-form");
    await expect(page.getByLabel(/Company name/)).toBeVisible();
  });

  test("will not advance past an invalid step", async ({ page }) => {
    await next(page);

    await expect(page.getByText("Enter the company name")).toBeVisible();
    await expect(page.getByLabel(/Company name/)).toBeVisible();
    await expect(page.getByTestId("job-order-total")).toHaveCount(0);
  });

  test("totals the headcount across added rows", async ({ page }) => {
    await fillEmployer(page);
    await next(page);

    await fillRow(page, 0, "4");
    await page.getByRole("button", { name: "Add another trade" }).click();
    await fillRow(page, 1, "6");
    await expect(page.getByTestId("job-order-total")).toHaveText("10");

    await page.getByRole("button", { name: "Duplicate this trade" }).nth(1).click();
    await expect(page.getByTestId("job-order-total")).toHaveText("16");

    await page.getByRole("button", { name: "Remove this trade" }).nth(0).click();
    await expect(page.getByTestId("job-order-total")).toHaveText("12");
  });

  test("keeps what was typed across a reload", async ({ page }) => {
    await fillEmployer(page);
    await next(page);
    await fillRow(page, 0, "7");

    await page.reload();

    await expect(page.getByLabel(/Company name/)).toHaveValue("Al Noor Contracting");
    await next(page);
    await expect(page.getByTestId("job-order-total")).toHaveText("7");
  });

  test("reaches review and submits, showing the real reference number", async ({ page }) => {
    const company = `E2E Job Order Co ${Date.now()}`;
    try {
      await fillEmployer(page, company);
      await next(page);
      await fillRow(page, 0, "3");
      await next(page);
      await next(page);
      await next(page);

      await expect(page.getByRole("heading", { name: /Manpower — 3 in total/ })).toBeVisible();

      await page.getByRole("button", { name: "Submit job order" }).click();
      await expect(page.getByText("Please agree before sending this")).toBeVisible();

      await answerCaptcha(page);
      await page.getByRole("checkbox").check();
      await page.getByRole("button", { name: "Submit job order" }).click();
      await expect(page.getByText("Thank you — this has been sent")).toBeVisible();
      await expect(page.getByText(/^JO-\d{4}-\d{6}$/)).toBeVisible();
    } finally {
      await deleteJobOrdersFor(company);
    }
  });

  test("refuses the wrong kind of document and keeps files out of the draft", async ({ page }) => {
    await fillEmployer(page);
    await next(page);
    await fillRow(page, 0, "3");
    await next(page);
    await next(page);

    const picker = page.getByLabel(/^Demand letter/);
    await picker.setInputFiles({ name: "a.exe", mimeType: "x/y", buffer: Buffer.from("x") });
    await expect(page.getByText("a.exe is not a PDF, DOC, DOCX, JPG or PNG file")).toBeVisible();

    await picker.setInputFiles({
      name: "demand.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("x"),
    });
    await expect(page.getByText("demand.pdf")).toBeVisible();
    const draft = await page.evaluate(() => window.sessionStorage.getItem("mgs.job-order.draft"));
    expect(draft).not.toContain("demand.pdf");
  });

  test("every step passes axe", async ({ page }) => {
    test.slow();
    const check = async (label: string) => {
      // The step rail's colour transition has to finish before it is measured.
      await page.waitForTimeout(400);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      const summary = results.violations.map((v) => {
        const nodes = v.nodes.map((n) => `${n.target.join(" ")} ${n.failureSummary}`);
        return `${label} — ${v.id}: ${nodes.join(" | ")}`;
      });
      expect(summary, summary.join("\n")).toEqual([]);
    };

    await check("step 1");
    await fillEmployer(page);
    await next(page);
    await check("step 2");
    await fillRow(page, 0, "3");
    for (const step of ["step 3", "step 4", "step 5"]) {
      await next(page);
      await check(step);
    }
  });
});
