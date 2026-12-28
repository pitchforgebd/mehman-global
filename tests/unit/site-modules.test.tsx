import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  EMPTY_MANAGED,
  type ManagedContent,
  type ManagedGalleryImage,
  type ManagedOffering,
} from "@/content/contract";
import { clientSlugs } from "@/lib/client-slugs";
import { flagFor } from "@/lib/flags";
import { richDocSchema } from "@/lib/rich-doc";
import { SectionRenderer } from "@/sections/SectionRenderer";
import type { SectionContext } from "@/sections/context";
import { sectionSchema, type SectionInput } from "@/sections/section";

/**
 * The D-168 screens: each replaces what is typed into its section once it has
 * an entry, and until then the typed content stays, so no page empties itself
 * the day the screens arrive.
 */
const offering = (n: number, showOnHome = true): ManagedOffering => ({
  id: `o${n}`,
  slug: `trade-${n}`,
  title: `Trade ${n}`,
  shortDescription: `About trade ${n}`,
  showOnHome,
  updatedAt: "2026-12-28T00:00:00.000Z",
});

function render(input: SectionInput, managed: Partial<ManagedContent> = {}): string {
  const ctx = {
    linkIndex: { pages: {}, posts: {}, files: {} },
    settings: { offices: [] },
    services: [],
    posts: [],
    breadcrumbs: [],
    managed: { ...EMPTY_MANAGED, ...managed },
  } as unknown as SectionContext;
  return renderToStaticMarkup(
    <SectionRenderer sections={[sectionSchema.parse(input)]} ctx={ctx} />,
  );
}

const base = { id: "s", theme: "default", spacing: "default" } as const;
const heading = { title: "Heading", align: "start" } as const;

describe("cards from a listing screen", () => {
  const section: SectionInput = {
    ...base,
    type: "card-grid",
    variant: "image",
    heading,
    data: {
      source: "job-categories",
      columns: 4,
      cards: [{ title: "Typed one" }, { title: "Typed two" }],
    },
  };

  it("keeps the typed cards until the screen has an entry", () => {
    expect(render(section)).toContain("Typed one");
  });

  it("shows the first four marked for the home page, each linked to its own page", () => {
    const html = render(section, {
      jobCategories: [offering(1, false), ...[2, 3, 4, 5, 6].map((n) => offering(n))],
    });
    expect(html).not.toContain("Typed one");
    expect(html).not.toContain("Trade 1<");
    expect(html).toContain('href="/job-categories/trade-2"');
    expect(html).toContain("Trade 5");
    expect(html).not.toContain("Trade 6");
  });

  it("disappears when entries exist and none is marked", () => {
    expect(render(section, { jobCategories: [offering(1, false)] })).toBe("");
  });

  it("does not read the other screen", () => {
    expect(render(section, { employerSolutions: [offering(1)] })).toContain("Typed one");
  });
});

describe("countries", () => {
  const section: SectionInput = {
    ...base,
    type: "route-network",
    variant: "cards",
    heading,
    data: { origin: { code: "DAC", city: "Dhaka" }, corridors: [{ country: "Qatar" }] },
  };

  it("keeps the typed corridors until the screen has a country", () => {
    expect(render(section)).toContain('data-country="Qatar"');
  });

  it("shows active flags, counts every country, and passes the choice to the CV form", () => {
    const html = render(section, {
      countries: [
        { id: "1", name: "Oman", group: "active", cities: "Muscat", work: "Mechanical" },
        { id: "2", name: "Jordan", group: "more" },
        { id: "3", name: "Malta", group: "more" },
      ],
    });
    expect(html).toContain('data-country="Oman"');
    expect(html).toContain('data-cities="Muscat"');
    expect(html).toContain("View all 3 countries");
    expect(html).not.toContain("Qatar");
  });

  it("leaves a page's own detailed list alone", () => {
    const html = render(
      { ...section, variant: "list" },
      {
        countries: [{ id: "1", name: "Oman", group: "active" }],
      },
    );
    expect(html).toContain("Departing from Dhaka");
    expect(html).not.toContain("Oman");
  });

  it("has no button when every country is active", () => {
    const html = render(section, { countries: [{ id: "1", name: "Oman", group: "active" }] });
    expect(html).not.toContain("View all");
  });

  it("prefers the code for a flag and ignores one it has no flag for", () => {
    expect(flagFor("KSA", "SA")).toBe("/img/flags/sa.svg");
    expect(flagFor("Oman", "zz")).toBe("/img/flags/om.svg");
    expect(flagFor("Atlantis")).toBeNull();
  });
});

describe("hero slides", () => {
  const section: SectionInput = {
    ...base,
    type: "hero-slider",
    variant: "default",
    data: {
      slides: [
        {
          title: "Typed slide",
          intro: "Intro",
          image: "/img/a.jpg",
          ctas: [{ kind: "popup", popup: "cv", label: "Go" }],
        },
      ],
    },
  };

  it("replaces the typed slides, and drops a button whose page is gone", () => {
    const html = render(section, {
      heroSlides: [
        {
          id: "1",
          image: "/media/a",
          imageAlt: "A welder",
          title: "Kept slide",
          text: "Words",
          buttons: [
            { kind: "page", pageId: "deleted", label: "Broken", style: "primary" },
            { kind: "popup", popup: "cv", label: "Submit your CV", style: "primary" },
          ],
        },
      ],
    });
    expect(html).toContain("Kept slide");
    expect(html).toContain('alt="A welder"');
    expect(html).toContain("Submit your CV");
    expect(html).not.toContain("Broken");
    expect(html).not.toContain("Typed slide");
  });
});

describe("the home gallery", () => {
  const image = (n: number, showOnHome: boolean): ManagedGalleryImage => ({
    id: `i${n}`,
    src: `/media/${n}`,
    alt: `Photo ${n}`,
    showOnHome,
  });
  const section: SectionInput = {
    ...base,
    type: "image-gallery",
    variant: "masonry",
    heading,
    data: {
      source: "dashboard",
      homeOnly: true,
      lightbox: false,
      images: [{ src: "/img/typed.jpg", alt: "Typed photo" }],
    },
  };
  const album = (images: ManagedGalleryImage[]) => ({
    id: "a",
    title: "Album",
    slug: "album",
    images,
  });

  it("shows only marked photographs, or the typed ones while none is marked", () => {
    const html = render(section, { albums: [album([image(1, true), image(2, false)])] });
    expect(html).toContain("Photo 1");
    expect(html).not.toContain("Photo 2");
    expect(render(section, { albums: [album([image(1, false)])] })).toContain("Typed photo");
  });

  it("follows the sizes chosen in the dashboard", () => {
    const html = render(section, {
      albums: [album([{ ...image(1, true), size: "large" }, image(2, true)])],
    });
    expect(html.match(/row-span-2/g)).toHaveLength(1);
  });
});

describe("client addresses", () => {
  it("makes one from the name, around the stored ones, and never twice", () => {
    const slugs = clientSlugs([
      { id: "1", name: "Blue Ocean", slug: null },
      { id: "2", name: "Other", slug: "blue-ocean" },
      { id: "3", name: "Blue Ocean", slug: null },
      { id: "4", name: "নীল", slug: null },
    ]);
    expect([...slugs.values()]).toEqual(["blue-ocean-2", "blue-ocean", "blue-ocean-3", "client"]);
  });
});

describe("a stored rich text document", () => {
  it("is nothing when it holds no words, and refuses anything that is not one", () => {
    expect(richDocSchema.parse({ type: "doc", content: [{ type: "paragraph" }] })).toBeNull();
    expect(richDocSchema.parse(null)).toBeNull();
    const doc = {
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: "Hi" }] }],
    };
    expect(richDocSchema.parse(doc)).toEqual(doc);
    expect(richDocSchema.safeParse("<script>").success).toBe(false);
  });
});
