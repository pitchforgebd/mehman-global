/**
 * The number part of a `https://wa.me/<number>` link (D-165).
 *
 * wa.me wants the full international number as digits only: no plus, no
 * spaces, no leading zero. Editors type the number the way it is written in
 * Bangladesh ("01714-819444"), and wa.me/01714819444 opens nothing, which is
 * what the live floating button did. So: digits only, a leading "00"
 * international prefix dropped, and an 11-digit local number starting with 0
 * (Bangladesh's 01XXXXXXXXX mobile format) given the 880 country code.
 * Anything else is passed through as digits, already international.
 */
export function whatsappNumber(input: string | undefined | null): string | null {
  if (!input) return null;
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (/^0\d{10}$/.test(digits)) digits = `88${digits}`;
  return digits.length >= 8 ? digits : null;
}
