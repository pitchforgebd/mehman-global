import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import type { RichDoc } from "@/lib/rich-doc";
import { slugify } from "@/lib/slug";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import { mediaProblem, nextPosition, sameMembers } from "@/server/services/managed-shared";
import { docColumn } from "@/server/services/site-modules";

/** The Clients screen's writes — the logos the home page's client wall shows. */

export type NewClient = { readonly name: string; readonly logoMediaId: string | null };

export async function addClients(items: readonly NewClient[]): Promise<Result<{ added: number }>> {
  const problem = await mediaProblem(
    items.flatMap((item) => (item.logoMediaId ? [item.logoMediaId] : [])),
    ["IMAGE", "SVG"],
    "logo",
  );
  if (problem) return fail(problem);

  const start = nextPosition(await db.client.aggregate({ _max: { sortOrder: true } }));
  await db.client.createMany({
    data: items.map((item, index) => ({
      name: item.name,
      logoMediaId: item.logoMediaId,
      sortOrder: start + index,
    })),
  });
  await publishContent(["managed"]);
  return ok({ added: items.length });
}

export type ClientInput = {
  readonly name: string;
  readonly logoMediaId: string | null;
  readonly websiteUrl: string | null;
  /** Empty to make one from the name. */
  readonly slug: string;
  readonly shortDescription: string | null;
  readonly longDescription: RichDoc;
  readonly seoTitle: string | null;
  readonly seoDescription: string | null;
  readonly isVisible: boolean;
};

export async function updateClient(
  id: string,
  input: ClientInput,
): Promise<Result<{ id: string }>> {
  const exists = await db.client.findUnique({ where: { id }, select: { slug: true } });
  if (!exists) return fail("That client no longer exists.");
  if (input.logoMediaId) {
    const problem = await mediaProblem([input.logoMediaId], ["IMAGE", "SVG"], "logo");
    if (problem) return fail(problem);
  }

  // Typed addresses must be free. One made from the name takes the next number,
  // because the client is not the one who has to think of an address.
  let slug = input.slug || exists.slug || "";
  if (input.slug) {
    const taken = await db.client.findUnique({ where: { slug }, select: { id: true, name: true } });
    if (taken && taken.id !== id) {
      const message = `“${taken.name}” already uses that address. Choose another.`;
      return fail(message, { slug: [message] });
    }
  } else if (!slug) {
    const others = await db.client.findMany({
      where: { id: { not: id }, slug: { not: null } },
      select: { slug: true },
    });
    const taken = new Set(others.map((row) => row.slug));
    const base = slugify(input.name) || "client";
    slug = base;
    for (let next = 2; taken.has(slug); next += 1) slug = `${base}-${next}`;
  }

  await db.client.update({
    where: { id },
    data: { ...input, slug, longDescription: docColumn(input.longDescription) },
  });
  await publishContent(["managed"]);
  return ok({ id });
}

export async function deleteClient(id: string): Promise<Result<{ id: string; name: string }>> {
  const row = await db.client.findUnique({ where: { id }, select: { name: true } });
  if (!row) return fail("That client no longer exists.");
  await db.client.delete({ where: { id } });
  await publishContent(["managed"]);
  return ok({ id, name: row.name });
}

export async function reorderClients(ids: readonly string[]): Promise<Result<{ count: number }>> {
  const existing = await db.client.findMany({ select: { id: true } });
  if (
    !sameMembers(
      ids,
      existing.map((row) => row.id),
    )
  ) {
    return fail("The list changed while you were editing it. Reload and try again.");
  }
  await db.$transaction(
    ids.map((id, index) => db.client.update({ where: { id }, data: { sortOrder: index } })),
  );
  await publishContent(["managed"]);
  return ok({ count: ids.length });
}
