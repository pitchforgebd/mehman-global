import { describe, expect, it } from "vitest";

import { contrastRatio, meetsContrast, meetsUiContrast, parseHex } from "@/lib/contrast";
import { BAND, INK, PALETTE, PAPER, PAPER_2, WHITE } from "@/styleguide/palette";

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

describe("a brand colour is one value per surface", () => {
  // Three contexts, three shades. Each was chosen by measurement, and these
  // assertions are what stop a future edit from collapsing them back into one.
  it("the raw logo green cannot carry text on any surface we use", () => {
    expect(meetsContrast(WHITE, "#00a455")).toBe(false); // as a fill on light
    expect(meetsContrast("#00a455", BAND)).toBe(false); // 3.45:1 — same hue family
  });

  it("brand-deep carries text on both light surfaces", () => {
    expect(meetsContrast("#066435", PAPER)).toBe(true);
    expect(meetsContrast("#066435", PAPER_2)).toBe(true);
  });

  it("brand-on-band carries text on the band, where brand-deep would not", () => {
    expect(meetsContrast("#4cc38a", BAND)).toBe(true);
    expect(meetsContrast("#066435", BAND)).toBe(false);
  });

  it("brand as a fill carries white text", () => {
    expect(meetsContrast(WHITE, "#0a7d43")).toBe(true);
    expect(meetsContrast(WHITE, "#1a7093")).toBe(true);
  });
});

describe("the deep green band", () => {
  it("carries white and paper text comfortably", () => {
    expect(meetsContrast(WHITE, BAND)).toBe(true);
    expect(meetsContrast(PAPER, BAND)).toBe(true);
  });

  it("pins the muted-text floor at paper/70", () => {
    // paper at 50-60% alpha lands at 3.89-4.42:1 on the band — all just short.
    // These are the resolved blends, since a test cannot read alpha compositing.
    expect(meetsContrast("#809f91", BAND)).toBe(false); // paper/50
    expect(meetsContrast("#8ca99c", BAND)).toBe(false); // paper/55
    expect(meetsContrast("#9fb8ab", BAND)).toBe(true); // paper/70
  });

  it("rejects the logo blue as small text there", () => {
    expect(meetsContrast("#29a8da", BAND)).toBe(false);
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
    expect(meetsContrast("#495056", surface)).toBe(true);
  });

  // ink-3 is the tight one, and it has been the tight one through three
  // palettes: docs/09 originally specified #6b7480, which is 4.46:1 on paper
  // and fails (D-020). On the neutral paper of D-066 it sits at 5.17:1 against
  // paper-2, the darker of the two surfaces, which is the figure to watch if
  // the muted surface is ever darkened again.
  it.each(surfaces)("ink-3 is readable on %s", (_name, surface) => {
    expect(meetsContrast("#5f676c", surface)).toBe(true);
  });
});

describe("brand text on each light surface it lands on", () => {
  // On the beige palette plain brand was 4.46:1 on the muted surface and
  // failed. It clears on the neutral surfaces at 5.08:1 on paper and 4.68:1 on
  // paper-2 — but brand-deep remains the convention for text, because that
  // margin is what stops the next palette nudge from breaking AA again.
  it("plain brand now clears AA on both light surfaces", () => {
    expect(meetsContrast("#0a7d43", PAPER)).toBe(true);
    expect(meetsContrast("#0a7d43", PAPER_2)).toBe(true);
  });

  it("brand-deep keeps a comfortable margin, which is why text uses it", () => {
    expect(contrastRatio("#066435", PAPER_2)).toBeGreaterThan(6);
    expect(contrastRatio("#066435", PAPER)).toBeGreaterThan(6);
  });

  it("accent-deep is safe on both light surfaces", () => {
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
