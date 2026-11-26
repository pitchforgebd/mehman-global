/**
 * The copyright year, for the static export (D-084).
 *
 * Every page in an export is built once and then served as a file, so there is
 * nothing to cache and nothing to revalidate: the year is whatever it was when
 * the zip was built. That is a real limitation of a static deploy — rebuild in
 * January — and it is the honest version of it rather than a cache that cannot
 * refresh.
 */
/* Async with nothing to await, deliberately: it stands in for the cached
   module, which must be async, and the two have to share a signature. */
// eslint-disable-next-line @typescript-eslint/require-await
export async function getCopyrightYear(): Promise<number> {
  return new Date().getFullYear();
}
