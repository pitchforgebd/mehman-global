import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";

/**
 * One family — docs/09 section 3, as amended by D-065.
 *
 * IBM Plex Sans for the interface and headlines, IBM Plex Mono for codes and
 * data labels. They are one type system designed together, which is what the
 * manifest direction wants: a company whose work is documents should be set in
 * a face drawn for documents.
 *
 * It replaces Inter (D-033). Inter is the default typeface of nearly every
 * AI-generated site on the web, and the owner's review of the finished pages
 * was that they read as AI-made. Nothing else on the page was loud enough to
 * overcome that, so the face had to change. Plex is still corporate — which is
 * what D-033 asked for when it rejected Archivo — but it is somebody's choice
 * rather than the default.
 *
 * Plex Sans is not a variable font on Google Fonts, so the weights are listed.
 * They stop at 600: unslop bans 700-900 headings, and hierarchy comes from size
 * and colour.
 */
export const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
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
