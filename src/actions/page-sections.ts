"use server";

import { z } from "zod";

import type { Result } from "@/lib/result";
import { fail, ok } from "@/lib/result";
import { createAction } from "@/server/actions/create-action";
import { db } from "@/server/db";
import { pruneEmpty } from "@/sections/prune";
import { parseSections } from "@/sections/section";
import type { Prisma } from "@/generated/prisma/client";

/**
 * Saving the Content tab's section list — Phase 7a Stage 2 (docs/04 section
 * 4, docs/06 section 1).
 *
 * This is autosave for the **draft** only: it writes `PageSection` rows and,
 * for a page that is already live, flags `hasUnpublishedChanges` so the
 * Publish button (the other half of this stage, in `page-publish.ts`) knows
 * there is something to review. It never calls `publishContent` itself —
 * going live is a decision an editor makes on purpose, not a side effect of
 * three seconds of typing.
 *
 * The client already ran `sectionSchema` against each section before it got
 * here (the editor's own `react-hook-form` resolver), but that pass is
 * advisory — a browser is not a trust boundary. `parseSections` runs again
 * here, the same function `getPageDetail` and the public reader both use, so
 * a payload that would not survive being read back cannot reach the database
 * in the first place.
 */
const sectionsSchema = z.strictObject({
  pageId: z.string().trim().min(1).max(30),
  // Re-validated as `Section[]` by `parseSections` below, not trusted as
  // typed input here — see the module comment.
  sections: z.array(z.unknown()).max(200),
});

export type SavedSections = { readonly id: string; readonly count: number };

const saveSectionsForPage = createAction<typeof sectionsSchema, SavedSections>({
  access: "pages:edit",
  schema: sectionsSchema,
  audit: ({ input, data }) => ({
    action: "page.sections",
    entityType: "page",
    entityId: input.pageId,
    summary: `${data.count} section${data.count === 1 ? "" : "s"}`,
  }),
  handler: async ({ input }) => {
    const page = await db.page.findUnique({
      where: { id: input.pageId },
      select: { id: true, status: true },
    });
    if (!page) return fail("That page no longer exists.");

    let sections;
    try {
      try {
        sections = parseSections(input.sections);
      } catch (first) {
        // An optional group nobody filled in arrives as empty keys and fails
        // its own schema (`pruneEmpty` explains). One more try without them.
        // If it still fails, the original error is the one that names the
        // field the editor actually has to fix.
        try {
          sections = parseSections(input.sections.map(pruneEmpty));
        } catch {
          throw first;
        }
      }
    } catch (error) {
      // `parseSections` throws with the section index and the zod issues
      // already formatted into its message (see its own comment) — exactly
      // what an editor needs to find the field that broke.
      return fail(error instanceof Error ? error.message : "One of these sections is not valid.");
    }

    await db.$transaction(async (tx) => {
      // Delete-and-recreate, in one transaction, rather than diffing: a page
      // has at most a few dozen sections, so there is nothing to save by
      // computing a minimal update, and "replace everything with what the
      // editor is looking at" is the simplest rule that cannot drift from
      // what the screen shows.
      await tx.pageSection.deleteMany({ where: { pageId: input.pageId } });

      if (sections.length > 0) {
        await tx.pageSection.createMany({
          data: sections.map((section, index) => ({
            // The id the client sent is written as-is, never minted fresh
            // here. An existing section already carries its real database
            // id by the time it reaches this action (the editor loaded it
            // from `getPageDetail`); a section added in this same session
            // carries a client-generated id (`ContentTab`'s job) that
            // becomes its real id on this first save. Either way the id a
            // reader sees today is the id it sees tomorrow — load-bearing
            // for `anchor-nav` and for anything else that keeps a section's
            // identity across a save.
            id: section.id,
            pageId: input.pageId,
            type: section.type,
            variant: section.variant,
            sortOrder: index,
            isVisible: section.isVisible,
            anchor: section.anchor ?? null,
            envelope: {
              ...(section.heading ? { heading: section.heading } : {}),
              theme: section.theme,
              spacing: section.spacing,
              ...(section.backgroundImage ? { backgroundImage: section.backgroundImage } : {}),
            },
            data: section.data as Prisma.InputJsonValue,
          })),
        });
      }

      if (page.status === "PUBLISHED") {
        await tx.page.update({
          where: { id: input.pageId },
          data: { hasUnpublishedChanges: true },
        });
      }
    });

    return ok({ id: input.pageId, count: sections.length });
  },
});

/** The Content tab's autosave — draft only, never publishes. */
export async function saveSectionsAction(input: unknown): Promise<Result<SavedSections>> {
  return await saveSectionsForPage(input);
}
