import { IBM_Plex_Mono, Inter } from "next/font/google";

/**
 * Two families — docs/09 section 3, as amended by D-033.
 *
 * Inter for the interface and headlines, IBM Plex Mono for codes and data
 * labels. Archivo with its condensed width axis gave an editorial,
 * departure-board look; the owner asked for something that reads as corporate,
 * and Inter is the conventional choice for that.
 *
 * Weights stop at 600: unslop bans 700-900 headings, and hierarchy comes from
 * size and colour rather than weight.
 */
export const sans = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans-family",
});

/** The signature face: route codes (DAC to DOH), licence numbers, data labels. */
export const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500"],
  display: "swap",
  variable: "--font-plex-mono",
});

export const fontVariables = `${sans.variable} ${plexMono.variable}`;
