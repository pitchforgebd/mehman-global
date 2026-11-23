/**
 * The palette, as data.
 *
 * Shared by the styleguide swatches and by tests/unit/contrast.test.ts, so the
 * contrast figures shown on screen and the ones enforced by the build come from
 * one place and cannot drift apart.
 */
export type Swatch = {
  token: string;
  value: string;
  note: string;
  /** Background this colour is checked against, when it carries text. */
  against?: string;
  againstLabel?: string;
};

export const PAPER = "#faf8f4";
export const PAPER_2 = "#f1ede5";
export const INK = "#1c2024";
export const WHITE = "#ffffff";

export const PALETTE: Swatch[] = [
  { token: "paper", value: PAPER, note: "Page background" },
  { token: "paper-2", value: PAPER_2, note: "Muted sections" },
  {
    token: "ink",
    value: INK,
    note: "Primary text, inverse backgrounds",
    against: PAPER,
    againstLabel: "paper",
  },
  {
    token: "ink-2",
    value: "#4a5159",
    note: "Secondary text",
    against: PAPER,
    againstLabel: "paper",
  },
  {
    token: "ink-3",
    value: "#646c77",
    note: "Meta and captions. Checked against the darker paper tone, which is the tighter of the two.",
    against: PAPER_2,
    againstLabel: "paper-2",
  },
  { token: "rule", value: "#dfd9ce", note: "Hairlines only, never text" },
  {
    token: "brand",
    value: "#0a7d43",
    note: "Buttons, links, active nav, focus ring on paper",
    against: WHITE,
    againstLabel: "white text",
  },
  {
    token: "brand-bright",
    value: "#00a455",
    note: "The logo green. Only reaches contrast on ink, so it is reserved for inverse sections and the mark.",
    against: INK,
    againstLabel: "ink",
  },
  {
    token: "accent",
    value: "#1a7093",
    note: "The darkened logo blue, for key figures",
    against: WHITE,
    againstLabel: "white text",
  },
  {
    token: "accent-bright",
    value: "#29a8da",
    note: "The logo blue. Route arcs and data on ink.",
    against: INK,
    againstLabel: "ink",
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
    token: "danger",
    value: "#b4232a",
    note: "Errors",
    against: PAPER,
    againstLabel: "paper",
  },
];
