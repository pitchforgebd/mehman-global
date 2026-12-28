/**
 * Flags the site can draw, by country name (`public/img/flags`, one SVG each).
 *
 * Names rather than codes because a corridor is typed in by name. A country
 * that is not here falls back to the photograph the editor gave it.
 */
const FLAGS: Record<string, string> = {
  bahrain: "bh",
  bangladesh: "bd",
  brunei: "bn",
  bulgaria: "bg",
  croatia: "hr",
  cyprus: "cy",
  greece: "gr",
  italy: "it",
  japan: "jp",
  jordan: "jo",
  kuwait: "kw",
  malaysia: "my",
  maldives: "mv",
  malta: "mt",
  mauritius: "mu",
  oman: "om",
  poland: "pl",
  portugal: "pt",
  qatar: "qa",
  romania: "ro",
  "saudi arabia": "sa",
  serbia: "rs",
  singapore: "sg",
  "south korea": "kr",
  uae: "ae",
  "united arab emirates": "ae",
};

const CODES = new Set(Object.values(FLAGS));

/** By code when there is one we have a flag for, otherwise by name. */
export function flagFor(country: string, isoCode?: string): string | null {
  const given = isoCode?.toLowerCase();
  const code = given && CODES.has(given) ? given : FLAGS[country.trim().toLowerCase()];
  return code ? `/img/flags/${code}.svg` : null;
}
