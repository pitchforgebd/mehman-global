/**
 * WCAG 2.2 relative luminance and contrast ratio.
 *
 * Built now because the Phase 1 palette has to be proven rather than asserted
 * (tests/unit/contrast.test.ts pins every pairing), and reused in Phase 9:
 * docs/09 section 9 requires Settings -> Branding to reject a brand colour that
 * fails against paper and ink.
 */
export type Rgb = { r: number; g: number; b: number };

export function parseHex(hex: string): Rgb {
  const value = hex.trim().replace(/^#/, "");
  const full =
    value.length === 3
      ? value
          .split("")
          .map((c) => c + c)
          .join("")
      : value;

  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    throw new Error(`Not a hex colour: "${hex}"`);
  }

  const int = Number.parseInt(full, 16);
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 };
}

/** sRGB channel (0-255) to linear light. */
function linearise(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  return 0.2126 * linearise(r) + 0.7152 * linearise(g) + 0.0722 * linearise(b);
}

/** Contrast ratio between two colours, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

export type ContrastLevel = "AA" | "AAA";
export type TextSize = "normal" | "large";

/** WCAG AA: 4.5:1 normal text, 3:1 large text (>=24px, or >=18.66px bold). */
export function meetsContrast(
  foreground: string,
  background: string,
  { level = "AA", size = "normal" }: { level?: ContrastLevel; size?: TextSize } = {},
): boolean {
  const ratio = contrastRatio(foreground, background);
  const required = level === "AAA" ? (size === "large" ? 4.5 : 7) : size === "large" ? 3 : 4.5;
  return ratio >= required;
}

/** Non-text UI (borders, focus rings, icons) needs 3:1 — WCAG 1.4.11. */
export function meetsUiContrast(foreground: string, background: string): boolean {
  return contrastRatio(foreground, background) >= 3;
}
