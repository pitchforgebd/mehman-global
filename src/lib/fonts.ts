import localFont from "next/font/local";

/**
 * One family — docs/09 section 3, D-166.
 *
 * Archivo, the variable file that came with the approved redesign: one 90 KB
 * download carries every weight and the width axis the headings use (108%).
 * Self-hosted, so neither the build nor the visitor depends on Google Fonts.
 * Licensed under the SIL Open Font License 1.1.
 */
export const sans = localFont({
  src: "../fonts/archivo.woff2",
  weight: "100 900",
  display: "swap",
  variable: "--font-sans-family",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

export const fontVariables = sans.variable;
