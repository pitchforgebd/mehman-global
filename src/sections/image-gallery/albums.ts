/**
 * Which albums a dashboard section shows. The picker stores slugs; the older
 * free-text `album` field was filled with the title as often as the slug (the
 * live home page has `"New"` for the album whose slug is `new`), so a value
 * matches an album's slug, id or title, case and surrounding spaces ignored.
 */
export function albumFilter(
  albums: readonly string[],
  legacy: string | undefined,
): (album: { id: string; slug: string; title: string }) => boolean {
  const names = (albums.length > 0 ? albums : legacy ? [legacy] : [])
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);
  if (names.length === 0) return () => true;
  return (album) =>
    [album.slug, album.id, album.title].some((key) => names.includes(key.trim().toLowerCase()));
}
