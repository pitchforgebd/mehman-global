import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { firstError } from "@/components/admin/managed/FormParts";
import { resolveNav } from "@/components/site/nav-data";
import { EMPTY_MANAGED, type MenuItem } from "@/content/contract";
import { isReservedSlug } from "@/lib/reserved-slugs";
import { fail, ok, settled } from "@/lib/result";
import { SectionRenderer } from "@/sections/SectionRenderer";
import type { SectionContext } from "@/sections/context";
import { sectionRegistry } from "@/sections/registry";
import { sectionSchema } from "@/sections/section";

/** Regressions from the system test of 2026-12-30 (D-175). */
describe("a save that never comes back", () => {
  it("becomes a message instead of a form stuck on Saving", async () => {
    const lost = await settled(() => Promise.reject(new TypeError("Failed to fetch")));
    expect(lost).toMatchObject({ ok: false });
    expect(await settled(() => Promise.resolve(ok(1)))).toEqual(ok(1));
    expect(await settled(() => Promise.resolve(fail("No")))).toEqual(fail("No"));
  });

  it("lets Next's own redirect signal through", async () => {
    const signal = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;/login" });
    await expect(settled(() => Promise.reject(signal))).rejects.toBe(signal);
  });
});

describe("an error on part of a field", () => {
  it("is shown on the field that holds it", () => {
    const errors = { "buttons.1.href": ["Not allowed"], title: ["Enter a title"] };
    expect(firstError(errors, "buttons")).toBe("Not allowed");
    expect(firstError(errors, "title")).toBe("Enter a title");
    expect(firstError(errors, "button")).toBeUndefined();
  });
});

describe("addresses the website uses itself", () => {
  it("are never given to a page", () => {
    for (const slug of ["team", "countries", "blog", "admin"])
      expect(isReservedSlug(slug)).toBe(true);
    expect(isReservedSlug("our-team")).toBe(false);
  });
});

describe("a button to a section further down", () => {
  const hero = {
    id: "h",
    type: "page-hero",
    data: {
      title: "Letters",
      ctas: [{ kind: "anchor", anchor: "documents", label: "View documents", style: "primary" }],
    },
  };
  const target = (isVisible: boolean) => ({
    id: "d",
    type: "rich-text",
    anchor: "documents",
    isVisible,
    data: structuredClone(sectionRegistry["rich-text"].defaults),
  });
  const render = (isVisible: boolean) =>
    renderToStaticMarkup(
      <SectionRenderer
        sections={[hero, target(isVisible)].map((section) => sectionSchema.parse(section))}
        ctx={
          {
            linkIndex: { pages: {}, posts: {}, files: {} },
            settings: { offices: [] },
            services: [],
            posts: [],
            breadcrumbs: [],
            managed: EMPTY_MANAGED,
          } as unknown as SectionContext
        }
      />,
    );

  it("is drawn while the section is there and dropped when it is hidden", () => {
    expect(render(true)).toContain('href="#documents"');
    expect(render(false)).not.toContain("View documents");
  });
});

describe("a menu link whose page was deleted or taken offline", () => {
  const page = (pageId: string, children?: MenuItem[]): MenuItem => ({
    label: pageId,
    link: { kind: "page", pageId, label: pageId, style: "link" },
    ...(children ? { children } : {}),
  });
  const index = { pages: { here: "/here" }, posts: {}, files: {} };
  const gone = { kind: "page" as const, pageId: "gone", label: "Hire", style: "primary" as const };

  it("is left out, and the rest of the menu stays", () => {
    const nav = resolveNav(
      {
        header: [page("here"), page("gone"), page("gone", [page("here"), page("gone")])],
        footer: [{ title: "Company", items: [page("gone"), page("here")] }],
        legal: [page("gone")],
      },
      { primary: gone, secondary: gone },
      index,
    );
    expect(nav.header.map((item) => item.href)).toEqual(["/here", null]);
    expect(nav.header[1]?.children?.map((item) => item.href)).toEqual(["/here"]);
    expect(nav.footerColumns[0]?.items).toHaveLength(1);
    expect(nav.legal).toEqual([]);
    // The two header buttons always work: they open the form instead.
    expect(nav.ctas.primary).toMatchObject({ label: "Hire", popup: "job-order" });
    expect(nav.ctas.secondary).toMatchObject({ label: "Hire", popup: "cv" });
  });
});
