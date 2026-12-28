import { expect, test } from "@playwright/test";

/** The header menu without a mouse (D-171 follow-up, docs/16). */
test("Escape closes an open menu and returns to the button that opened it", async ({
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit leaves links out of the Tab order by default");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const trigger = page
    .locator("header")
    .getByRole("button", { name: /Services/ })
    .first();
  const inside = page
    .locator("header")
    .getByRole("link", { name: /Overseas Recruitment/ })
    .first();

  await expect(async () => {
    await trigger.press("Enter");
    await expect(inside).toBeVisible({ timeout: 1_000 });
  }).toPass();
  await inside.focus();
  await page.keyboard.press("Escape");
  await expect(inside).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("the logo names itself in words where a narrow header shows only the mark", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(
    page.locator("header").getByRole("link", { name: /^Mehman Global Services/ }),
  ).toBeVisible();
});

test("the hero's pause button stops it until it is pressed again", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  const slider = page
    .getByRole("region", { name: /./ })
    .filter({ hasText: /\d \/ \d/ })
    .first();
  const pause = slider.getByRole("button", { name: "Pause slideshow" });
  const resume = slider.getByRole("button", { name: "Resume slideshow" });
  await expect(async () => {
    if (await pause.isVisible()) await pause.click();
    await expect(resume).toBeVisible({ timeout: 1_000 });
  }).toPass();

  // Away from the slider, where hovering no longer holds it.
  await page.mouse.move(5, 5);
  await page.locator("header a").first().focus();
  await page.waitForTimeout(8_000);
  await expect(slider.getByText(/^1 \/ \d$/)).toBeVisible();
  await expect(resume).toBeVisible();
});
