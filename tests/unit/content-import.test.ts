import { beforeEach, describe, expect, it, vi } from "vitest";

import { readFileSync } from "node:fs";

import type { SeedContent } from "@/server/content-import";

/**
 * The design content import (D-170): it fills empty screens, and may never
 * change an entry somebody already has. The services it calls are replaced by
 * ones that store what they are given, so the second run meets the first.
 */
type Row = Record<string, unknown>;
const store = vi.hoisted(() => ({
  heroSlide: [] as Row[],
  offering: [] as Row[],
  country: [] as Row[],
  galleryAlbum: [] as Row[],
  galleryImage: [] as Row[],
  client: [] as Row[],
  page: [] as Row[],
  pageSection: [] as Row[],
  published: [] as string[],
  menu: [] as { id: string; key: string; items: Row[] }[],
}));

const done = (data: unknown) => Promise.resolve({ ok: true, data });
const push = (list: Row[], row: Row) => {
  const id = `r${list.length + 1}`;
  list.push({ id, ...row });
  return done({ id, slug: id });
};

vi.mock("@/server/db", () => ({
  db: {
    heroSlide: { count: () => Promise.resolve(store.heroSlide.length) },
    offering: {
      findMany: ({ where }: { where: Row }) =>
        Promise.resolve(store.offering.filter((row) => row["kind"] === where["kind"])),
    },
    country: { findMany: () => Promise.resolve([...store.country]) },
    galleryAlbum: { findMany: () => Promise.resolve([...store.galleryAlbum]) },
    galleryImage: { findMany: () => Promise.resolve([...store.galleryImage]) },
    client: {
      findMany: () => Promise.resolve([...store.client]),
      findFirstOrThrow: () => Promise.resolve(store.client.at(-1)),
    },
    page: {
      findMany: () => Promise.resolve(store.page),
      findUnique: ({ where }: { where: Row }) => {
        const page = store.page.find((row) => row["slug"] === where["slug"]);
        return Promise.resolve(
          page && {
            ...page,
            sections: store.pageSection.filter((row) => row["pageId"] === page["id"]),
          },
        );
      },
    },
    menu: {
      findMany: () => Promise.resolve(store.menu.map((m) => ({ ...m, items: [...m.items] }))),
    },
    pageSection: {
      deleteMany: ({ where }: { where: Row }) => {
        store.pageSection = store.pageSection.filter((row) => row["pageId"] !== where["pageId"]);
      },
      createMany: ({ data }: { data: Row[] }) => store.pageSection.push(...data),
      create: ({ data }: { data: Row }) => store.pageSection.push({ id: "new", ...data }),
      update: ({ where, data }: { where: Row; data: Row }) =>
        Object.assign(store.pageSection.find((row) => row["id"] === where["id"]) ?? {}, data),
    },
    $transaction: (steps: unknown[]) => Promise.all(steps),
  },
}));
vi.mock("@/server/services/media", () => ({
  mediaSrc: (name: string) => name,
  uploadImage: (input: { originalName: string }) => done({ id: `m-${input.originalName}` }),
}));
vi.mock("@/server/services/site-modules", () => ({
  saveHeroSlide: (_id: null, input: Row) => push(store.heroSlide, input),
  saveOffering: (kind: string, _id: null, input: Row) => push(store.offering, { kind, ...input }),
  saveCountry: (_id: null, input: Row) => push(store.country, input),
}));
vi.mock("@/server/services/gallery", () => ({
  createAlbum: (title: string) => push(store.galleryAlbum, { title }),
  addImages: (albumId: string, items: Row[]) => {
    for (const item of items) void push(store.galleryImage, { albumId, ...item });
    return done({ added: items.length });
  },
  updateImage: (id: string, input: Row) => {
    Object.assign(store.galleryImage.find((row) => row["id"] === id) ?? {}, input);
    return done({ id });
  },
}));
vi.mock("@/server/services/clients", () => ({
  addClients: ([client]: Row[]) => push(store.client, client ?? {}),
  updateClient: (id: string, input: Row) => {
    Object.assign(store.client.find((row) => row["id"] === id) ?? {}, input);
    return done({ id });
  },
}));
vi.mock("@/server/services/service-details", () => ({
  saveService: (id: string, input: Row) => {
    Object.assign(store.page.find((row) => row["id"] === id) ?? {}, { service: input });
    return done({ id });
  },
}));
const items = (menuId: string) => store.menu.find((menu) => menu.id === menuId)?.items ?? [];
vi.mock("@/server/services/menus", () => ({
  createMenuItem: (menuId: string, input: Row) => push(items(menuId), input),
  updateMenuItem: (id: string, input: Row) => {
    const row = store.menu.flatMap((menu) => menu.items).find((item) => item["id"] === id);
    Object.assign(row ?? {}, input);
    return done({ id });
  },
  reorderMenuItems: (menuId: string, _parent: null, ids: string[]) => {
    items(menuId).sort((a, b) => ids.indexOf(String(a["id"])) - ids.indexOf(String(b["id"])));
    return done({});
  },
}));
vi.mock("@/server/services/pages", () => ({
  publishPage: (_id: string, { note }: { note: string }) => {
    store.published.push(note);
    return done({});
  },
}));

const { importContent, teamPosition } = await import("@/server/content-import");
const { pages } = await import("@/content/fixtures/pages");
const seed = JSON.parse(readFileSync("prisma/content/seed-content.json", "utf8")) as SeedContent;
const readPicture = () => Promise.resolve(new Uint8Array());
const run = (dryRun = false) => importContent(seed, { dryRun, readPicture });
const HOME = "home-id";

beforeEach(() => {
  for (const list of Object.values(store)) list.length = 0;
  store.page = pages.map((page) => ({
    id: page.path === "/" ? HOME : `db-${page.id}`,
    slug: page.path.slice(1),
    title: page.id,
    isServicePage: page.template === "service",
    status: "PUBLISHED",
    serviceSummary: "Its own summary",
    service: null,
    seo: null,
  }));
  store.menu = ["footer-1", "footer-2", "footer-3", "footer-4"].map((key) => ({
    id: key,
    key,
    items: [
      { id: `${key}-cv`, label: "Mine", link: { kind: "popup", popup: "cv", label: "Mine" } },
    ],
  }));
  store.menu[3]?.items.push({
    id: "open",
    label: "Jobs",
    link: { kind: "anchor", anchor: "categories", label: "Jobs", style: "link" },
  });
  store.pageSection = [
    { id: "old", pageId: HOME, type: "stats", variant: "band", data: { items: [] }, envelope: {} },
  ];
});

describe("the design content import", () => {
  it("fills every screen once, and a second run changes nothing", async () => {
    const first = await run();
    // Home arranged in the design's order already has the Team section in it.
    expect(first.filter((line) => line.outcome !== "added")).toEqual([
      { screen: "Home page", item: "Team section", outcome: "kept" },
    ]);
    expect(store.pageSection.filter((row) => row["type"] === "team")).toHaveLength(1);
    expect(store.offering).toHaveLength(20);
    expect(store.country).toHaveLength(24);
    expect(store.galleryImage).toHaveLength(13);
    expect(store.published).toEqual([
      "Home page before the new design",
      "Home page in the new design",
    ]);

    const after = JSON.stringify(store);
    const second = await run();
    expect(second.every((line) => line.outcome === "kept")).toBe(true);
    expect(JSON.stringify(store)).toBe(after);
  });

  it("never touches an entry that is already there", async () => {
    const mine = { kind: "JOB_CATEGORY", slug: "welding", title: "welding and FABRICATION" };
    const country = { name: "Kingdom", isoCode: "SA", cities: "My own words" };
    const service = { shortDescription: "Mine" };
    store.offering.push({ ...mine });
    store.country.push({ ...country });
    Object.assign(store.page.find((row) => row["slug"] === "executive-search") ?? {}, { service });

    await run();
    expect(store.offering[0]).toEqual(mine);
    expect(store.offering).toHaveLength(20);
    expect(store.country[0]).toEqual(country);
    expect(store.country).toHaveLength(24);
    expect(store.page.find((row) => row["slug"] === "executive-search")?.["service"]).toBe(service);
  });

  it("adds the list pages to the footer once, and leaves a link that is there alone", async () => {
    const own = {
      id: "own",
      label: "Places",
      link: { kind: "url", href: "/countries", label: "P" },
    };
    store.menu[1]?.items.push(own);
    await run();
    const links = (at: number) =>
      store.menu[at]?.items.map((item) => [item["label"], (item["link"] as Row)["href"]]);
    expect(links(1)).toEqual([
      ["Mine", undefined],
      ["Places", "/countries"],
    ]);
    expect(links(2)).toEqual([
      ["Crews and solutions", "/for-employers"],
      ["Mine", undefined],
    ]);
    // The old link keeps its place and its words.
    expect(links(3)).toEqual([
      ["Mine", undefined],
      ["Jobs", "/job-categories"],
    ]);
  });

  it("adds the Team section once to a Home arranged before it, after the gallery", async () => {
    const types = ["hero-slider", "card-grid", "image-gallery", "logo-wall", "contact-panel"];
    store.pageSection = types.map((type, sortOrder) => ({
      id: type,
      pageId: HOME,
      type,
      sortOrder,
      data: type === "card-grid" ? { source: "for-employers" } : {},
      envelope: {},
    }));
    const before = store.pageSection.map((row) => ({ ...row }));

    await run();
    const order = () =>
      store.pageSection
        .slice()
        .sort((a, b) => Number(a["sortOrder"]) - Number(b["sortOrder"]))
        .map((row) => row["type"]);
    expect(order()).toEqual([
      "hero-slider",
      "card-grid",
      "image-gallery",
      "team",
      "logo-wall",
      "contact-panel",
    ]);
    expect(store.published).toEqual([
      "Home page before the Team section",
      "Home page with the Team section",
    ]);
    // Nothing but the position of the sections after it changed.
    for (const old of before) {
      const now = store.pageSection.find((row) => row["id"] === old["id"]);
      expect({ ...now, sortOrder: old["sortOrder"] }).toEqual(old);
    }

    const after = JSON.stringify(store.pageSection);
    await run();
    expect(JSON.stringify(store.pageSection)).toBe(after);
  });

  it("places the Team section after the gallery, else before the clients or the form", () => {
    expect(teamPosition(["hero-slider", "image-gallery", "logo-wall"])).toBe(2);
    expect(teamPosition(["hero-slider", "logo-wall", "contact-panel"])).toBe(1);
    expect(teamPosition(["hero-slider", "contact-panel"])).toBe(1);
    expect(teamPosition(["hero-slider"])).toBe(1);
  });

  it("writes nothing in a dry run", async () => {
    const before = JSON.stringify(store);
    const lines = await run(true);
    expect(lines.filter((line) => line.outcome === "added").length).toBeGreaterThan(50);
    expect(JSON.stringify(store)).toBe(before);
  });

  it("makes nothing up: unknown country facts stay empty, stand-in logos stay out", async () => {
    await run();
    const japan = store.country.find((row) => row["name"] === "Japan");
    expect(japan).toMatchObject({ cities: null, work: null, longDescription: null });
    const wall = store.pageSection.find((row) => row["type"] === "logo-wall");
    expect(wall?.["data"]).toEqual({ source: "dashboard", logos: [] });
    const shown = store.pageSection.filter((row) => row["isVisible"]).map((row) => row["type"]);
    expect(shown).not.toContain("testimonials");
    // Links name this database's pages, not the fixtures'.
    expect(JSON.stringify(store.pageSection)).toContain('"pageId":"db-about-us"');
  });
});
