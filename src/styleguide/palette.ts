/**
 * The palette, as data.
 *
 * Shared by the styleguide swatches and by tests/unit/contrast.test.ts, so the
 * figures shown on screen and the ones enforced by the build come from one
 * place. These values must stay in step with the `@theme` block in
 * src/styles/globals.css — the test is only a guard if it tests what ships.
 */
export type Swatch = {
  token: string;
  value: string;
  note: string;
  /** Background this colour is checked against, when it carries text. */
  against?: string;
  againstLabel?: string;
};

export const PAPER = "#ffffff";
export const PAPER_2 = "#edf4f2";
export const INK = "#0d2429";
/** The petrol section band: hero, corridors, page heroes. */
export const BAND = "#053c45";
export const WHITE = "#ffffff";
/** The yellow fill: buttons on petrol, the closing call to action, the facts strip. */
export const SUN = "#f7bd1c";
export const FOOTER = "#032b32";

export const PALETTE: Swatch[] = [
  {
    token: "paper",
    value: PAPER,
    note: "Page background",
  },
  { token: "paper-2", value: PAPER_2, note: "The muted step" },
  {
    token: "ink",
    value: INK,
    note: "Primary text",
    against: PAPER,
    againstLabel: "paper",
  },
  {
    token: "ink-2",
    value: "#486066",
    note: "Secondary text",
    against: PAPER_2,
    againstLabel: "paper-2",
  },
  {
    token: "ink-3",
    value: "#506a70",
    note: "Meta and captions. Checked against the darker paper tone, the tighter of the two.",
    against: PAPER_2,
    againstLabel: "paper-2",
  },
  { token: "rule", value: "#d5e0df", note: "Hairlines only, never text" },
  {
    token: "brand-band",
    value: BAND,
    note: "Dark section surface: heroes and the corridors",
    against: WHITE,
    againstLabel: "white text",
  },
  {
    token: "brand",
    value: "#0a7f43",
    note: "Fills, borders and the focus ring. Not used as small text.",
    against: WHITE,
    againstLabel: "white text",
  },
  {
    token: "brand-bright",
    value: SUN,
    note: "The brand accent on the band: fills and lines",
  },
  {
    token: "brand-deep",
    value: "#086a37",
    note: "Brand as text on any light surface",
    against: PAPER_2,
    againstLabel: "paper-2",
  },
  {
    token: "brand-on-band",
    value: SUN,
    note: "Brand as text on the band",
    against: BAND,
    againstLabel: "the band",
  },
  {
    token: "sun",
    value: SUN,
    note: "Yellow fill. Carries ink text; never text on white.",
    against: INK,
    againstLabel: "ink text",
  },
  {
    token: "footer",
    value: FOOTER,
    note: "The footer, one step darker than the band",
    against: WHITE,
    againstLabel: "white text",
  },
  {
    token: "accent",
    value: "#0b4f5a",
    note: "The lighter petrol",
    against: WHITE,
    againstLabel: "white text",
  },
  {
    token: "accent-bright",
    value: "#8fc3c4",
    note: "Route arcs and graphics on the band",
  },
  {
    token: "accent-deep",
    value: BAND,
    note: "Accent as text on a light surface",
    against: PAPER_2,
    againstLabel: "paper-2",
  },
  {
    token: "success",
    value: "#16733c",
    note: "Positive status",
    against: PAPER,
    againstLabel: "paper",
  },
  {
    token: "warning",
    value: "#8a5a00",
    note: "Warning status",
    against: PAPER,
    againstLabel: "paper",
  },
  {
    token: "warning-on-band",
    value: "#e8b04b",
    note: "Warning status on the band, where the darker amber reaches only 1.98:1",
    against: BAND,
    againstLabel: "the band",
  },
  {
    token: "danger",
    value: "#b4232a",
    note: "Errors",
    against: PAPER,
    againstLabel: "paper",
  },
];
