import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CountryDetailPage } from "@/components/site/ListingPages";
import {
  EMPTY_MANAGED,
  type ManagedContent,
  type ManagedGalleryImage,
  type ManagedOffering,
  type ServiceLink,
} from "@/content/contract";
import { entrySlugs } from "@/lib/entry-slugs";
import { flagFor } from "@/lib/flags";
import { richDocSchema } from "@/lib/rich-doc";
import { sectionsToDoc } from "@/lib/sections-doc";
import { SectionRenderer } from "@/sections/SectionRenderer";
import type { SectionContext } from "@/sections/context";
import { parseSections, sectionSchema, type SectionInput } from "@/sections/section";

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

function render(
  input: SectionInput,
  managed: Partial<ManagedContent> = {},
  services: readonly ServiceLink[] = [],
): string {
  const ctx = {
    linkIndex: {
      pages: Object.fromEntries(services.map(({ pageId }, n) => [pageId, `/service-${n + 1}`])),
      posts: {},
      files: {},
    },
    settings: { offices: [] },
    services,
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

  it("is left out when every entry is hidden, instead of the typed cards", () => {
    expect(render(section, { allHidden: ["job-categories"] })).toBe("");
    expect(render(section, { allHidden: ["for-employers"] })).toContain("Typed one");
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

  const countries = [
    { id: "1", name: "Oman", slug: "oman", group: "active", cities: "Muscat" },
    { id: "2", name: "Jordan", slug: "jordan", group: "more" },
    { id: "3", name: "Malta", slug: "malta", group: "more" },
  ] as const;

  it("keeps the typed corridors, without links, until the screen has a country", () => {
    const html = render(section);
    expect(html).toContain("Qatar");
    expect(html).not.toContain("<a ");
  });

  it("shows every one, each linked to its own page, and a button to all of them", () => {
    const html = render(section, { countries });
    expect(html).toContain('href="/countries/oman"');
    expect(html).toContain('href="/countries/jordan"');
    expect(html.match(/animate-marquee/g)).toHaveLength(2);
    expect(html).toContain('href="/countries"');
    expect(html).toContain("View all 3 countries");
    expect(html).not.toContain("Qatar");
    expect(html).not.toContain("data-popup");
  });

  it("is left out when every country is hidden, instead of the typed ones", () => {
    expect(render(section, { allHidden: ["countries"] })).toBe("");
  });

  it("gives each of the two rows countries of its own when there are enough", () => {
    const many = Array.from({ length: 8 }, (_, n) => ({
      ...countries[0],
      id: String(n),
      name: `Land ${n + 1}`,
      slug: `land-${n + 1}`,
    }));
    const html = render(section, { countries: many });
    const [first = "", second = ""] = html.split("animate-marquee").slice(1);
    expect(first).toContain("Land 1");
    expect(first).not.toContain("Land 2");
    expect(second).toContain("Land 8");
  });

  it("has a page with its facts and text, and no form", () => {
    const html = renderToStaticMarkup(
      <CountryDetailPage
        country={{ ...countries[0], work: "Mechanical", shortDescription: "Words about Oman" }}
        others={[countries[1]]}
      />,
    );
    for (const part of ["Muscat", "Mechanical", "Words about Oman", 'href="/countries/jordan"'])
      expect(html).toContain(part);
    expect(html).not.toMatch(/data-popup|<form|candidate-cv-form/);
  });

  it("leaves a page's own detailed list alone", () => {
    const html = render(
      { ...section, variant: "list" },
      {
        countries: [countries[0]],
      },
    );
    expect(html).toContain("Departing from Dhaka");
    expect(html).not.toContain("Oman");
  });

  it("prefers the code for a flag and ignores one it has no flag for", () => {
    expect(flagFor("KSA", "SA")).toBe("/img/flags/sa.svg");
    expect(flagFor("Oman", "zz")).toBe("/img/flags/om.svg");
    expect(flagFor("Atlantis")).toBeNull();
  });
});

describe("services", () => {
  const section: SectionInput = {
    ...base,
    type: "card-grid",
    variant: "icon",
    heading,
    data: {
      source: "services",
      columns: 3,
      cards: [{ title: "Typed one" }, { title: "Typed two" }],
    },
  };
  const service = (n: number, showOnHome = true) => ({
    id: `s${n}`,
    pageId: `s${n}`,
    title: `Service ${n}`,
    summary: `Summary ${n}`,
    icon: "suitcase",
    image: `/media/s${n}`,
    showOnHome,
  });

  it("fills the home cards from the list, six at most, each linked to its page", () => {
    const html = render(section, {}, [
      service(1, false),
      ...[2, 3, 4, 5, 6, 7, 8].map((n) => service(n)),
    ]);
    expect(html).toContain('href="/service-2"');
    expect(html).toContain("Service 7");
    expect(html).not.toContain("Service 1<");
    expect(html).not.toContain("Service 8");
    expect(html).not.toContain("Typed one");
    expect(render(section, {}, [])).toContain("Typed one");
  });

  it("moves the text of a page's sections into one document, and leaves layout out", () => {
    const doc = sectionsToDoc(
      parseSections([
        {
          ...base,
          type: "page-hero",
          variant: "default",
          data: { title: "Hero", intro: "The intro" },
        },
        {
          ...base,
          type: "process-steps",
          variant: "horizontal",
          heading: { title: "Stages", align: "start" },
          data: {
            steps: [
              { title: "One", text: "First" },
              { title: "Two", text: "Second" },
              { title: "Three", text: "Third" },
            ],
          },
        },
        {
          ...base,
          type: "stats",
          variant: "band",
          data: {
            items: [
              { value: 6, display: "6", label: "corridors" },
              { value: 340, display: "340", label: "partners", unconfirmed: true },
            ],
          },
        },
        {
          ...base,
          type: "faq",
          variant: "default",
          isVisible: false,
          data: { items: [{ question: "Hidden?", answer: "Yes" }] },
        },
      ]),
    );
    const words = JSON.stringify(doc);
    for (const part of ["The intro", "Stages", "Second", "6 corridors"])
      expect(words).toContain(part);
    expect(words).not.toMatch(/340|Hidden|Hero/);
    // What is stored is what was made: nothing in it is unknown to the cleaner.
    expect(richDocSchema.parse(doc)).toEqual(doc);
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
    const slugs = entrySlugs(
      [
        { id: "1", name: "Blue Ocean", slug: null },
        { id: "2", name: "Other", slug: "blue-ocean" },
        { id: "3", name: "Blue Ocean", slug: null },
        { id: "4", name: "নীল", slug: null },
      ],
      "client",
    );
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
