import { slugify } from "@/lib/slug";

/**
 * Every client's address, `/clients/<slug>`.
 *
 * Clients added before they had pages have no stored slug, and must still get a
 * working page without anyone opening them in the dashboard (D-168). So a
 * missing slug is made from the name, skipping any that is taken. The proxy
 * and the public reader both call this over the same rows in the same order,
 * which is what keeps the address they compute the same.
 */
export function clientSlugs(
  rows: readonly { readonly id: string; readonly name: string; readonly slug: string | null }[],
): Map<string, string> {
  const taken = new Set(rows.flatMap((row) => (row.slug ? [row.slug] : [])));
  const slugs = new Map<string, string>();
  for (const row of rows) {
    if (row.slug) {
      slugs.set(row.id, row.slug);
      continue;
    }
    const base = slugify(row.name) || "client";
    let slug = base;
    for (let next = 2; taken.has(slug); next += 1) slug = `${base}-${next}`;
    taken.add(slug);
    slugs.set(row.id, slug);
  }
  return slugs;
}
