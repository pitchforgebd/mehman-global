import "server-only";

import { isProtectedPage } from "@/lib/protected-pages";
import { fail, ok, type Result } from "@/lib/result";
import type { RichDoc } from "@/lib/rich-doc";
import { RESERVED_SLUGS } from "@/lib/reserved-slugs";
import { slugify } from "@/lib/slug";
import { nextFree } from "@/lib/entry-slugs";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import { pingIndexNow } from "@/server/seo/indexnow";
import { mediaProblem } from "@/server/services/managed-shared";
import { pathOf } from "@/server/services/pages";
import { docColumn } from "@/server/services/site-modules";

/**
 * The Services screen's writes (D-170).
 *
 * A service is still a page: its address, its links, its SEO and its place in
 * the sitemap stay on the `Page` row, so nothing that points at it changes. A
 * `ServiceDetail` row beside it holds the simple form's fields, and while it
 * exists the page draws those instead of its sections. The sections are never
 * written here, which is what makes `restoreSections` possible.
 */
const GONE = "That service no longer exists. Reload the page.";

export type ServiceInput = {
  readonly title: string;
  readonly category: string | null;
  readonly subtitle: string | null;
  readonly imageMediaId: string | null;
  readonly imageAlt: string | null;
  readonly shortDescription: string | null;
  readonly longDescription: RichDoc;
  /** Empty to make one from the title, or to keep the present one. */
  readonly slug: string;
  readonly seoTitle: string | null;
  readonly seoDescription: string | null;
  readonly showOnHome: boolean;
  readonly isVisible: boolean;
};

/** What the signed-in person may do, beyond the edit permission the action needs. */
export type ServiceRights = { readonly create: boolean; readonly publish: boolean };

export async function saveService(
  id: string | null,
  input: ServiceInput,
  rights: ServiceRights,
): Promise<Result<{ id: string; slug: string }>> {
  const current = id
    ? await db.page.findFirst({
        where: { id, isServicePage: true },
        select: { slug: true, status: true, publishedAt: true },
      })
    : null;
  if (id && !current) return fail(GONE);
  if (!id && !rights.create) return fail("Your account cannot add a service.");
  // Saving here is live at once, so it needs the permission publishing needs.
  const wasVisible = current?.status === "PUBLISHED";
  if ((wasVisible || input.isVisible) && !rights.publish)
    return fail("Your account cannot change what the website shows.");

  if (input.imageMediaId) {
    const problem = await mediaProblem([input.imageMediaId], ["IMAGE"], "picture");
    if (problem) return fail(problem);
  }

  const others = await db.page.findMany({
    where: id ? { id: { not: id } } : {},
    select: { slug: true },
  });
  const taken = new Set([...others.map((row) => row.slug), ...RESERVED_SLUGS]);
  const slug = input.slug || current?.slug || nextFree(slugify(input.title) || "service", taken);
  if (slug !== current?.slug) {
    const message = taken.has(slug)
      ? `“/${slug}” is already in use by another page.`
      : current && isProtectedPage(current.slug)
        ? "This page's address is fixed, because forms and links across the site depend on it."
        : null;
    if (message) return fail(message, { slug: [message] });
  }

  const page = {
    title: input.title,
    slug,
    status: input.isVisible ? ("PUBLISHED" as const) : ("DRAFT" as const),
    ...(input.isVisible && !current?.publishedAt ? { publishedAt: new Date() } : {}),
  };
  const detail = {
    category: input.category,
    subtitle: input.subtitle,
    shortDescription: input.shortDescription,
    longDescription: docColumn(input.longDescription),
    imageMediaId: input.imageMediaId,
    imageAlt: input.imageAlt,
    showOnHome: input.showOnHome,
  };
  const seo = { metaTitle: input.seoTitle, metaDescription: input.seoDescription };

  const savedId = await db.$transaction(async (tx) => {
    // A redirect away from the address now in use would hide the page, for a
    // new service as much as for one that moves.
    if (slug !== current?.slug) {
      await tx.redirect.updateMany({
        where: { fromPath: pathOf(slug) },
        data: { isActive: false },
      });
    }
    if (!id) {
      const created = await tx.page.create({
        data: {
          ...page,
          template: "SERVICE",
          isServicePage: true,
          serviceOrder:
            ((
              await tx.page.aggregate({
                where: { isServicePage: true },
                _max: { serviceOrder: true },
              })
            )._max.serviceOrder ?? -1) + 1,
          service: { create: detail },
          seo: { create: seo },
        },
        select: { id: true },
      });
      return created.id;
    }
    await tx.page.update({ where: { id }, data: page });
    await tx.serviceDetail.upsert({
      where: { pageId: id },
      create: { pageId: id, ...detail },
      update: detail,
    });
    await tx.seoMeta.upsert({
      where: { pageId: id },
      create: { pageId: id, ...seo },
      update: seo,
    });
    // A shared link to the old address keeps working.
    if (current && slug !== current.slug && wasVisible) {
      await tx.redirect.upsert({
        where: { fromPath: pathOf(current.slug) },
        create: { fromPath: pathOf(current.slug), toPath: pathOf(slug) },
        update: { toPath: pathOf(slug), isActive: true },
      });
    }
    return id;
  });

  await publishContent(["pages"]);
  if (input.isVisible || wasVisible) pingIndexNow(pathOf(slug));
  return ok({ id: savedId, slug });
}

/** Back to the page built from sections, as it was before the simple form. */
export async function restoreSections(id: string): Promise<Result<{ id: string; title: string }>> {
  const row = await db.page.findFirst({
    where: { id, isServicePage: true },
    select: {
      title: true,
      service: { select: { id: true } },
      _count: { select: { sections: true } },
    },
  });
  if (!row?.service) return fail(GONE);
  if (row._count.sections === 0) return fail("This service has no earlier page to go back to.");
  await db.serviceDetail.delete({ where: { pageId: id } });
  await publishContent(["pages"]);
  return ok({ id, title: row.title });
}
