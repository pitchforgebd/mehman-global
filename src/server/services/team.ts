import "server-only";

import type { MediaKind } from "@/generated/prisma/client";
import { fail, ok, type Result } from "@/lib/result";
import type { TeamHeading } from "@/content/team";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import { mediaProblem, nextPosition, sameMembers } from "@/server/services/managed-shared";
import { writeSettingsGroup } from "@/server/settings/repo";

/** The Team screen's writes (D-173): members, their order and the section's heading. */
const GONE = "That person is no longer on the list. Reload the page.";
const STALE = "The list changed while you were editing it. Reload and try again.";
const PHOTO: readonly MediaKind[] = ["IMAGE"];

export type TeamMemberInput = {
  readonly name: string;
  readonly designation: string;
  readonly photoMediaId: string | null;
  readonly photoAlt: string | null;
  readonly showOnHome: boolean;
  readonly isVisible: boolean;
};

/** A null `id` adds a member at the end of the list. */
export async function saveTeamMember(
  id: string | null,
  input: TeamMemberInput,
): Promise<Result<{ id: string }>> {
  if (input.photoMediaId) {
    const problem = await mediaProblem([input.photoMediaId], PHOTO, "photo");
    if (problem) return fail(problem);
  }
  if (id) {
    const exists = await db.teamMember.findUnique({ where: { id }, select: { id: true } });
    if (!exists) return fail(GONE);
    await db.teamMember.update({ where: { id }, data: input });
    await publishContent(["managed"]);
    return ok({ id });
  }
  const sortOrder = nextPosition(await db.teamMember.aggregate({ _max: { sortOrder: true } }));
  const created = await db.teamMember.create({
    data: { ...input, sortOrder },
    select: { id: true },
  });
  await publishContent(["managed"]);
  return ok(created);
}

export async function deleteTeamMember(id: string): Promise<Result<{ id: string; name: string }>> {
  const row = await db.teamMember.findUnique({ where: { id }, select: { name: true } });
  if (!row) return fail(GONE);
  await db.teamMember.delete({ where: { id } });
  await publishContent(["managed"]);
  return ok({ id, name: row.name });
}

export async function reorderTeamMembers(
  ids: readonly string[],
): Promise<Result<{ count: number }>> {
  const rows = await db.teamMember.findMany({ select: { id: true } });
  if (
    !sameMembers(
      ids,
      rows.map((row) => row.id),
    )
  )
    return fail(STALE);
  await db.$transaction(
    ids.map((rowId, sortOrder) =>
      db.teamMember.update({ where: { id: rowId }, data: { sortOrder } }),
    ),
  );
  await publishContent(["managed"]);
  return ok({ count: ids.length });
}

export async function saveTeamHeading(
  heading: TeamHeading,
  updatedById: string | null,
): Promise<Result<TeamHeading>> {
  await writeSettingsGroup("team", heading, updatedById);
  await publishContent(["managed"]);
  return ok(heading);
}
