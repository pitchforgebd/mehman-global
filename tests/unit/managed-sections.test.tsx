import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EMPTY_MANAGED, type ManagedContent } from "@/content/contract";
import { SectionRenderer } from "@/sections/SectionRenderer";
import type { SectionContext } from "@/sections/context";
import { sectionSchema, type SectionInput } from "@/sections/section";

/**
 * The `source: "dashboard"` switch on the four gallery-style sections.
 *
 * Rendered with `renderToStaticMarkup`, which runs the real components. What
 * is worth pinning: a dashboard section shows what the admin keeps, a manual
 * one still shows what was typed into it (so every page saved before the
 * switch existed is unchanged), and an empty source renders nothing rather
 * than an empty heading.
 */
const MANAGED: ManagedContent = {
  ...EMPTY_MANAGED,
  albums: [
    {
      id: "a1",
      title: "Client visits",
      slug: "client-visits",
      images: [
        {
          id: "i1",
          src: "/media/2026/12/one.png",
          alt: "Delegates at the assessment centre",
          caption: "Day one",
        },
        { id: "i2", src: "/media/2026/12/two.png", alt: "Employer signing the demand letter" },
      ],
    },
    {
      id: "a2",
      title: "Departures",
      slug: "departures",
      images: [{ id: "i3", src: "/media/2026/12/three.png", alt: "Workers at Dhaka airport" }],
    },
  ],
  videos: [
    { id: "v1", title: "Trade test walkthrough", youtubeId: "dQw4w9WgXcQ", duration: "2:14" },
    { id: "v2", title: "Departure day", youtubeId: "aaaaaaaaaaa", poster: "/media/2026/12/poster" },
  ],
  clients: [
    {
      id: "c1",
      name: "Al Rashid Construction",
      src: "/media/2026/12/rashid.png",
      websiteUrl: "https://example.com",
      slug: "al-rashid-construction",
    },
    { id: "c2", name: "Gulf Hospitality Group" },
  ],
  documents: [
    {
      id: "d1",
      groupName: "Company licence",
      title: "Recruiting agency licence",
      issuer: "Ministry of Expatriates' Welfare",
      number: "RL-2337",
      year: "2024",
      pages: [{ src: "/media/2026/12/licence.png", alt: "Licence, page one" }],
      pdf: "/media/2026/12/licence.pdf",
    },
    {
      id: "d2",
      groupName: "ISO certificates",
      title: "ISO 9001:2015",
      pages: [{ src: "/media/2026/12/iso.png", alt: "ISO certificate" }],
    },
  ],
};

function ctx(managed: ManagedContent): SectionContext {
  return {
    linkIndex: { pages: {}, posts: {}, files: {} },
    settings: {} as SectionContext["settings"],
    services: [],
    posts: [],
    managed,
    breadcrumbs: [],
  };
}

function render(input: SectionInput, managed: ManagedContent): string {
  const section = sectionSchema.parse(input);
  return renderToStaticMarkup(<SectionRenderer sections={[section]} ctx={ctx(managed)} />);
}

const base = { id: "s", variant: undefined, theme: "default", spacing: "default" } as const;

describe("image-gallery from the dashboard", () => {
  const section = (data: Record<string, unknown>): SectionInput => ({
    ...base,
    type: "image-gallery",
    variant: "grid",
    data,
  });

  it("shows every album under its own title", () => {
    const html = render(section({ source: "dashboard", lightbox: false }), MANAGED);
    expect(html).toContain("Client visits");
    expect(html).toContain("Departures");
    expect(html).toContain("Delegates at the assessment centre");
    expect(html).toContain("Workers at Dhaka airport");
    expect(html).toContain("Day one");
  });

  it("shows one album, without repeating its title as a sub-heading", () => {
    const html = render(
      section({ source: "dashboard", album: "departures", lightbox: false }),
      MANAGED,
    );
    expect(html).toContain("Workers at Dhaka airport");
    expect(html).not.toContain("Delegates at the assessment centre");
    expect(html).not.toContain("<h3");
  });

  it("renders nothing when the gallery is empty or the album does not exist", () => {
    expect(render(section({ source: "dashboard" }), EMPTY_MANAGED)).toBe("");
    expect(render(section({ source: "dashboard", album: "nope" }), MANAGED)).toBe("");
  });

  it("still shows typed-in images when the source is manual, ignoring the dashboard", () => {
    const html = render(
      section({
        images: [{ src: "/img/typed.jpg", alt: "A typed-in photograph" }],
        lightbox: false,
      }),
      MANAGED,
    );
    expect(html).toContain("A typed-in photograph");
    expect(html).not.toContain("Delegates at the assessment centre");
  });
});

describe("video-gallery from the dashboard", () => {
  const section = (data: Record<string, unknown>): SectionInput => ({
    ...base,
    type: "video-gallery",
    variant: "grid",
    data,
  });

  it("lists the videos, playable, with YouTube's own thumbnail when there is no poster", () => {
    const html = render(section({ source: "dashboard" }), MANAGED);
    expect(html).toContain("Trade test walkthrough");
    expect(html).toContain("Departure day");
    expect(html).toContain("https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg");
    expect(html).toContain("Play video: Trade test walkthrough");
    expect(html).not.toContain("video not available yet");
  });

  it("renders nothing without videos", () => {
    expect(render(section({ source: "dashboard" }), EMPTY_MANAGED)).toBe("");
  });
});

describe("logo-wall from the dashboard", () => {
  const section = (data: Record<string, unknown>): SectionInput => ({
    ...base,
    type: "logo-wall",
    variant: "grid",
    data,
  });

  it("shows each client, and leads to the client's own page rather than their website", () => {
    const html = render(section({ source: "dashboard" }), MANAGED);
    expect(html).toContain("Al Rashid Construction");
    expect(html).toContain("Gulf Hospitality Group");
    expect(html).toContain('href="/clients/al-rashid-construction"');
    expect(html).not.toContain("https://example.com");
  });

  it("is the default, so a section saved before the switch picks the screen up", () => {
    const html = render(section({ logos: [{ name: "Typed Co" }] }), MANAGED);
    expect(html).toContain("Al Rashid Construction");
    expect(html).not.toContain("Typed Co");
  });

  it("shows the typed logos while the Clients screen is still empty, and nothing if there are none", () => {
    const typed = render(
      section({ source: "dashboard", logos: [{ name: "Typed Co" }] }),
      EMPTY_MANAGED,
    );
    expect(typed).toContain("Typed Co");
    expect(render(section({ source: "dashboard" }), EMPTY_MANAGED)).toBe("");
  });

  it("shows only the typed logos when the section is set to manual", () => {
    const html = render(section({ source: "manual", logos: [{ name: "Typed Co" }] }), MANAGED);
    expect(html).toContain("Typed Co");
    expect(html).not.toContain("Al Rashid Construction");
  });
});

describe("client logos in two moving rows", () => {
  it("runs them for the clients on the screen, naming each once for a screen reader", () => {
    const html = render(
      { ...base, type: "logo-wall", variant: "grid", data: { source: "dashboard" } },
      MANAGED,
    );
    expect(html.match(/animate-marquee/g)).toHaveLength(2);
    const name = MANAGED.clients[0]!.name;
    const spoken = html.replace(
      /<div aria-hidden="true"[\s\S]*?(?=<div class="overflow-hidden|$)/g,
      "",
    );
    expect(spoken.split(`alt="${name}"`).length - 1).toBeLessThanOrEqual(1);
  });
});

describe("document-gallery from the dashboard", () => {
  const section = (data: Record<string, unknown>): SectionInput => ({
    ...base,
    type: "document-gallery",
    variant: "grid",
    data,
  });

  it("groups documents under their heading and keeps the details", () => {
    const html = render(section({ source: "dashboard" }), MANAGED);
    expect(html).toContain("Company licence");
    expect(html).toContain("ISO certificates");
    expect(html).toContain("Recruiting agency licence");
    expect(html).toContain("RL-2337");
    expect(html).toContain("Ministry of Expatriates&#x27; Welfare");
    expect(html).toContain("/media/2026/12/licence.pdf");
  });

  it("keeps the order they were dragged into, whatever heading each has", () => {
    const [first, second] = MANAGED.documents;
    const html = render(section({ source: "dashboard" }), {
      ...MANAGED,
      documents: [second!, first!],
    });
    expect(html.indexOf(second!.title)).toBeLessThan(html.indexOf(first!.title));
    expect(html.match(/<ul/g)).toHaveLength(1);
  });

  it("renders nothing without documents", () => {
    expect(render(section({ source: "dashboard" }), EMPTY_MANAGED)).toBe("");
  });
});
