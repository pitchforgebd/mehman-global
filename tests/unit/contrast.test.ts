import { describe, expect, it } from "vitest";

import { contrastRatio, meetsContrast, meetsUiContrast, parseHex } from "@/lib/contrast";
import { BAND, FOOTER, INK, PALETTE, PAPER, PAPER_2, SUN, WHITE } from "@/styleguide/palette";

/**
 * The palette is proven here, not asserted in a comment.
 *
 * docs/09 section 9 requires 4.5:1 for text and 3:1 for UI. These tests mean a
 * future token edit that breaks WCAG AA fails the build instead of shipping,
 * which matters because brand colours are editable in Settings (Phase 9) and
 * the same functions validate that input.
 */
describe("contrast maths", () => {
  it("is anchored: black on white is 21:1", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 2);
  });

  it("is symmetric", () => {
    expect(contrastRatio(INK, PAPER)).toBeCloseTo(contrastRatio(PAPER, INK), 10);
  });

  it("treats a colour against itself as 1:1", () => {
    expect(contrastRatio(PAPER, PAPER)).toBeCloseTo(1, 10);
  });

  it("accepts shorthand hex and a missing hash", () => {
    expect(parseHex("#fff")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHex("1c2024")).toEqual({ r: 28, g: 32, b: 36 });
  });

  it("rejects anything that is not a hex colour", () => {
    expect(() => parseHex("rebeccapurple")).toThrow(/Not a hex colour/);
    expect(() => parseHex("#12")).toThrow(/Not a hex colour/);
  });
});

describe("palette meets WCAG AA", () => {
  it.each(PALETTE.filter((swatch) => swatch.against !== undefined))(
    "$token reaches 4.5:1 against $againstLabel",
    (swatch) => {
      // Non-null: the filter above guarantees it.
      const against = swatch.against as string;
      const ratio = contrastRatio(swatch.value, against);
      expect(ratio, `${swatch.token} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    },
  );
});

const BRAND = "#0a7f43";
const BRAND_DEEP = "#086a37";

describe("each surface has its own accent", () => {
  it("yellow never carries text on white, which is why light surfaces use green", () => {
    expect(meetsContrast(SUN, WHITE)).toBe(false);
    expect(meetsUiContrast(SUN, WHITE)).toBe(false);
  });

  it("yellow carries text on petrol, where green would not", () => {
    expect(meetsContrast(SUN, BAND)).toBe(true);
    expect(meetsContrast(BRAND, BAND)).toBe(false);
  });

  it("the yellow fill carries ink, and the petrol button on it carries white", () => {
    expect(meetsContrast(INK, SUN)).toBe(true);
    expect(meetsContrast(INK, "#ffd04a")).toBe(true); // hover
    expect(meetsContrast(WHITE, BAND)).toBe(true);
    expect(meetsUiContrast(BAND, SUN)).toBe(true);
  });

  it("the green fill carries white text, at rest and on hover", () => {
    expect(meetsContrast(WHITE, BRAND)).toBe(true);
    expect(meetsContrast(WHITE, BRAND_DEEP)).toBe(true);
  });
});

describe("text on every light surface", () => {
  const surfaces: Array<[string, string]> = [
    ["paper", PAPER],
    ["paper-2", PAPER_2],
  ];

  it.each(surfaces)("ink, ink-2, ink-3 and brand-deep are readable on %s", (_name, surface) => {
    for (const colour of [INK, "#486066", "#506a70", BRAND_DEEP]) {
      expect(meetsContrast(colour, surface), colour).toBe(true);
    }
  });
});

describe("muted text on the dark surfaces", () => {
  // White at 70%, the faintest step the components use, resolved by hand
  // because a test cannot read alpha compositing.
  it("white at 70% clears AA on the band and in the footer", () => {
    expect(meetsContrast("#b4c5c7", BAND)).toBe(true);
    expect(meetsContrast("#b3bfc2", FOOTER)).toBe(true);
  });
});

describe("focus rings and control borders reach the 3:1 UI threshold", () => {
  it("green on both light surfaces", () => {
    expect(meetsUiContrast(BRAND, PAPER)).toBe(true);
    expect(meetsUiContrast(BRAND, PAPER_2)).toBe(true);
  });

  it("yellow on petrol and in the footer", () => {
    expect(meetsUiContrast(SUN, BAND)).toBe(true);
    expect(meetsUiContrast(SUN, FOOTER)).toBe(true);
  });

  it("form control borders on a white form", () => {
    expect(meetsUiContrast("#7f9a98", WHITE)).toBe(true);
  });
});
