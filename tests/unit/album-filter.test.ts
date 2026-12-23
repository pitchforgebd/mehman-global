import { describe, expect, it } from "vitest";

import { albumFilter } from "@/sections/image-gallery/albums";

const albums = [
  { id: "a1", slug: "new", title: "New" },
  { id: "a2", slug: "office-events", title: "Office & Events" },
];

const pick = (ticked: string[], legacy?: string) =>
  albums.filter(albumFilter(ticked, legacy)).map((album) => album.slug);

describe("which albums an image gallery shows (D-161)", () => {
  it("shows every album when none is ticked and nothing was typed", () => {
    expect(pick([])).toEqual(["new", "office-events"]);
  });

  it("shows only the ticked albums", () => {
    expect(pick(["office-events"])).toEqual(["office-events"]);
  });

  it("reads the old typed album by title, as the live home page has it", () => {
    expect(pick([], "New")).toEqual(["new"]);
    expect(pick([], "  office & events ")).toEqual(["office-events"]);
  });

  it("prefers the ticked albums over the old typed value", () => {
    expect(pick(["office-events"], "New")).toEqual(["office-events"]);
  });

  it("shows nothing for a name that matches no album, rather than everything", () => {
    expect(pick(["gone"])).toEqual([]);
  });
});
