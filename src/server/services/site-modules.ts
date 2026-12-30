import "server-only";

import {
  Prisma,
  type CountryGroup,
  type MediaKind,
  type OfferingKind,
} from "@/generated/prisma/client";
import { fail, ok, type Result } from "@/lib/result";
import type { RichDoc } from "@/lib/rich-doc";
import { nextFree } from "@/lib/entry-slugs";
import { slugify } from "@/lib/slug";
import type { LinkValue } from "@/sections/link";
import { publishContent } from "@/server/cache/publish";
import { db } from "@/server/db";
import { mediaProblem, nextPosition, sameMembers } from "@/server/services/managed-shared";

/**
 * Hero slides, the welcome popup, job seeker categories, employer solutions
 * and countries (D-168). One file because the five do the same four things:
 * save, delete, reorder, publish.
 */
const GONE = "That item no longer exists. Reload the page.";
const STALE = "The list changed while you were editing it. Reload and try again.";
const PICTURE: readonly MediaKind[] = ["IMAGE"];

type Saved = Result<{ id: string }>;
type Deleted = Result<{ id: string; name: string }>;

async function published<T>(data: T): Promise<Result<T>> {
  await publishContent(["managed"]);
  return ok(data);
}

/** A JSON column written as SQL NULL when there is no document. */
export function docColumn(doc: RichDoc): Prisma.InputJsonValue | typeof Prisma.DbNull {
  return doc ? (doc as Prisma.InputJsonValue) : Prisma.DbNull;
}

/* ── hero slides ─────────────────────────────────────────────────────────── */

export type HeroSlideInput = {
  readonly imageMediaId: string;
  readonly imageAlt: string;
  readonly title: string;
  readonly text: string;
  readonly buttons: readonly LinkValue[];
  readonly isVisible: boolean;
};

export async function saveHeroSlide(id: string | null, input: HeroSlideInput): Promise<Saved> {
  const problem = await mediaProblem([input.imageMediaId], PICTURE, "slide picture");
  if (problem) return fail(problem);
  const data = { ...input, buttons: input.buttons as unknown as Prisma.InputJsonValue };
  if (id) {
    if (!(await db.heroSlide.findUnique({ where: { id }, select: { id: true } })))
      return fail(GONE);
    await db.heroSlide.update({ where: { id }, data });
    return await published({ id });
  }
  const sortOrder = nextPosition(await db.heroSlide.aggregate({ _max: { sortOrder: true } }));
  return await published(
    await db.heroSlide.create({ data: { ...data, sortOrder }, select: { id: true } }),
  );
}

export async function deleteHeroSlide(id: string): Promise<Deleted> {
  const row = await db.heroSlide.findUnique({ where: { id }, select: { title: true } });
  if (!row) return fail(GONE);
  await db.heroSlide.delete({ where: { id } });
  return await published({ id, name: row.title });
}

export async function reorderHeroSlides(
  ids: readonly string[],
): Promise<Result<{ count: number }>> {
  const rows = await db.heroSlide.findMany({ select: { id: true } });
  if (
    !sameMembers(
      ids,
      rows.map((row) => row.id),
    )
  )
    return fail(STALE);
  await db.$transaction(
    ids.map((id, sortOrder) => db.heroSlide.update({ where: { id }, data: { sortOrder } })),
  );
  return await published({ count: ids.length });
}

/* ── welcome popup ───────────────────────────────────────────────────────── */

export type WelcomePopupInput = {
  readonly name: string;
  readonly desktopMediaId: string;
  readonly mobileMediaId: string | null;
  readonly imageAlt: string;
  readonly link: string | null;
  readonly startsAt: Date | null;
  readonly endsAt: Date | null;
  readonly isVisible: boolean;
};

export async function saveWelcomePopup(
  id: string | null,
  input: WelcomePopupInput,
): Promise<Saved> {
  const problem = await mediaProblem(
    [input.desktopMediaId, ...(input.mobileMediaId ? [input.mobileMediaId] : [])],
    PICTURE,
    "popup picture",
  );
  if (problem) return fail(problem);
  if (id) {
    if (!(await db.welcomePopup.findUnique({ where: { id }, select: { id: true } })))
      return fail(GONE);
    await db.welcomePopup.update({ where: { id }, data: input });
    return await published({ id });
  }
  const sortOrder = nextPosition(await db.welcomePopup.aggregate({ _max: { sortOrder: true } }));
  return await published(
    await db.welcomePopup.create({ data: { ...input, sortOrder }, select: { id: true } }),
  );
}

export async function deleteWelcomePopup(id: string): Promise<Deleted> {
  const row = await db.welcomePopup.findUnique({ where: { id }, select: { name: true } });
  if (!row) return fail(GONE);
  await db.welcomePopup.delete({ where: { id } });
  return await published({ id, name: row.name });
}

export async function reorderWelcomePopups(
  ids: readonly string[],
): Promise<Result<{ count: number }>> {
  const rows = await db.welcomePopup.findMany({ select: { id: true } });
  if (
    !sameMembers(
      ids,
      rows.map((row) => row.id),
    )
  )
    return fail(STALE);
  await db.$transaction(
    ids.map((id, sortOrder) => db.welcomePopup.update({ where: { id }, data: { sortOrder } })),
  );
  return await published({ count: ids.length });
}

/* ── job seeker categories and employer solutions ────────────────────────── */

export type OfferingInput = {
  readonly title: string;
  /** Empty to make one from the title. */
  readonly slug: string;
  readonly imageMediaId: string | null;
  readonly imageAlt: string | null;
  readonly shortDescription: string;
  readonly longDescription: RichDoc;
  readonly showOnHome: boolean;
  readonly seoTitle: string | null;
  readonly seoDescription: string | null;
  readonly isVisible: boolean;
};

export async function saveOffering(
  kind: OfferingKind,
  id: string | null,
  input: OfferingInput,
): Promise<Saved> {
  const current = id ? await db.offering.findFirst({ where: { id, kind } }) : null;
  if (id && !current) return fail(GONE);
  if (input.imageMediaId) {
    const problem = await mediaProblem([input.imageMediaId], PICTURE, "picture");
    if (problem) return fail(problem);
  }

  const slug = input.slug || current?.slug || slugify(input.title);
  if (!slug) {
    const message = "Type an address in English letters, for example welding-and-fabrication";
    return fail(message, { slug: [message] });
  }
  const taken = await db.offering.findUnique({
    where: { kind_slug: { kind, slug } },
    select: { id: true, title: true },
  });
  if (taken && taken.id !== id) {
    const message = `“${taken.title}” already uses that address. Choose another.`;
    return fail(message, { slug: [message] });
  }

  const data = { ...input, slug, longDescription: docColumn(input.longDescription) };
  if (id) {
    await db.offering.update({ where: { id }, data });
    return await published({ id });
  }
  const sortOrder = nextPosition(
    await db.offering.aggregate({ where: { kind }, _max: { sortOrder: true } }),
  );
  return await published(
    await db.offering.create({ data: { ...data, kind, sortOrder }, select: { id: true } }),
  );
}

export async function deleteOffering(kind: OfferingKind, id: string): Promise<Deleted> {
  const row = await db.offering.findFirst({ where: { id, kind }, select: { title: true } });
  if (!row) return fail(GONE);
  await db.offering.delete({ where: { id } });
  return await published({ id, name: row.title });
}

export async function reorderOfferings(
  kind: OfferingKind,
  ids: readonly string[],
): Promise<Result<{ count: number }>> {
  const rows = await db.offering.findMany({ where: { kind }, select: { id: true } });
  if (
    !sameMembers(
      ids,
      rows.map((row) => row.id),
    )
  )
    return fail(STALE);
  await db.$transaction(
    ids.map((id, sortOrder) => db.offering.update({ where: { id }, data: { sortOrder } })),
  );
  return await published({ count: ids.length });
}

/* ── countries ───────────────────────────────────────────────────────────── */

export type CountryInput = {
  readonly name: string;
  readonly isoCode: string | null;
  readonly flagMediaId: string | null;
  readonly group: CountryGroup;
  readonly cities: string | null;
  readonly work: string | null;
  /** Empty to make one from the name. */
  readonly slug: string;
  readonly imageMediaId: string | null;
  readonly imageAlt: string | null;
  readonly shortDescription: string | null;
  readonly longDescription: RichDoc;
  readonly seoTitle: string | null;
  readonly seoDescription: string | null;
  readonly isVisible: boolean;
};

export async function saveCountry(id: string | null, input: CountryInput): Promise<Saved> {
  const others = await db.country.findMany({
    where: id ? { id: { not: id } } : {},
    select: { name: true, slug: true },
  });
  const current = id
    ? await db.country.findUnique({ where: { id }, select: { slug: true } })
    : null;
  if (id && !current) return fail(GONE);
  if (input.imageMediaId) {
    const problem = await mediaProblem([input.imageMediaId], PICTURE, "picture");
    if (problem) return fail(problem);
  }
  if (input.flagMediaId) {
    const problem = await mediaProblem([input.flagMediaId], ["IMAGE", "SVG"], "flag");
    if (problem) return fail(problem);
  }
  const taken = await db.country.findUnique({ where: { name: input.name }, select: { id: true } });
  if (taken && taken.id !== id) {
    const message = "That country is already in the list.";
    return fail(message, { name: [message] });
  }

  // A typed address must be free; one made from the name takes the next number.
  const owner = input.slug ? others.find((row) => row.slug === input.slug) : undefined;
  if (owner) {
    const message = `“${owner.name}” already uses that address. Choose another.`;
    return fail(message, { slug: [message] });
  }
  const slug =
    input.slug ||
    current?.slug ||
    nextFree(
      slugify(input.name) || "country",
      new Set(others.flatMap((row) => (row.slug ? [row.slug] : []))),
    );
  const data = { ...input, slug, longDescription: docColumn(input.longDescription) };
  if (id) {
    await db.country.update({ where: { id }, data });
    return await published({ id });
  }
  const sortOrder = nextPosition(await db.country.aggregate({ _max: { sortOrder: true } }));
  return await published(
    await db.country.create({ data: { ...data, sortOrder }, select: { id: true } }),
  );
}

export async function deleteCountry(id: string): Promise<Deleted> {
  const row = await db.country.findUnique({ where: { id }, select: { name: true } });
  if (!row) return fail(GONE);
  await db.country.delete({ where: { id } });
  return await published({ id, name: row.name });
}

export async function reorderCountries(ids: readonly string[]): Promise<Result<{ count: number }>> {
  const rows = await db.country.findMany({ select: { id: true } });
  if (
    !sameMembers(
      ids,
      rows.map((row) => row.id),
    )
  )
    return fail(STALE);
  await db.$transaction(
    ids.map((id, sortOrder) => db.country.update({ where: { id }, data: { sortOrder } })),
  );
  return await published({ count: ids.length });
}
