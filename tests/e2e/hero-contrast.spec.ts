import { expect, test, type Page } from "@playwright/test";

/**
 * Does the hero text actually have contrast against the photograph behind it?
 *
 * Every other contrast check in this repo compares two hex values, which works
 * for flat surfaces and is useless over a photograph: the background differs
 * pixel by pixel, and axe cannot see it either — it reports "incomplete" and
 * moves on. D-048 lightened the hero tint so the photographs are visible, so
 * this has to be measured rather than argued.
 *
 * Method, per slide and per viewport:
 *
 *  1. record the box of every text element in the hero
 *  2. hide the text, leaving photograph + tint + scrim
 *  3. screenshot, decode it on a canvas in the page, and find the **lightest**
 *     pixel inside each box — the worst case for pale text
 *  4. compute contrast against the text's own rendered colour
 *
 * The bar is WCAG AA: 4.5 normally, 3.0 for text at or above 24px (or 18.66px
 * bold), which is what the headline is.
 */

/**
 * **Reduced motion, for the measurement's sake.**
 *
 * The carousel autoplays every few seconds and crossfades between slides. This
 * test collects the text boxes, injects a stylesheet that hides the text, and
 * screenshots what is left — and if the slide advances anywhere in that
 * sequence, the boxes belong to one slide and the pixels to another. The
 * symptom is a measured ratio of exactly **1:1**: the text was never hidden, so
 * the lightest pixel inside its own box is the text itself.
 *
 * It only ever appeared on WebKit with every worker busy, which made it look
 * like a timeout. Reduced motion turns autoplay off entirely and makes the
 * crossfade instant, so the measurement reads one settled slide. Contrast does
 * not depend on motion, so nothing is weakened: the settled state is the state
 * that matters.
 */
test.use({ reducedMotion: "reduce" });

type Measured = {
  text: string;
  ratio: number;
  required: number;
  fontSize: number;
};

/** Scoped to the hero: the client-feedback carousel is the same component. */
const HERO = '[aria-roledescription="carousel"][aria-label="Highlights"]';
const SELECTOR = [
  `${HERO} [aria-roledescription="slide"]:not([aria-hidden="true"]) h1`,
  `${HERO} [aria-roledescription="slide"]:not([aria-hidden="true"]) h2`,
  `${HERO} [aria-roledescription="slide"]:not([aria-hidden="true"]) p`,
  // Not the span the photograph sits in: hiding that measured the text
  // against the plain band instead of the picture.
  `${HERO} [aria-roledescription="slide"]:not([aria-hidden="true"]) span:not(:has(img))`,
  `${HERO} > div:last-child span`,
].join(", ");

async function measureSlide(page: Page): Promise<Measured[]> {
  const hero = page.locator(HERO);
  await expect(hero).toBeVisible();

  // 1. Text boxes and colours, in page coordinates.
  const targets = await page.evaluate((selector) => {
    const out: {
      text: string;
      box: { x: number; y: number; w: number; h: number };
      colour: string;
      fontSize: number;
      bold: boolean;
    }[] = [];

    for (const el of Array.from(document.querySelectorAll(selector))) {
      const text = (el.textContent ?? "").trim();
      if (!text) continue;
      // Only leaf-ish nodes: a wrapper's box would cover text it does not own.
      if (el.querySelector("h1, h2, p, span, a, button")) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) continue;
      const style = getComputedStyle(el);
      if (style.visibility === "hidden" || Number(style.opacity) < 0.05) continue;
      out.push({
        text: text.slice(0, 40),
        box: {
          x: rect.x + window.scrollX,
          y: rect.y + window.scrollY,
          w: rect.width,
          h: rect.height,
        },
        colour: style.color,
        fontSize: parseFloat(style.fontSize),
        bold: Number(style.fontWeight) >= 700,
      });
    }
    return out;
  }, SELECTOR);

  expect(targets.length, "no hero text found to measure").toBeGreaterThanOrEqual(3);

  // 2. Hide the text, leaving only what sits behind it.
  const hide = await page.addStyleTag({
    content: `/* The room kept for the sticky header shifts Playwright's
                 scroll-into-view, which cut the foot off the capture. */
              html { scroll-padding: 0 !important; }
              ${SELECTOR} { visibility: hidden !important; }
              ${HERO} a, ${HERO} button { visibility: hidden !important; }
              /* A hero taller than the viewport is captured by scrolling and
                 stitching, which paints anything fixed across the middle of
                 the image. They sit above the hero, not behind its text. */
              header,
              [data-floating-actions] { visibility: hidden !important; }
              /* A hairline on the element itself is not what sits behind its
                 glyphs, but it is inside the box being sampled and it is the
                 lightest thing there. */
              ${HERO} * { border-color: transparent !important; }
              /* Same for the slider's own progress rule, which on a phone runs
                 through the bottom of the text block. */
              [data-carousel-track] { visibility: hidden !important; }`,
  });

  const shot = (await hero.screenshot()).toString("base64");
  await hide.evaluate((node: Element) => node.remove());

  // Document coordinates for both, measured the same way. `boundingBox()` is
  // viewport-relative and taking the screenshot scrolls the element into view,
  // so mixing the two silently samples the wrong part of the image — which is
  // exactly what happened at 360px while 1280 looked fine.
  const heroBox = await page.evaluate((selector) => {
    const el = document.querySelector(selector);
    if (!el) throw new Error("hero not found");
    const rect = el.getBoundingClientRect();
    return {
      x: rect.x + window.scrollX,
      y: rect.y + window.scrollY,
      width: rect.width,
      height: rect.height,
    };
  }, HERO);

  // 3 and 4. Decode in the page: no image library, and the browser's own
  // decoder is the one that produced the pixels in the first place.
  return page.evaluate(
    async ({ shot, targets, heroBox }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${shot}`;
      await image.decode();

      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no 2d context");
      ctx.drawImage(image, 0, 0);

      // The screenshot is in CSS pixels of the hero box, scaled by DPR.
      const scale = image.naturalWidth / heroBox.width;

      const channel = (v: number) => {
        const c = v / 255;
        return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      };
      const luminance = (r: number, g: number, b: number) =>
        0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);

      /**
       * Composite the text colour over the background with the browser rather
       * than parsing it. A computed colour here can be `rgb(248, 251, 249)`,
       * `color(srgb 0.97 0.98 0.97 / 0.8)` or an `oklab(...)` — Tailwind v4
       * writes an opacity modifier as a color-mix — and reading those numbers
       * as 0-255 integers makes pale text look almost black, which would be a
       * bug in the measurement, not in the page. One canvas pixel is exact.
       */
      const probe = document.createElement("canvas");
      probe.width = 1;
      probe.height = 1;
      const probeCtx = probe.getContext("2d", { willReadFrequently: true });
      if (!probeCtx) throw new Error("no probe context");

      const composite = (colour: string, over: [number, number, number]) => {
        probeCtx.clearRect(0, 0, 1, 1);
        probeCtx.fillStyle = `rgb(${over[0]}, ${over[1]}, ${over[2]})`;
        probeCtx.fillRect(0, 0, 1, 1);
        probeCtx.fillStyle = colour;
        probeCtx.fillRect(0, 0, 1, 1);
        const px = probeCtx.getImageData(0, 0, 1, 1).data;
        return luminance(px[0] ?? 0, px[1] ?? 0, px[2] ?? 0);
      };

      return targets.map((target) => {
        // Inset by a pixel so a neighbouring edge never bleeds into the box.
        const inset = 1;
        const x = Math.max(0, Math.round((target.box.x - heroBox.x) * scale) + inset);
        const y = Math.max(0, Math.round((target.box.y - heroBox.y) * scale) + inset);
        const w = Math.min(Math.round(target.box.w * scale) - inset * 2, canvas.width - x);
        const h = Math.min(Math.round(target.box.h * scale) - inset * 2, canvas.height - y);

        const data = ctx.getImageData(x, y, Math.max(w, 1), Math.max(h, 1)).data;
        let lightest = 0;
        let lightestPixel: [number, number, number] = [0, 0, 0];
        for (let i = 0; i < data.length; i += 4) {
          const l = luminance(data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0);
          if (l > lightest) {
            lightest = l;
            lightestPixel = [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0];
          }
        }

        // Text drawn at less than full alpha sits partly on that same pixel.
        const textLuminance = composite(target.colour, lightestPixel);

        const hi = Math.max(textLuminance, lightest);
        const lo = Math.min(textLuminance, lightest);
        const large = target.fontSize >= 24 || (target.bold && target.fontSize >= 18.66);

        return {
          text: target.text,
          fontSize: target.fontSize,
          ratio: Number(((hi + 0.05) / (lo + 0.05)).toFixed(2)),
          required: large ? 3 : 4.5,
        };
      });
    },
    { shot, targets, heroBox },
  );
}

for (const [label, width, height] of [
  ["1280", 1280, 800],
  // 768 is where the scrim changes shape: below `lg` it darkens the foot of
  // the photograph, above it a column on the left. The width either side of a
  // breakpoint is where a scrim stops covering what it was drawn to cover.
  ["768", 768, 1024],
  ["360", 360, 740],
] as const) {
  test(`hero text keeps contrast over every slide photograph at ${label}`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height });
    await page.goto("/");

    const slideCount = await page.locator(`${HERO} [aria-roledescription="slide"]`).count();
    expect(slideCount).toBeGreaterThan(1);

    const failures: string[] = [];

    for (let slide = 0; slide < slideCount; slide++) {
      if (slide > 0) {
        await page
          .getByRole("region", { name: "Highlights" })
          .getByRole("button", { name: "Next slide" })
          .click();
        // The outgoing slide's text is not hidden for the capture, so wait
        // until it has gone rather than for a fixed time.
        await expect
          .poll(() =>
            page.locator(`${HERO} [aria-roledescription="slide"]`).evaluateAll((slides) =>
              slides.every((el) => {
                const shown = el.getAttribute("aria-hidden") !== "true";
                return getComputedStyle(el).opacity === (shown ? "1" : "0");
              }),
            ),
          )
          .toBe(true);
      }

      for (const result of await measureSlide(page)) {
        if (result.ratio < result.required) {
          failures.push(
            `slide ${slide + 1}: "${result.text}" at ${result.fontSize}px measured ` +
              `${result.ratio}:1, needs ${result.required}:1`,
          );
        }
      }
    }

    expect(failures, failures.join("\n")).toEqual([]);
  });
}
