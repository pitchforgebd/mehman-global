import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { isProtectedPage } from "@/lib/protected-pages";
import { slugify } from "@/lib/slug";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import type { PageTemplate, Prisma } from "@/generated/prisma/client";

/**
 * What happens to a page between the editor and the database — docs/06
 * section 1, docs/04 sections 5-6.
 *
 * This file is the page-level moves: create, duplicate, edit the Settings
 * tab, delete. Publishing, revisions and the SEO tab are Phase 7a's Stage 2
 * and live in their own files (`page-publish.ts`), so the two pieces of work
 * never touch the same module.
 */

/** `""` → `/`, `"about-us"` → `/about-us` — the same rule `database.ts` uses. */
export function pathOf(slug: string): string {
  return slug === "" ? "/" : `/${slug}`;
}

async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  let slug = base;
  let suffix = 2;
  // Bounded by how many pages could plausibly share a title; a runaway loop
  // here would mean something else is wrong.
  while (suffix < 1000) {
    const existing = await db.page.findUnique({ where: { slug }, select: { id: true } });
    if (!existing || existing.id === excludeId) return slug;
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  throw new Error(`Could not find a free slug starting from "${base}"`);
}

export type NewPageInput = {
  readonly title: string;
  readonly template: PageTemplate;
  readonly parentId?: string | undefined;
};

export type CreatedPage = { readonly id: string; readonly slug: string };

/** A fresh, unpublished page — the slug is suggested from the title and made unique. */
export async function createPage(input: NewPageInput): Promise<Result<CreatedPage>> {
  const title = input.title.trim();
  if (!title) return fail("Give the page a title first.");

  const slug = await uniqueSlug(slugify(title) || "page");

  const row = await db.page.create({
    data: {
      title: title.slice(0, 160),
      slug,
      template: input.template,
      ...(input.parentId ? { parentId: input.parentId } : {}),
    },
    select: { id: true, slug: true },
  });

  return ok(row);
}

/**
 * A copy of a page's current draft — sections and SEO, never its publish
 * state. A duplicate starts as a draft even when the original is live: it is
 * new content nobody has reviewed yet, and publishing it is a decision the
 * editor makes on purpose, not a side effect of copying something else.
 */
export async function duplicatePage(sourceId: string): Promise<Result<CreatedPage>> {
  const source = await db.page.findUnique({
    where: { id: sourceId },
    include: { sections: { orderBy: { sortOrder: "asc" } }, seo: true },
  });
  if (!source) return fail("That page no longer exists.");

  const slug = await uniqueSlug(`${source.slug || "home"}-copy`);

  const created = await db.page.create({
    data: {
      title: `${source.title} (copy)`.slice(0, 160),
      slug,
      template: source.template,
      ...(source.parentId ? { parentId: source.parentId } : {}),
      sections: {
        create: source.sections.map((section) => ({
          type: section.type,
          variant: section.variant,
          sortOrder: section.sortOrder,
          isVisible: section.isVisible,
          ...(section.anchor ? { anchor: section.anchor } : {}),
          envelope: section.envelope as Prisma.InputJsonValue,
          data: section.data as Prisma.InputJsonValue,
        })),
      },
      ...(source.seo
        ? {
            seo: {
              create: {
                metaTitle: source.seo.metaTitle,
                metaDescription: source.seo.metaDescription,
                focusKeyword: source.seo.focusKeyword,
                canonicalUrl: source.seo.canonicalUrl,
                robotsIndex: source.seo.robotsIndex,
                robotsFollow: source.seo.robotsFollow,
                ogTitle: source.seo.ogTitle,
                ogDescription: source.seo.ogDescription,
                ogImageId: source.seo.ogImageId,
                twitterCard: source.seo.twitterCard,
                schemaType: source.seo.schemaType,
                ...(source.seo.schemaExtra !== null && source.seo.schemaExtra !== undefined
                  ? { schemaExtra: source.seo.schemaExtra }
                  : {}),
              },
            },
          }
        : {}),
    },
    select: { id: true, slug: true },
  });

  return ok(created);
}

export type PageSettingsInput = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly template: PageTemplate;
  readonly parentId: string | null;
  readonly includeInSitemap: boolean;
  readonly isServicePage: boolean;
  readonly serviceIcon: string | null;
  readonly serviceSummary: string | null;
  readonly serviceOrder: number;
};

export type SavedPageSettings = { readonly id: string; readonly slug: string };

/**
 * The Settings tab — docs/04 section 5. Everything here is a live column on
 * `Page`, not a draft: there is no "unpublished title", so a save here takes
 * effect immediately rather than waiting on the Content tab's Publish.
 *
 * A slug change on a page the public site can already reach leaves a trail:
 * a `Redirect` row from the old path to the new one, in the same transaction
 * as the rename so the two can never disagree. This only writes the row —
 * D-095 is the decision that *serving* a redirect is Phase 9's job, and
 * nothing here makes a visitor's browser follow it yet.
 */
export async function updatePageSettings(
  input: PageSettingsInput,
): Promise<Result<SavedPageSettings>> {
  const current = await db.page.findUnique({
    where: { id: input.id },
    select: { slug: true, status: true },
  });
  if (!current) return fail("That page no longer exists.");

  const slug = input.slug.trim();
  if (isProtectedPage(current.slug) && slug !== current.slug) {
    return fail("This page's address is fixed — links and popups across the site depend on it.");
  }

  const slugChanged = slug !== current.slug;
  if (slugChanged) {
    const available = await slugIsFree(slug, input.id);
    if (!available) return fail(`"/${slug}" is already in use by another page.`);
  }

  await db.$transaction(async (tx) => {
    await tx.page.update({
      where: { id: input.id },
      data: {
        title: input.title.trim().slice(0, 160),
        slug,
        template: input.template,
        parentId: input.parentId,
        includeInSitemap: input.includeInSitemap,
        isServicePage: input.isServicePage,
        serviceIcon: input.serviceIcon,
        serviceSummary: input.serviceSummary,
        serviceOrder: input.serviceOrder,
      },
    });

    if (slugChanged && current.status === "PUBLISHED") {
      await tx.redirect.upsert({
        where: { fromPath: pathOf(current.slug) },
        create: { fromPath: pathOf(current.slug), toPath: pathOf(slug) },
        update: { toPath: pathOf(slug), isActive: true },
      });
    }
  });

  // Only a published page's slug change is visible to anyone outside the
  // admin: an unpublished page has no public reader to tell, and nothing
  // else this function touches changes what `database.ts` has already cached.
  if (slugChanged && current.status === "PUBLISHED") await publishContent(["pages"]);

  return ok({ id: input.id, slug });
}

async function slugIsFree(slug: string, excludeId: string): Promise<boolean> {
  const existing = await db.page.findUnique({ where: { slug }, select: { id: true } });
  return !existing || existing.id === excludeId;
}

export type DeletedPage = { readonly id: string; readonly title: string };

/** docs/06 section 1: the home page and the system pages are edited, never deleted. */
export async function deletePage(id: string): Promise<Result<DeletedPage>> {
  const page = await db.page.findUnique({
    where: { id },
    select: { id: true, title: true, slug: true },
  });
  if (!page) return fail("That page no longer exists.");

  if (isProtectedPage(page.slug)) {
    return fail(`"${page.title}" is a system page and cannot be deleted, only edited.`);
  }

  await db.page.delete({ where: { id } });
  await publishContent(["pages"]);

  return ok({ id: page.id, title: page.title });
}
