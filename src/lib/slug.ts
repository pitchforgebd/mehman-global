/**
 * Turns a heading into an id a link can point at.
 *
 * Used for the blog's table of contents, which is built from the stored rich
 * text rather than from the rendered DOM — so the ids have to be derived the
 * same way in both places, which is why this is one function.
 */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Makes a list of slugs unique, so two identical headings still link apart. */
export function uniqueSlugs(values: string[]): string[] {
  const seen = new Map<string, number>();

  return values.map((value) => {
    const base = slugify(value) || "section";
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  });
}
