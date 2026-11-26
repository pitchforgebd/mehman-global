import { expect, test } from "@playwright/test";

/**
 * The footer — docs/09 section 5, rebuilt in D-074.
 *
 * Two things are worth a test rather than a look. Its text is translucent
 * paper on the brand band, so the colour a visitor sees only exists after
 * compositing and no unit test can see it; and the legal pages used to be
 * reachable only from a consent line inside a form, which is a compliance
 * problem rather than a design one.
 *
 * **The browser does the colour work, not this file.** Chrome reports a
 * Tailwind v4 translucent colour as `oklab(0.99 -0.0003 0.0012 / 0.75)`, and
 * reimplementing oklab here to blend it would be a second, worse colour engine
 * to maintain. Painting the backdrop and then the text onto a 1×1 canvas and
 * reading the pixel back gives the exact composite, in sRGB, for whatever
 * colour syntax Chrome reports.
 */

/** sRGB relative luminance, per WCAG. */
function luminance([r, g, b]: [number, number, number]): number {
  const [lr, lg, lb] = [r, g, b].map((channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }) as [number, number, number];
  return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

function contrast(a: [number, number, number], b: [number, number, number]): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

type Sample = {
  text: string;
  /** The text colour, already composited over its backdrop. */
  ink: [number, number, number];
  /** The backdrop itself. */
  surface: [number, number, number];
  size: number;
};

test.describe("footer", () => {
  test("every piece of footer text clears AA on what is behind it", async ({ page }) => {
    await page.goto("/");

    const measured: Sample[] = await page.evaluate(() => {
      const footer = document.querySelector("footer");
      if (!footer) return [];

      const canvas = document.createElement("canvas");
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext("2d");
      if (!ctx) return [];

      /** Paint `over`, then `colour` on top, and read what the screen shows. */
      const flatten = (colour: string, over: string): [number, number, number] => {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = over;
        ctx.fillRect(0, 0, 1, 1);
        ctx.fillStyle = colour;
        ctx.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0] = ctx.getImageData(0, 0, 1, 1).data;
        return [r, g, b];
      };

      /**
       * The background a given piece of text is actually on. Most of the
       * footer sits on the band, but the two call-to-action buttons bring
       * their own fill — measuring their label against the band instead of
       * against the button would report a failure that is not there.
       */
      const backdrop = (el: Element): string => {
        let node: Element | null = el;
        while (node) {
          const colour = getComputedStyle(node).backgroundColor;
          const alpha = Number(colour.match(/[\d.]+/g)?.[3] ?? 1);
          if (colour !== "transparent" && alpha > 0.9) return colour;
          node = node.parentElement;
        }
        return "rgb(255, 255, 255)";
      };

      const out: Sample[] = [];
      for (const el of Array.from(footer.querySelectorAll("a, p, span, li, address, dt, dd, h2"))) {
        const text = (el.textContent ?? "").trim();
        if (!text) continue;
        // Leaf nodes only: a wrapper's colour is not what its children render.
        if (el.querySelector("a, p, span, li, address, dt, dd, h2")) continue;

        const style = getComputedStyle(el);
        const surface = backdrop(el);
        out.push({
          text: text.slice(0, 40),
          ink: flatten(style.color, surface),
          surface: flatten(surface, "rgb(255, 255, 255)"),
          size: parseFloat(style.fontSize),
        });
      }
      return out;
    });

    expect(measured.length, "no footer text was measured").toBeGreaterThan(10);

    const failures = measured
      .map((item) => {
        const ratio = contrast(item.ink, item.surface);
        // 3.0 is the large-text threshold; nothing in the footer is that big
        // except the call-to-action heading.
        const required = item.size >= 24 ? 3 : 4.5;
        return { ...item, ratio, required };
      })
      .filter((item) => item.ratio < item.required)
      .map((item) => `"${item.text}" is ${item.ratio.toFixed(2)}:1, needs ${item.required}`);

    expect(failures, failures.join("\n")).toEqual([]);
  });

  test("the legal pages are reachable from the footer", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");

    for (const [label, path] of [
      ["Privacy Policy", "/privacy-policy"],
      ["Terms & Conditions", "/terms-and-conditions"],
    ] as const) {
      await expect(footer.getByRole("link", { name: label })).toHaveAttribute("href", path);
    }
  });

  test("the address is the one in settings, not a second copy of it", async ({ page }) => {
    // D-057: contact details live in settings. The footer used to hand-write
    // the Dhaka address, so it could disagree with the contact page.
    const expected = "House 42, Road 11, Banani, Dhaka 1213, Bangladesh";

    for (const route of ["/", "/contact-us"]) {
      await page.goto(route);
      await expect(page.locator("footer address"), route).toHaveText(expected);
    }
  });
});
