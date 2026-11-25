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

export const PAPER = "#fcfcfb";
export const PAPER_2 = "#f1f3f1";
export const INK = "#14181a";
/** The deep green section band: hero, corridors, CTA bands, footer. */
export const BAND = "#07442a";
export const WHITE = "#ffffff";

export const PALETTE: Swatch[] = [
  {
    token: "paper",
    value: PAPER,
    note: "Page background. Near-neutral, so the band is the only green surface",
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
    value: "#495056",
    note: "Secondary text",
    against: PAPER,
    againstLabel: "paper",
  },
  {
    token: "ink-3",
    value: "#5f676c",
    note: "Meta and captions. Checked against the darker paper tone, the tighter of the two.",
    against: PAPER_2,
    againstLabel: "paper-2",
  },
  { token: "rule", value: "#e3e6e4", note: "Hairlines only, never text" },
  {
    token: "brand-band",
    value: BAND,
    note: "Full-colour section surface. The hero, corridors table and footer sit on it.",
    against: WHITE,
    againstLabel: "white text",
  },
  {
    token: "brand",
    value: "#0a7d43",
    note: "Fills, borders and the focus ring. Not used as small text.",
    against: WHITE,
    againstLabel: "white text",
  },
  {
    token: "brand-bright",
    value: "#00a455",
    note: "The logo green. Fills and graphics only — just 3.45:1 against the band.",
  },
  {
    token: "brand-deep",
    value: "#066435",
    note: "Brand as text on any light surface",
    against: PAPER_2,
    againstLabel: "paper-2",
  },
  {
    token: "brand-on-band",
    value: "#4cc38a",
    note: "Brand as text on the band, where the logo green cannot reach contrast",
    against: BAND,
    againstLabel: "the band",
  },
  {
    token: "accent",
    value: "#1a7093",
    note: "The darkened logo blue",
    against: WHITE,
    againstLabel: "white text",
  },
  {
    token: "accent-bright",
    value: "#29a8da",
    note: "The logo blue. Route arcs and graphics.",
  },
  {
    token: "accent-deep",
    value: "#15607e",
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
