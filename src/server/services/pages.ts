import "server-only";

import { fail, ok, type Result } from "@/lib/result";
import { isProtectedPage } from "@/lib/protected-pages";
import { isReservedSlug } from "@/lib/reserved-slugs";
import { slugify } from "@/lib/slug";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import { pingIndexNow } from "@/server/seo/indexnow";
import type { PageTemplate, Prisma } from "@/generated/prisma/client";
import type { SeoRow } from "@/server/repositories/pages";

/**
 * What happens to a page between the editor and the database — docs/06
 * section 1, docs/04 sections 5-6.
 *
 * This file is every service-level move on a `Page`: create, duplicate, edit
 * the Settings tab, delete, and — Phase 7a Stage 2's own piece — publish,
 * unpublish, restore a revision and save the SEO tab. One file rather than a
 * second `page-publish-service.ts`, because `page-publish.ts` (the actions
 * file) is the thing that was split in two to let two people work on Stage 2
 * at once; the service layer was never the contested ground, and a second
 * service file would only be two places to look for what a `Page` can do.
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
    if (!isReservedSlug(slug) && (!existing || existing.id === excludeId)) return slug;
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
    if (isReservedSlug(slug)) return fail(`"/${slug}" is an address the website uses itself.`);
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
    // A redirect away from the address now in use would hide the page, and
    // moving a page back would send visitors round in a circle.
    if (slugChanged) {
      await tx.redirect.updateMany({
        where: { fromPath: pathOf(slug) },
        data: { isActive: false },
      });
    }
  });

  // An unpublished page has no public reader to tell. On a published one the
  // title, the address, the parent and the sitemap switch are all things a
  // visitor or a search engine sees, and this save is their only one.
  if (current.status === "PUBLISHED") await publishContent(["pages"]);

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

/**
 * The services manager's drag order — docs/06 section 1: "/admin/services —
 * service order, icons, summaries." A service *is* a page with
 * `isServicePage: true` (docs/06), so reordering is a `serviceOrder` write on
 * each row, not a table of its own.
 *
 * Takes every service page's id, in the order they should now have — the
 * screen always drags the whole list, so there is nothing partial to merge.
 * Ids the list does not recognise (a page deleted or unmarked as a service
 * since the screen loaded) are ignored rather than failing the whole save.
 */
export async function reorderServices(
  orderedIds: readonly string[],
): Promise<Result<{ count: number }>> {
  const services = await db.page.findMany({
    where: { isServicePage: true, id: { in: [...orderedIds] } },
    select: { id: true },
  });
  const known = new Set(services.map((row) => row.id));
  const ids = orderedIds.filter((id) => known.has(id));

  await db.$transaction(
    ids.map((id, index) => db.page.update({ where: { id }, data: { serviceOrder: index } })),
  );
  await publishContent(["pages"]);

  return ok({ count: ids.length });
}

/**
 * The sitemap screen's own toggle — docs/14 Phase 9b-1, docs/08 section B6.
 *
 * Deliberately not `updatePageSettings`: that action requires `pages:edit`,
 * and the sitemap preview + exclude-toggle list lives on `/admin/seo/
 * robots-sitemap`, gated on `seo:manage` only. A one-column write needs its
 * own narrow action rather than widening `pages:edit`'s surface to a
 * screen that should never need it.
 */
export async function setPageIncludeInSitemap(
  pageId: string,
  includeInSitemap: boolean,
): Promise<Result<{ readonly id: string; readonly includeInSitemap: boolean }>> {
  const page = await db.page.findUnique({ where: { id: pageId }, select: { id: true } });
  if (!page) return fail("That page no longer exists.");

  await db.page.update({ where: { id: pageId }, data: { includeInSitemap } });
  await publishContent(["pages"]);

  return ok({ id: pageId, includeInSitemap });
}

/* ── publish, unpublish, restore (Phase 7a Stage 2) ───────────────────── */

/**
 * The shape written into `PageRevision.snapshot` — `{ title, sections[], seo }`
 * per the model's own comment.
 *
 * `sections` is the same per-section dict `getPageDetail` and `loadPageByPath`
 * both build from `PageSection` rows — id/type/variant/isVisible/anchor spread
 * with the envelope, plus `data` — rather than the parsed `Section[]`. Storing
 * the raw dict is what lets the read side run it through `parseSections` the
 * same way it already does for a live row, instead of inventing a second
 * shape to transform back out of.
 */
type PageSnapshot = {
  readonly title: string;
  readonly sections: ReadonlyArray<Record<string, unknown>>;
  readonly seo: SeoRow | null;
};

function rawSectionOf(section: {
  id: string;
  type: string;
  variant: string;
  isVisible: boolean;
  anchor: string | null;
  envelope: Prisma.JsonValue;
  data: Prisma.JsonValue;
}): Record<string, unknown> {
  return {
    id: section.id,
    type: section.type,
    variant: section.variant,
    isVisible: section.isVisible,
    ...(section.anchor ? { anchor: section.anchor } : {}),
    ...(section.envelope as Record<string, unknown>),
    data: section.data,
  };
}

function seoRowOf(
  seo: {
    metaTitle: string | null;
    metaDescription: string | null;
    focusKeyword: string | null;
    canonicalUrl: string | null;
    robotsIndex: boolean;
    robotsFollow: boolean;
    ogTitle: string | null;
    ogDescription: string | null;
    ogImageId: string | null;
    twitterCard: string;
    schemaType: string | null;
    schemaExtra: Prisma.JsonValue | null;
  } | null,
): SeoRow | null {
  if (!seo) return null;
  return {
    metaTitle: seo.metaTitle,
    metaDescription: seo.metaDescription,
    focusKeyword: seo.focusKeyword,
    canonicalUrl: seo.canonicalUrl,
    robotsIndex: seo.robotsIndex,
    robotsFollow: seo.robotsFollow,
    ogTitle: seo.ogTitle,
    ogDescription: seo.ogDescription,
    ogImageId: seo.ogImageId,
    twitterCard: seo.twitterCard,
    schemaType: seo.schemaType,
    schemaExtra: seo.schemaExtra,
  };
}

export type PublishedPage = { readonly id: string; readonly publishedAt: Date };

export type PublishInput = {
  /** The revision's own note — docs/04 section 6. */
  readonly note?: string | undefined;
  /** Who did it, for `PageRevision.createdById`. Null for a system actor. */
  readonly actorId: string | null;
};

/**
 * Publish — docs/04 section 6, D-108.
 *
 * Snapshots the current draft (sections + SEO, as they stand right now) into
 * a new `PageRevision`, points `publishedRevisionId` at it, and marks the page
 * live. `loadPageByPath` (`src/content/sources/database.ts`) is what actually
 * switches a visitor over to reading this snapshot instead of the live rows —
 * this function is the write side of the same decision, and the two cannot be
 * separated: a revision nothing ever reads is not a publish.
 */
export async function publishPage(
  pageId: string,
  input: PublishInput,
): Promise<Result<PublishedPage>> {
  const page = await db.page.findUnique({
    where: { id: pageId },
    include: { sections: { orderBy: { sortOrder: "asc" } }, seo: true },
  });
  if (!page) return fail("That page no longer exists.");

  const snapshot: PageSnapshot = {
    title: page.title,
    sections: page.sections.map(rawSectionOf),
    seo: seoRowOf(page.seo),
  };

  const publishedAt = new Date();

  await db.$transaction(async (tx) => {
    const revision = await tx.pageRevision.create({
      data: {
        pageId,
        snapshot: snapshot as unknown as Prisma.InputJsonValue,
        ...(input.note?.trim() ? { note: input.note.trim().slice(0, 160) } : {}),
        createdById: input.actorId,
      },
      select: { id: true },
    });

    await tx.page.update({
      where: { id: pageId },
      data: {
        publishedRevisionId: revision.id,
        status: "PUBLISHED",
        publishedAt,
        hasUnpublishedChanges: false,
      },
    });

    // Another page may have lived here and left a redirect behind when it
    // moved; the proxy follows those first, so the page would never be seen.
    await tx.redirect.updateMany({
      where: { fromPath: pathOf(page.slug), isActive: true },
      data: { isActive: false },
    });
  });

  await publishContent(["pages"]);
  pingIndexNow(pathOf(page.slug));

  return ok({ id: pageId, publishedAt });
}

export type UnpublishedPage = { readonly id: string };

/**
 * Unpublish — docs/04 section 6: sets `Page.status` to `DRAFT`, so the
 * `status !== "PUBLISHED"` check `loadPageByPath` already makes answers 404
 * for this page without any further change there.
 *
 * `publishedRevisionId` is left alone on purpose: publishing again should not
 * have to start from an empty revision history, and the id is harmless while
 * `status` keeps the route closed.
 */
export async function unpublishPage(pageId: string): Promise<Result<UnpublishedPage>> {
  const page = await db.page.findUnique({
    where: { id: pageId },
    select: { id: true, slug: true, status: true },
  });
  if (!page) return fail("That page no longer exists.");
  if (page.status !== "PUBLISHED") return fail("This page is not published.");

  await db.page.update({ where: { id: pageId }, data: { status: "DRAFT" } });
  await publishContent(["pages"]);
  pingIndexNow(pathOf(page.slug));

  return ok({ id: pageId });
}

export type RestoredRevision = { readonly id: string };

/**
 * Restore a revision's sections into the live draft — docs/04 section 6.
 *
 * Draft-only: this never calls `publishContent` and never touches
 * `publishedRevisionId`. A restore puts a past version back in front of the
 * editor to review and publish again on purpose, it does not put it in front
 * of a visitor by itself — the exact distinction `hasUnpublishedChanges: true`
 * is for.
 */
export async function restoreRevision(
  pageId: string,
  revisionId: string,
): Promise<Result<RestoredRevision>> {
  const revision = await db.pageRevision.findUnique({
    where: { id: revisionId },
    select: { pageId: true, snapshot: true },
  });
  if (!revision || revision.pageId !== pageId) return fail("That revision no longer exists.");

  const snapshot = revision.snapshot as { sections?: unknown } | null;
  const rawSections = Array.isArray(snapshot?.sections) ? snapshot.sections : [];

  await db.$transaction(async (tx) => {
    await tx.pageSection.deleteMany({ where: { pageId } });

    if (rawSections.length > 0) {
      await tx.pageSection.createMany({
        data: rawSections.map((raw, index) => {
          const section = raw as Record<string, unknown>;
          const { id, type, variant, isVisible, anchor, data, ...envelope } = section;
          return {
            ...(typeof id === "string" && id ? { id } : {}),
            pageId,
            type: typeof type === "string" ? type : "",
            variant: typeof variant === "string" ? variant : "",
            sortOrder: index,
            isVisible: Boolean(isVisible),
            ...(typeof anchor === "string" && anchor ? { anchor } : {}),
            envelope: envelope as Prisma.InputJsonValue,
            data: data as Prisma.InputJsonValue,
          };
        }),
      });
    }

    await tx.page.update({ where: { id: pageId }, data: { hasUnpublishedChanges: true } });
  });

  return ok({ id: pageId });
}

/* ── the SEO tab (Phase 7a Stage 2) ───────────────────────────────────── */

export type SeoInput = {
  readonly pageId: string;
  readonly metaTitle: string | null;
  readonly metaDescription: string | null;
  readonly focusKeyword: string | null;
  readonly canonicalUrl: string | null;
  readonly robotsIndex: boolean;
  readonly robotsFollow: boolean;
  readonly ogTitle: string | null;
  readonly ogDescription: string | null;
  readonly ogImageId: string | null;
  readonly twitterCard: string;
  readonly schemaType: string | null;
};

export type SavedSeo = { readonly pageId: string };

/**
 * The SEO tab's save — docs/04 section 5, docs/08.
 *
 * Live, like the Settings tab: `SeoMeta` has no draft form of its own (the
 * public read, `seoOf` in `database.ts`, already reads it straight off the
 * `Page` join, publish-gated only by `Page.status`), so there is nothing for
 * this to stage behind a Publish click.
 *
 * `schemaExtra` is not in `data`, deliberately: nothing writes it yet (Phase
 * 9b-2 Stage 2's own scope note), and `Prisma.JsonNullValueInput`'s typing
 * makes "pass the column through unchanged" awkward to spell for a field
 * this upsert otherwise never touches — omitting the key from `data` already
 * does that, for both `create` (where it is simply absent, same as before
 * this field existed) and `update` (where Prisma only writes keys present).
 */
export async function updatePageSeo(input: SeoInput): Promise<Result<SavedSeo>> {
  const page = await db.page.findUnique({ where: { id: input.pageId }, select: { id: true } });
  if (!page) return fail("That page no longer exists.");

  const data = {
    metaTitle: input.metaTitle,
    metaDescription: input.metaDescription,
    focusKeyword: input.focusKeyword,
    canonicalUrl: input.canonicalUrl,
    robotsIndex: input.robotsIndex,
    robotsFollow: input.robotsFollow,
    ogTitle: input.ogTitle,
    ogDescription: input.ogDescription,
    ogImageId: input.ogImageId,
    twitterCard: input.twitterCard,
    schemaType: input.schemaType,
  };

  await db.seoMeta.upsert({
    where: { pageId: input.pageId },
    create: { pageId: input.pageId, ...data },
    update: data,
  });

  await publishContent(["pages"]);

  return ok({ pageId: input.pageId });
}
