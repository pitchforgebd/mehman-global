import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { parseYouTubeId } from "@/lib/youtube";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import { mediaProblem, nextPosition, sameMembers } from "@/server/services/managed-shared";

/** The Videos screen's writes. A video is a YouTube id; nothing is uploaded or proxied. */

export type VideoInput = {
  readonly title: string;
  /** Whatever was pasted: a link or a bare id. Reduced to the id here. */
  readonly link: string;
  readonly posterMediaId: string | null;
  readonly duration: string | null;
  readonly isVisible: boolean;
};

async function checked(input: VideoInput): Promise<Result<{ youtubeId: string }>> {
  const youtubeId = parseYouTubeId(input.link);
  if (!youtubeId) {
    return fail("That is not a YouTube link.", {
      link: ["Paste a youtube.com or youtu.be link, or the 11-character video id."],
    });
  }
  if (input.posterMediaId) {
    const problem = await mediaProblem([input.posterMediaId], ["IMAGE"], "poster");
    if (problem) return fail(problem);
  }
  return ok({ youtubeId });
}

export async function createVideo(input: VideoInput): Promise<Result<{ id: string }>> {
  const parsed = await checked(input);
  if (!parsed.ok) return parsed;

  const count = nextPosition(await db.video.aggregate({ _max: { sortOrder: true } }));
  const row = await db.video.create({
    data: {
      title: input.title,
      youtubeId: parsed.data.youtubeId,
      posterMediaId: input.posterMediaId,
      duration: input.duration,
      isVisible: input.isVisible,
      sortOrder: count,
    },
    select: { id: true },
  });
  await publishContent(["managed"]);
  return ok(row);
}

export async function updateVideo(id: string, input: VideoInput): Promise<Result<{ id: string }>> {
  const exists = await db.video.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return fail("That video no longer exists.");
  const parsed = await checked(input);
  if (!parsed.ok) return parsed;

  await db.video.update({
    where: { id },
    data: {
      title: input.title,
      youtubeId: parsed.data.youtubeId,
      posterMediaId: input.posterMediaId,
      duration: input.duration,
      isVisible: input.isVisible,
    },
  });
  await publishContent(["managed"]);
  return ok({ id });
}

export async function deleteVideo(id: string): Promise<Result<{ id: string; title: string }>> {
  const row = await db.video.findUnique({ where: { id }, select: { title: true } });
  if (!row) return fail("That video no longer exists.");
  await db.video.delete({ where: { id } });
  await publishContent(["managed"]);
  return ok({ id, title: row.title });
}

export async function reorderVideos(ids: readonly string[]): Promise<Result<{ count: number }>> {
  const existing = await db.video.findMany({ select: { id: true } });
  if (
    !sameMembers(
      ids,
      existing.map((row) => row.id),
    )
  ) {
    return fail("The list changed while you were editing it. Reload and try again.");
  }
  await db.$transaction(
    ids.map((id, index) => db.video.update({ where: { id }, data: { sortOrder: index } })),
  );
  await publishContent(["managed"]);
  return ok({ count: ids.length });
}
