/**
 * The colours and alignments a long description may use (D-170).
 *
 * Stored by name, never as a value: a document cannot carry a colour of its
 * own, so text always stays inside the site's palette and readable on white.
 */
export const TEXT_COLORS = {
  green: { label: "Green", className: "text-brand-deep" },
  petrol: { label: "Petrol", className: "text-brand-band" },
  grey: { label: "Grey", className: "text-ink-3" },
  amber: { label: "Amber", className: "text-warning" },
  red: { label: "Red", className: "text-danger" },
} as const;

export type TextColor = keyof typeof TEXT_COLORS;

export function textColorOf(value: unknown): TextColor | null {
  return typeof value === "string" && Object.hasOwn(TEXT_COLORS, value)
    ? (value as TextColor)
    : null;
}

/** Left is the default and is not stored. */
export const TEXT_ALIGN = { center: "text-center", right: "text-right" } as const;

export type TextAlign = keyof typeof TEXT_ALIGN;

export function textAlignOf(value: unknown): TextAlign | null {
  return value === "center" || value === "right" ? value : null;
}
