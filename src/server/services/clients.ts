import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import { mediaProblem, sameMembers } from "@/server/services/managed-shared";

/** The Clients screen's writes — the logos the home page's client wall shows. */

export type NewClient = { readonly name: string; readonly logoMediaId: string | null };

export async function addClients(items: readonly NewClient[]): Promise<Result<{ added: number }>> {
  const problem = await mediaProblem(
    items.flatMap((item) => (item.logoMediaId ? [item.logoMediaId] : [])),
    ["IMAGE", "SVG"],
    "logo",
  );
  if (problem) return fail(problem);

  const start = await db.client.count();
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
  readonly isVisible: boolean;
};

export async function updateClient(
  id: string,
  input: ClientInput,
): Promise<Result<{ id: string }>> {
  const exists = await db.client.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return fail("That client no longer exists.");
  if (input.logoMediaId) {
    const problem = await mediaProblem([input.logoMediaId], ["IMAGE", "SVG"], "logo");
    if (problem) return fail(problem);
  }
  await db.client.update({ where: { id }, data: input });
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
