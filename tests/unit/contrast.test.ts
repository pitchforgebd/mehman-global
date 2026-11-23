import { describe, expect, it } from "vitest";

import { contrastRatio, meetsContrast, meetsUiContrast, parseHex } from "@/lib/contrast";
import { INK, PALETTE, PAPER, PAPER_2, WHITE } from "@/styleguide/palette";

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

describe("the two-tier brand system", () => {
  // The logo colours cannot carry text on paper; that is the whole reason the
  // darkened tier exists. If these ever start passing, the palette was changed.
  it("confirms the raw logo colours are NOT usable as text on paper", () => {
    expect(meetsContrast(WHITE, "#00a455")).toBe(false);
    expect(meetsContrast(WHITE, "#29a8da")).toBe(false);
  });

  it("confirms the raw logo colours ARE usable on ink", () => {
    expect(meetsContrast("#00a455", INK)).toBe(true);
    expect(meetsContrast("#29a8da", INK)).toBe(true);
  });

  it("confirms the darkened tier carries white text", () => {
    expect(meetsContrast(WHITE, "#0a7d43")).toBe(true);
    expect(meetsContrast(WHITE, "#1a7093")).toBe(true);
  });
});

describe("body and meta text on both paper tones", () => {
  const surfaces: Array<[string, string]> = [
    ["paper", PAPER],
    ["paper-2", PAPER_2],
  ];

  it.each(surfaces)("ink is readable on %s", (_name, surface) => {
    expect(meetsContrast(INK, surface)).toBe(true);
  });

  it.each(surfaces)("ink-2 is readable on %s", (_name, surface) => {
    expect(meetsContrast("#4a5159", surface)).toBe(true);
  });

  // ink-3 is the tight one: docs/09 originally specified #6b7480, which is
  // 4.46:1 on paper and fails. It was corrected to #646c77 (D-020).
  it.each(surfaces)("ink-3 is readable on %s", (_name, surface) => {
    expect(meetsContrast("#646c77", surface)).toBe(true);
  });

  it("records why ink-3 had to change", () => {
    expect(meetsContrast("#6b7480", PAPER)).toBe(false);
    expect(meetsContrast("#646c77", PAPER)).toBe(true);
  });
});

describe("brand text on each surface it actually lands on", () => {
  // The muted sections use paper-2, which is darker than paper. Checking brand
  // only against white and paper missed that `text-brand` at 14px on paper-2 is
  // 4.47:1 and fails AA — axe caught it on the home page. Brand-coloured text
  // therefore uses the deep shade, and both surfaces are pinned here.
  it("plain brand is NOT safe as small text on the muted surface", () => {
    expect(meetsContrast("#0a7d43", PAPER_2)).toBe(false);
  });

  it("brand-deep is safe on both paper tones", () => {
    expect(meetsContrast("#066435", PAPER)).toBe(true);
    expect(meetsContrast("#066435", PAPER_2)).toBe(true);
  });

  it("accent-deep is safe on both paper tones", () => {
    expect(meetsContrast("#15607e", PAPER)).toBe(true);
    expect(meetsContrast("#15607e", PAPER_2)).toBe(true);
  });
});

describe("focus ring reaches the 3:1 UI threshold", () => {
  it("brand on paper", () => {
    expect(meetsUiContrast("#0a7d43", PAPER)).toBe(true);
  });

  it("brand-bright on ink, which is why the ring swaps on inverse sections", () => {
    expect(meetsUiContrast("#00a455", INK)).toBe(true);
  });
});
