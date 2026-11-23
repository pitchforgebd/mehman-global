import { Archivo, IBM_Plex_Mono } from "next/font/google";

/**
 * Two families, not three — docs/09 section 3 as amended by D-021.
 *
 * Archivo ships a real width axis (wdth 62..125), so one family covers both the
 * departure-board condensed headlines the "Manifest" direction wants and normal
 * width interface text. That satisfies the unslop rule of one interface family
 * plus at most one partner, and removes a whole font download.
 *
 * Weights stop at 600: unslop bans 700-900 headings, and at clamp(2.75rem, 6vw,
 * 5.5rem) a condensed 600 already reads as heavy.
 */
export const archivo = Archivo({
  subsets: ["latin"],
  // next/font rejects `axes` alongside an explicit `weight` list: "Axes can
  // only be defined for variable fonts when the weight property is nonexistent
  // or set to `variable`." So the full wght range ships with the wdth axis.
  // It is one variable file rather than three static cuts, so the cost is
  // smaller than it looks. The design still only uses 400/500/600.
  axes: ["wdth"],
  display: "swap",
  variable: "--font-archivo",
});

/** The signature face: route codes (DAC to DOH), licence numbers, data labels. */
export const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500"],
  display: "swap",
  variable: "--font-plex-mono",
});

export const fontVariables = `${archivo.variable} ${plexMono.variable}`;
