import "server-only";

import { sectionsToDoc } from "@/lib/sections-doc";
import { parseSections, type Section } from "@/sections/section";
import { db } from "@/server/db";
import { mediaSrc } from "@/server/services/media";

/** What the Services screen reads (D-170). Hidden ones too; uncached, like every admin list. */
export type ServiceRow = {
  readonly id: string;
  readonly title: string;
  readonly slug: string;
  readonly category: string | null;
  readonly subtitle: string | null;
  readonly shortDescription: string | null;
  readonly longDescription: unknown;
  readonly imageMediaId: string | null;
  readonly imageSrc: string | null;
  readonly imageAlt: string | null;
  readonly seoTitle: string | null;
  readonly seoDescription: string | null;
  readonly showOnHome: boolean;
  readonly isVisible: boolean;
  /** False while the website still shows the page built from sections. */
  readonly isSimple: boolean;
  readonly hasSections: boolean;
};

export async function listServices(): Promise<ServiceRow[]> {
  const rows = await db.page.findMany({
    where: { isServicePage: true },
    orderBy: [{ serviceOrder: "asc" }, { createdAt: "asc" }],
    include: {
      seo: { select: { metaTitle: true, metaDescription: true } },
      service: { include: { image: { select: { fileName: true } } } },
      sections: { orderBy: { sortOrder: "asc" } },
    },
  });
  return rows.map((row) => {
    // Not moved to the form yet: it opens with the page's own words in it.
    const detail = row.service ?? proposalFrom(row);
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      category: detail.category,
      subtitle: detail.subtitle,
      shortDescription: detail.shortDescription,
      longDescription: detail.longDescription,
      imageMediaId: detail.imageMediaId,
      imageSrc: row.service?.image ? mediaSrc(row.service.image.fileName) : null,
      imageAlt: detail.imageAlt,
      seoTitle: row.seo?.metaTitle ?? null,
      seoDescription: row.seo?.metaDescription ?? null,
      showOnHome: detail.showOnHome,
      isVisible: row.status === "PUBLISHED",
      isSimple: row.service !== null,
      hasSections: row.sections.length > 0,
    };
  });
}

type StoredSection = {
  readonly id: string;
  readonly type: string;
  readonly variant: string;
  readonly isVisible: boolean;
  readonly anchor: string | null;
  readonly envelope: unknown;
  readonly data: unknown;
};

/** The simple form filled from a page's sections. Also used by the content import. */
export function proposalFrom(page: {
  readonly title: string;
  readonly serviceSummary: string | null;
  readonly sections: readonly StoredSection[];
}) {
  const sections = readable(page.sections);
  const hero = sections.find((section) => section.type === "page-hero");
  const heading = hero?.type === "page-hero" ? hero.data.title : null;
  return {
    category: null,
    subtitle: heading && !sameWords(heading, page.title) ? heading : null,
    shortDescription: page.serviceSummary,
    longDescription: sectionsToDoc(sections),
    imageMediaId: null,
    imageAlt: null,
    showOnHome: true,
  };
}

const words = (value: string) => value.toLowerCase().replace(/&/g, "and").trim();
/** "Assessment and testing" says nothing beside "Assessment & Testing Services". */
const sameWords = (heading: string, title: string) => words(title).startsWith(words(heading));

/** One that no longer parses is left out of the proposal, not thrown at the screen. */
function readable(rows: readonly StoredSection[]): Section[] {
  return rows.flatMap((row) => {
    try {
      return parseSections([
        {
          id: row.id,
          type: row.type,
          variant: row.variant,
          isVisible: row.isVisible,
          ...(row.anchor ? { anchor: row.anchor } : {}),
          ...(row.envelope as Record<string, unknown>),
          data: row.data,
        },
      ]);
    } catch {
      return [];
    }
  });
}
