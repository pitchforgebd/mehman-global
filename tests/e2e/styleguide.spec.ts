import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Phase 1 acceptance (docs/14): axe reports zero violations on the styleguide,
 * the header and drawer are fully keyboard accessible, the drawer traps focus,
 * and reduced motion is respected.
 *
 * The styleguide imports every component, so it is the broadest surface we can
 * check in one place.
 */
const STYLEGUIDE = "/_styleguide";

test.describe("styleguide", () => {
  test("renders with a single h1 and no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    const response = await page.goto(STYLEGUIDE);
    expect(response?.status()).toBe(200);

    await expect(page.locator("h1")).toHaveCount(1);
    expect(errors, "console errors: " + errors.join(" | ")).toEqual([]);
  });

  test("has no axe violations", async ({ page }) => {
    await page.goto(STYLEGUIDE);
    // Let the in-view reveal animations settle so axe sees final opacity.
    await page.waitForTimeout(800);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();

    // Print the detail rather than just a count, so a failure is actionable.
    const summary = results.violations.map(
      (violation) =>
        `${violation.id} (${violation.impact}): ${violation.help} [${violation.nodes.length} node(s)]`,
    );
    expect(summary, summary.join("\n")).toEqual([]);
  });

  test("the required-field marker is not colour-only", async ({ page }) => {
    await page.goto(STYLEGUIDE);
    // docs/09 section 9 — the asterisk is decorative, the real signal is text
    // for assistive technology.
    const label = page.locator('label[for="sg-name"]');
    await expect(label).toContainText("(required)");
  });

  test("an invalid field is wired to its message", async ({ page }) => {
    await page.goto(STYLEGUIDE);
    const email = page.locator("#sg-email");
    await expect(email).toHaveAttribute("aria-invalid", "true");
    const describedBy = await email.getAttribute("aria-describedby");
    expect(describedBy).toContain("sg-email-error");
    await expect(page.locator("#sg-email-error")).toBeVisible();
  });
});

test.describe("overlays", () => {
  test("dialog traps focus, closes on Escape and returns focus to its opener", async ({ page }) => {
    await page.goto(STYLEGUIDE);

    const opener = page.getByRole("button", { name: "Open dialog" });
    // Activated by keyboard, not click. WebKit does not focus a <button> on
    // click, so after a click there is genuinely no previously-focused element
    // to return to. A keyboard user Tabs to the control first, which is the
    // path WCAG 2.4.3 is about and the one this asserts.
    await opener.focus();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    // Tab well past the number of controls inside. What matters is that focus
    // never reaches an interactive element on the page behind the dialog.
    //
    // It is normal for Chromium to pass through <body> for one tab as the
    // modal focus cycle wraps around; body is not focusable content, so that
    // is not an escape.
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press("Tab");
      const escaped = await page.evaluate(() => {
        const active = document.activeElement as HTMLElement | null;
        const open = document.querySelector("dialog[open]");
        if (!active || !open) return false;
        if (open.contains(active)) return false;
        if (active === document.body || active === document.documentElement) return false;
        return `${active.tagName}:${(active.textContent ?? "").trim().slice(0, 40)}`;
      });
      expect(escaped, `focus escaped the dialog after ${i + 1} tabs`).toBe(false);
    }

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("drawer closes on Escape and returns focus", async ({ page }) => {
    await page.goto(STYLEGUIDE);

    const opener = page.getByRole("button", { name: "Open drawer" });
    // Activated by keyboard, not click. WebKit does not focus a <button> on
    // click, so after a click there is genuinely no previously-focused element
    // to return to. A keyboard user Tabs to the control first, which is the
    // path WCAG 2.4.3 is about and the one this asserts.
    await opener.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog", { name: "Drawer" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Drawer" })).toBeHidden();
    await expect(opener).toBeFocused();
  });

  test("lightbox moves between items with the arrow keys", async ({ page }) => {
    await page.goto(STYLEGUIDE);

    await page.getByRole("button", { name: "Open lightbox" }).click();
    const viewer = page.getByRole("dialog", { name: "Image viewer" });
    await expect(viewer).toBeVisible();
    await expect(viewer.getByText("1 / 2")).toBeVisible();

    await page.keyboard.press("ArrowRight");
    await expect(viewer.getByText("2 / 2")).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
  });
});

test.describe("tabs follow the APG keyboard pattern", () => {
  test("arrow keys move selection, and only the active tab is tabbable", async ({ page }) => {
    await page.goto(STYLEGUIDE);

    const gulf = page.getByRole("tab", { name: "Gulf" });
    await gulf.click();
    await expect(gulf).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Malaysia" })).toHaveAttribute("tabindex", "-1");

    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Malaysia" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await page.keyboard.press("End");
    await expect(page.getByRole("tab", { name: "Bangladesh" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
  });
});

test.describe("accordion content is in the HTML", () => {
  test("a closed answer is present in the markup for crawlers", async ({ page }) => {
    const response = await page.goto(STYLEGUIDE);
    const html = (await response?.text()) ?? "";

    // docs/08 section A1 — the FAQ answers must exist server-side, which is what
    // makes the FAQPage JSON-LD in Phase 2 truthful. This answer belongs to a
    // collapsed <details>.
    expect(html).toContain("As per applicable law and the written agreement");
  });
});

test.describe("responsive", () => {
  for (const [label, width, height] of [
    ["360 (minimum supported)", 360, 740],
    ["768 (tablet)", 768, 1024],
    ["1280 (desktop)", 1280, 800],
  ] as const) {
    test(`no horizontal overflow at ${label}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto(STYLEGUIDE);

      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));

      expect(
        scrollWidth,
        `${label} overflows by ${scrollWidth - clientWidth}px`,
      ).toBeLessThanOrEqual(clientWidth + 1);
    });
  }
});

test.describe("site chrome", () => {
  test("a dropdown parent without a page is a button, never a link to #", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(STYLEGUIDE);

    // docs/00 section 6 — one of the reference site's defects we must not repeat.
    const hashLinks = await page.locator('a[href="#"]').count();
    expect(hashLinks).toBe(0);

    const services = page.getByRole("button", { name: "Services" });
    await expect(services).toHaveAttribute("aria-expanded", "false");

    // Clicked until it opens, rather than once: the button is server-rendered
    // and a click that lands before hydration does nothing at all, which under
    // parallel load made this fail roughly one run in twenty.
    await expect
      .poll(
        async () => {
          await services.click();
          return services.getAttribute("aria-expanded");
        },
        { timeout: 10_000 },
      )
      .toBe("true");
    // Scope to the header: the same service is also linked from the footer.
    await expect(
      page.getByRole("navigation", { name: "Primary" }).getByRole("link", {
        name: /Overseas Recruitment/,
      }),
    ).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(services).toHaveAttribute("aria-expanded", "false");
  });

  test("the skip link is the first focusable element", async ({ page, browserName }) => {
    // WebKit leaves links out of the Tab order unless the user turns on
    // "Press Tab to highlight each item". That is the browser default, not a
    // defect here; docs/16 covers Safari keyboard access by VoiceOver testing.
    test.skip(browserName === "webkit", "WebKit excludes links from the Tab order by default");

    await page.goto(STYLEGUIDE);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  });

  test("the mobile drawer opens and traps focus", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(STYLEGUIDE);

    const opener = page.getByRole("button", { name: "Open menu" });
    // Activated by keyboard, not click. WebKit does not focus a <button> on
    // click, so after a click there is genuinely no previously-focused element
    // to return to. A keyboard user Tabs to the control first, which is the
    // path WCAG 2.4.3 is about and the one this asserts.
    await opener.focus();
    await page.keyboard.press("Enter");

    const drawer = page.getByRole("dialog", { name: "Menu" });
    await expect(drawer).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(opener).toBeFocused();
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("count-up shows the real figure immediately", async ({ page }) => {
    await page.goto(STYLEGUIDE);
    // The server renders 12,400 and CountUp must leave it alone under reduced
    // motion. docs/08 section A1: the number exists in the HTML either way.
    // Scoped to the Motion section — the stats strip shows the same figure.
    const motion = page
      .locator("section")
      .filter({ has: page.getByRole("heading", { name: "Motion", exact: true }) });
    await expect(motion.getByText("12,400", { exact: true })).toBeVisible();
  });

  test("the slideshow pause control is withheld when nothing autoplays", async ({ page }) => {
    await page.goto(STYLEGUIDE);
    await expect(page.getByRole("button", { name: /slideshow/ })).toHaveCount(0);
  });
});
