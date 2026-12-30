import "server-only";

import type { CountryGroup, GallerySize, OfferingKind, Prisma } from "@/generated/prisma/client";
import { homeSections } from "@/content/fixtures/home";
import { pages as fixturePages } from "@/content/fixtures/pages";
import type { Result } from "@/lib/result";
import { richDocSchema, type RichDoc } from "@/lib/rich-doc";
import { linkValueSchema, type LinkValue } from "@/sections/link";
import type { Section } from "@/sections/section";
import { db } from "@/server/db";
import { proposalFrom } from "@/server/repositories/services";
import { addClients, updateClient } from "@/server/services/clients";
import { addImages, createAlbum, updateImage } from "@/server/services/gallery";
import { uploadImage } from "@/server/services/media";
import { createMenuItem, reorderMenuItems, updateMenuItem } from "@/server/services/menus";
import { publishPage } from "@/server/services/pages";
import { saveService } from "@/server/services/service-details";
import { saveCountry, saveHeroSlide, saveOffering } from "@/server/services/site-modules";

/**
 * Fills the dashboard screens with the approved design's content (D-170).
 *
 * Only ever adds. An entry is found by its address or name, and one that is
 * already there is left exactly as it is, so a second run does nothing and
 * nothing typed in the dashboard can be overwritten. The one page it rewrites
 * is Home, once, after keeping the present version in its history.
 *
 * Run through `scripts/import-design-content.ts`.
 */
type Picture = {
  readonly width: number;
  readonly height: number;
  readonly sourceBytes: number;
  readonly blurDataUrl: string;
  readonly files: readonly { width: number; height: number; file: string }[];
};

type OfferingSeed = {
  readonly slug: string;
  readonly title: string;
  readonly image: string;
  readonly imageAlt: string;
  readonly shortDescription: string;
  readonly longDescription: unknown;
  readonly showOnHome: boolean;
};

export type SeedContent = {
  readonly media: Readonly<Record<string, Picture>>;
  readonly heroSlides: readonly {
    readonly image: string;
    readonly imageAlt: string;
    readonly title: string;
    readonly text: string;
    readonly buttons: readonly LinkValue[];
  }[];
  readonly services: readonly {
    readonly slug: string;
    readonly image: string;
    readonly imageAlt: string;
    readonly shortDescription: string | null;
    readonly showOnHome: boolean;
  }[];
  readonly jobCategories: readonly OfferingSeed[];
  readonly employerSolutions: readonly OfferingSeed[];
  readonly countries: readonly {
    readonly name: string;
    readonly isoCode: string;
    readonly group: CountryGroup;
    readonly cities?: string;
    readonly work?: string;
  }[];
  readonly gallery: {
    readonly title: string;
    readonly images: readonly {
      readonly image: string;
      readonly alt: string;
      readonly size: GallerySize;
      readonly showOnHome: boolean;
    }[];
  };
  readonly clients: readonly {
    readonly name: string;
    readonly slug: string;
    readonly image: string;
    readonly websiteUrl: string;
    readonly shortDescription: string;
    readonly longDescription: unknown;
  }[];
};

export type ImportOptions = {
  /** Report what would happen and write nothing. */
  readonly dryRun: boolean;
  readonly readPicture: (file: string) => Promise<Uint8Array>;
};

export type ImportLine = {
  readonly screen: string;
  readonly item: string;
  readonly outcome: "added" | "kept" | "missing";
};

function take<T>(result: Result<T>, what: string): T {
  if (!result.ok) throw new Error(`${what}: ${result.error}`);
  return result.data;
}

const doc = (value: unknown): RichDoc => richDocSchema.parse(value);
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export async function importContent(
  seed: SeedContent,
  { dryRun, readPicture }: ImportOptions,
): Promise<ImportLine[]> {
  const lines: ImportLine[] = [];
  const stored = new Map<string, string>();

  /** Uploaded on first use, so an entry that is kept uploads nothing. */
  async function picture(file: string): Promise<string> {
    const known = stored.get(file);
    if (known) return known;
    const entry = seed.media[file];
    if (!entry) throw new Error(`No picture named ${file} in the seed content`);
    const variants = await Promise.all(
      entry.files.map(async ({ width, height, file: name }) => ({
        width,
        height,
        bytes: await readPicture(name),
      })),
    );
    const media = take(
      await uploadImage({
        originalName: file,
        sourceBytes: entry.sourceBytes,
        width: entry.width,
        height: entry.height,
        variants,
        blurDataUrl: entry.blurDataUrl,
        uploadedById: null,
      }),
      file,
    );
    stored.set(file, media.id);
    return media.id;
  }

  async function add(screen: string, item: string, exists: boolean, write: () => Promise<void>) {
    if (!exists && !dryRun) await write();
    lines.push({ screen, item, outcome: exists ? "kept" : "added" });
  }

  // Slides have no address to match on: one slide means the screen is in use.
  const hasSlides = (await db.heroSlide.count()) > 0;
  for (const { image, ...slide } of seed.heroSlides) {
    await add("Hero slides", slide.title, hasSlides, async () => {
      const imageMediaId = await picture(image);
      take(await saveHeroSlide(null, { ...slide, imageMediaId, isVisible: true }), slide.title);
    });
  }

  await offerings("JOB_CATEGORY", "Job categories", seed.jobCategories);
  await offerings("EMPLOYER_SOLUTION", "Investors & employers", seed.employerSolutions);

  async function offerings(kind: OfferingKind, screen: string, entries: readonly OfferingSeed[]) {
    const rows = await db.offering.findMany({
      where: { kind },
      select: { slug: true, title: true },
    });
    for (const { image, longDescription, ...entry } of entries) {
      const exists = rows.some((row) => row.slug === entry.slug || same(row.title, entry.title));
      await add(screen, entry.title, exists, async () => {
        const input = {
          ...entry,
          imageMediaId: await picture(image),
          longDescription: doc(longDescription),
          seoTitle: null,
          seoDescription: null,
          isVisible: true,
        };
        take(await saveOffering(kind, null, input), entry.title);
      });
    }
  }

  const countries = await db.country.findMany({ select: { name: true, isoCode: true } });
  for (const country of seed.countries) {
    const exists = countries.some(
      (row) => same(row.name, country.name) || same(row.isoCode ?? "", country.isoCode),
    );
    await add("Countries", country.name, exists, async () => {
      const input = {
        name: country.name,
        isoCode: country.isoCode,
        group: country.group,
        // What the design does not say stays empty; nothing is made up here.
        cities: country.cities ?? null,
        work: country.work ?? null,
        flagMediaId: null,
        slug: "",
        imageMediaId: null,
        imageAlt: null,
        shortDescription: null,
        longDescription: null,
        seoTitle: null,
        seoDescription: null,
        isVisible: true,
      };
      take(await saveCountry(null, input), country.name);
    });
  }

  const albums = await db.galleryAlbum.findMany({ select: { title: true } });
  const { gallery } = seed;
  await add(
    "Gallery",
    `${gallery.title} (${gallery.images.length} pictures)`,
    albums.some((album) => same(album.title, gallery.title)),
    async () => {
      const pictures: { mediaId: string; alt: string }[] = [];
      for (const { image, alt } of gallery.images)
        pictures.push({ mediaId: await picture(image), alt });
      const album = take(await createAlbum(gallery.title), gallery.title);
      take(await addImages(album.id, pictures), gallery.title);
      const rows = await db.galleryImage.findMany({
        where: { albumId: album.id },
        orderBy: { sortOrder: "asc" },
        select: { id: true },
      });
      for (const [index, row] of rows.entries()) {
        const image = gallery.images[index];
        if (!image) continue;
        const { alt, size, showOnHome } = image;
        take(
          await updateImage(row.id, { alt, caption: alt, size, showOnHome, isVisible: true }),
          alt,
        );
      }
    },
  );

  const clients = await db.client.findMany({ select: { name: true, slug: true } });
  for (const { image, longDescription, ...client } of seed.clients) {
    const exists = clients.some((row) => row.slug === client.slug || same(row.name, client.name));
    await add("Clients", client.name, exists, async () => {
      const logoMediaId = await picture(image);
      take(await addClients([{ name: client.name, logoMediaId }]), client.name);
      const row = await db.client.findFirstOrThrow({
        where: { name: client.name },
        orderBy: { createdAt: "desc" },
        select: { id: true },
      });
      const input = {
        ...client,
        logoMediaId,
        longDescription: doc(longDescription),
        seoTitle: null,
        seoDescription: null,
        isVisible: true,
      };
      take(await updateClient(row.id, input), client.name);
    });
  }

  await services();
  await home();
  await teamOnHome();
  await footer();
  return lines;

  /**
   * The Team section (D-173) on a Home that was arranged before it existed.
   * Only adds the one section, after the gallery; every other section stays
   * as it is, and the version before stays in the page's history.
   */
  async function teamOnHome() {
    const page = await db.page.findUnique({
      where: { slug: "" },
      include: { sections: { orderBy: { sortOrder: "asc" } } },
    });
    if (!page) return;
    const section = homeSections.find((entry) => entry.type === "team");
    if (!section) return;
    const present = page.sections.some((row) => row.type === "team");
    await add("Home page", "Team section", present, async () => {
      const at = teamPosition(page.sections.map((row) => row.type));
      take(
        await publishPage(page.id, { note: "Home page before the Team section", actorId: null }),
        "Home page",
      );
      await db.$transaction([
        // Renumbered by position, so a gap left in the stored order cannot
        // put two sections on the same number.
        ...page.sections.flatMap((row, index) => {
          const sortOrder = index < at ? index : index + 1;
          return row.sortOrder === sortOrder
            ? []
            : [db.pageSection.update({ where: { id: row.id }, data: { sortOrder } })];
        }),
        db.pageSection.create({
          data: { pageId: page.id, sortOrder: at, ...columnsOf(section, new Map()) },
        }),
      ]);
      take(
        await publishPage(page.id, { note: "Home page with the Team section", actorId: null }),
        "Home page",
      );
    });
  }

  /** Each service page gets the simple form's fields, filled from its own sections. */
  async function services() {
    for (const entry of seed.services) {
      const page = await db.page.findUnique({
        where: { slug: entry.slug },
        include: { sections: { orderBy: { sortOrder: "asc" } }, service: true, seo: true },
      });
      if (!page?.isServicePage) {
        lines.push({ screen: "Services", item: entry.slug, outcome: "missing" });
        continue;
      }
      await add("Services", page.title, page.service !== null, async () => {
        const own = proposalFrom(page);
        const input = {
          title: page.title,
          slug: page.slug,
          category: own.category,
          subtitle: own.subtitle,
          shortDescription: own.shortDescription ?? entry.shortDescription,
          longDescription: doc(own.longDescription),
          imageMediaId: await picture(entry.image),
          imageAlt: entry.imageAlt,
          seoTitle: page.seo?.metaTitle ?? null,
          seoDescription: page.seo?.metaDescription ?? null,
          showOnHome: entry.showOnHome,
          isVisible: page.status === "PUBLISHED",
        };
        take(await saveService(page.id, input, { create: false, publish: true }), page.title);
      });
    }
  }

  /**
   * The footer's links to the new list pages. A page some footer menu already
   * links to is left alone, wherever that link is and whatever it is called.
   */
  async function footer() {
    const menus = await db.menu.findMany({
      where: { key: { startsWith: "footer-" } },
      include: { items: { where: { parentId: null }, orderBy: { sortOrder: "asc" } } },
    });
    const linked = new Set(menus.flatMap(({ items }) => items.map((item) => hrefOf(item.link))));

    for (const { key, label, href, first, replacesAnchor } of FOOTER_LINKS) {
      const menu = menus.find((entry) => entry.key === key);
      if (!menu) {
        lines.push({ screen: "Footer", item: label, outcome: "missing" });
        continue;
      }
      await add("Footer", `${label} (${href})`, linked.has(href), async () => {
        const link: LinkValue = { kind: "url", href, label, style: "link", newTab: false };
        const old = menu.items.find(
          (item) => replacesAnchor !== undefined && hrefOf(item.link) === `#${replacesAnchor}`,
        );
        if (old) {
          // Same words, now to the page with all of them instead of a spot on Home.
          const { label: words, description, icon, isVisible } = old;
          const input = { label: words, description, icon, isVisible };
          take(await updateMenuItem(old.id, { ...input, link: { ...link, label: words } }), label);
          return;
        }
        const row = take(await createMenuItem(menu.id, { label, link, isVisible: true }), label);
        if (first) {
          const order = [row.id, ...menu.items.map((item) => item.id)];
          take(await reorderMenuItems(menu.id, null, order), label);
        }
      });
    }
  }

  /** Home in the design's order. The version it replaces stays in the page's history. */
  async function home() {
    const page = await db.page.findUnique({
      where: { slug: "" },
      include: { sections: { orderBy: { sortOrder: "asc" } } },
    });
    if (!page) {
      lines.push({ screen: "Home page", item: "Sections", outcome: "missing" });
      return;
    }
    const arranged = page.sections.some(
      (section) => (section.data as { source?: unknown } | null)?.source === "for-employers",
    );
    await add("Home page", "Sections in the design's order", arranged, async () => {
      const ids = await pageIds();
      const sections = homeSections.map((section, sortOrder) => ({
        pageId: page.id,
        sortOrder,
        ...columnsOf(section, ids),
      }));
      take(
        await publishPage(page.id, { note: "Home page before the new design", actorId: null }),
        "Home page",
      );
      await db.$transaction([
        db.pageSection.deleteMany({ where: { pageId: page.id } }),
        db.pageSection.createMany({ data: sections }),
      ]);
      take(
        await publishPage(page.id, { note: "Home page in the new design", actorId: null }),
        "Home page",
      );
    });
  }
}

/** The design's footer links to the list pages, in the columns the seed made. */
const FOOTER_LINKS: readonly {
  readonly key: string;
  readonly label: string;
  readonly href: string;
  readonly first?: boolean;
  readonly replacesAnchor?: string;
}[] = [
  { key: "footer-3", label: "Crews and solutions", href: "/for-employers", first: true },
  {
    key: "footer-4",
    label: "Open categories",
    href: "/job-categories",
    replacesAnchor: "categories",
  },
  { key: "footer-2", label: "Where we deploy", href: "/countries" },
];

/** Where a stored link goes, for the two kinds the footer's list pages can have. */
function hrefOf(link: Prisma.JsonValue): string | null {
  const parsed = linkValueSchema.safeParse(link);
  if (!parsed.success) return null;
  if (parsed.data.kind === "url") return parsed.data.href;
  return parsed.data.kind === "anchor" ? `#${parsed.data.anchor}` : null;
}

/**
 * Where the Team section goes among Home's sections, as a sort order: after the
 * gallery, else before the client wall, else before the contact panel, else last.
 */
export function teamPosition(types: readonly string[]): number {
  const gallery = types.lastIndexOf("image-gallery");
  if (gallery >= 0) return gallery + 1;
  for (const before of ["logo-wall", "contact-panel"]) {
    const at = types.indexOf(before);
    if (at >= 0) return at;
  }
  return types.length;
}

/** The fixtures' readable page ids, as the ids this database gave those pages. */
async function pageIds(): Promise<Map<string, string>> {
  const rows = await db.page.findMany({ select: { id: true, slug: true } });
  const bySlug = new Map(rows.map((row) => [row.slug, row.id]));
  return new Map(
    fixturePages.flatMap((page) => {
      const id = bySlug.get(page.path.replace(/^\//, ""));
      return id ? [[page.id, id] as const] : [];
    }),
  );
}

function columnsOf(section: Section, ids: ReadonlyMap<string, string>) {
  // The section's id is dropped: the database gives each row its own.
  const { id: _id, type, variant, isVisible, anchor, data, ...envelope } = section;
  return {
    type,
    variant,
    isVisible,
    anchor: anchor ?? null,
    envelope: withPageIds(envelope, ids) as Prisma.InputJsonValue,
    data: withPageIds(realOnly(section.type, data), ids) as Prisma.InputJsonValue,
  };
}

/** The drawn stand-in logos are for the preview build, never for the real site. */
function realOnly(type: Section["type"], data: Section["data"]): unknown {
  return type === "logo-wall" ? { source: "dashboard", logos: [] } : data;
}

function withPageIds(value: unknown, ids: ReadonlyMap<string, string>): unknown {
  if (Array.isArray(value)) return value.map((item: unknown) => withPageIds(item, ids));
  if (value === null || typeof value !== "object") return value;
  const record = Object.fromEntries(
    Object.entries(value).map(([key, inner]) => [key, withPageIds(inner, ids)]),
  );
  if (record["kind"] === "page" && typeof record["pageId"] === "string") {
    const id = ids.get(record["pageId"]);
    if (!id) throw new Error(`The home page links to “${record["pageId"]}”, which does not exist`);
    record["pageId"] = id;
  }
  return record;
}
