import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { homeSections } from "@/content/fixtures/home";
import { pages } from "@/content/fixtures/pages";
import { EMPTY_MANAGED } from "@/content/contract";
import { pagePathIndex } from "@/content/fixtures/routes";
import { postPathIndex } from "@/content/fixtures/posts";
import { settings } from "@/content/fixtures/settings";
import { SectionRenderer } from "@/sections/SectionRenderer";
import type { SectionContext } from "@/sections/context";
import { sectionSchema, type Section } from "@/sections/section";

/**
 * Every image slot on every section, with an uploaded photograph in it.
 *
 * An upload is stored as a bare base path (`/media/2026/12/abc-photo`): the
 * files are `…-480.webp` to `…-1920.webp` and the bare path itself is a 404.
 * That broke the hero's background photograph, the blog cover and the social
 * card without any test noticing, because the fixtures use real `.jpg` files.
 *
 * So this takes every fixture page, swaps each raster picture for a bare
 * upload path, renders the real components, and requires that the bare path
 * appears nowhere in the HTML as something a browser would fetch.
 */
const BARE = "/media/2026/12/abcdef-upload";

function swapImages(value: unknown): unknown {
  if (typeof value === "string") {
    return /^\/img\/.+\.(jpe?g|png|webp)$/i.test(value) ? BARE : value;
  }
  if (Array.isArray(value)) return value.map(swapImages);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, inner]) => [key, swapImages(inner)]),
    );
  }
  return value;
}

const ctx: SectionContext = {
  linkIndex: { pages: pagePathIndex, posts: postPathIndex, files: {} },
  settings,
  services: [],
  posts: [],
  managed: EMPTY_MANAGED,
  breadcrumbs: [],
};

const everySection: Array<{ where: string; section: Section }> = [
  ...homeSections.map((section) => ({ where: "home", section })),
  ...pages.flatMap((page) => page.sections.map((section) => ({ where: page.path, section }))),
];

describe("an uploaded photograph in every section that takes one", () => {
  it("has something to check", () => {
    const withBare = everySection.filter(({ section }) =>
      JSON.stringify(swapImages(section)).includes(BARE),
    );
    expect(withBare.length).toBeGreaterThan(8);
  });

  for (const { where, section } of everySection) {
    if (!JSON.stringify(swapImages(section)).includes(BARE)) continue;
    it(`${where}: ${section.type} (${section.variant}) never asks the browser for the bare path`, () => {
      const swapped = sectionSchema.parse({
        ...(swapImages(section) as object),
        // A section an editor has hidden still has to work once it is shown.
        isVisible: true,
      });
      const html = renderToStaticMarkup(<SectionRenderer sections={[swapped]} ctx={ctx} />);
      expect(html).toContain("abcdef-upload");
      // Followed by `-480.webp`-style suffixes everywhere it is used; a quote,
      // a closing bracket, a space or a comma straight after the name is a
      // request for the file that does not exist.
      expect(html).not.toMatch(/abcdef-upload(?!-\d{3,4}\.webp)/);
    });
  }
});
