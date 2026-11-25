import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { homeSections } from "@/content/fixtures/home";
import { menus } from "@/content/fixtures/menus";
import { pages } from "@/content/fixtures/pages";
import { pagePathIndex } from "@/content/fixtures/routes";
import { postPathIndex } from "@/content/fixtures/posts";
import { resolveLink } from "@/sections/link";
import { sectionRegistry, sectionTypes } from "@/sections/registry";
import { sectionSchema, type Section } from "@/sections/section";
import type { LinkIndex, LinkValue } from "@/sections/link";
import type { MenuItem } from "@/content/contract";

/**
 * The guard on the section library — docs/14, Phase 2 acceptance.
 *
 * Three things are checked for all 27 types, because all three have gone
 * wrong before in projects of this shape:
 *
 *  1. a type's own `defaults` parse against its own schema — otherwise adding
 *     the section in the CMS produces an invalid section
 *  2. every fixture parses — a malformed fixture must fail the build, not
 *     render a blank band in front of a client
 *  3. `fields.ts` names only keys the data actually has — a descriptor naming
 *     a field that does not exist is how a generated editor silently drops one
 */
const linkIndex: LinkIndex = { pages: pagePathIndex, posts: postPathIndex, files: {} };

function instanceFor(type: Section["type"]) {
  const definition = sectionRegistry[type];
  return {
    id: `test-${type}`,
    type,
    variant: definition.variants[0],
    data: definition.defaults,
  };
}

describe("section registry", () => {
  it("covers every type in the union, and nothing else", () => {
    const fromSchema = sectionSchema.options.map((option) => option.shape.type.value).sort();
    expect(sectionTypes.slice().sort()).toEqual(fromSchema);
  });

  it("has 27 types, as docs/04 section 3 specifies", () => {
    expect(sectionTypes).toHaveLength(27);
  });

  for (const type of sectionTypes) {
    const definition = sectionRegistry[type];

    describe(type, () => {
      it("parses its own defaults", () => {
        const result = sectionSchema.safeParse(instanceFor(type));
        const issues = result.success
          ? []
          : result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
        expect(issues, issues.join("\n")).toEqual([]);
      });

      it("declares at least one variant", () => {
        expect(definition.variants.length).toBeGreaterThan(0);
      });

      it("has no field descriptor naming a key the schema does not have", () => {
        // Checked against the schema rather than the defaults: a descriptor
        // may legitimately edit an optional field that the defaults leave out.
        const missing = driftingFields(type);
        expect(missing, `not in the ${type} schema: ${missing.join(", ")}`).toEqual([]);
      });
    });
  }
});

describe("fixtures", () => {
  it("the home page parses and is not empty", () => {
    expect(homeSections.length).toBeGreaterThan(10);
  });

  it("every page's sections parse", () => {
    for (const page of pages) {
      for (const section of page.sections) {
        expect(sectionSchema.safeParse(section).success, `${page.path} ${section.id}`).toBe(true);
      }
    }
  });

  it("every section id is unique within its page", () => {
    for (const page of pages) {
      const ids = page.sections.map((section) => section.id);
      expect(new Set(ids).size, `duplicate section id on ${page.path}`).toBe(ids.length);
    }
  });

  it("every link in every page resolves", () => {
    for (const page of pages) {
      for (const link of collectLinks(page.sections)) {
        expect(() => resolveLink(link, linkIndex), `${page.path}: ${link.label}`).not.toThrow();
      }
    }
  });

  it("every link in the menus resolves", () => {
    const items: MenuItem[] = [
      ...menus.header,
      ...menus.footer.flatMap((column) => column.items),
      ...menus.legal,
    ];
    for (const item of walkMenu(items)) {
      if (item.link) {
        expect(() => resolveLink(item.link!, linkIndex), item.label).not.toThrow();
      }
    }
  });

  it("every anchor-nav link points at a section on the same page", () => {
    for (const page of pages) {
      const anchors = new Set(
        page.sections.map((section) => section.anchor).filter((anchor) => anchor !== undefined),
      );
      for (const section of page.sections) {
        if (section.type !== "anchor-nav") continue;
        for (const link of section.data.links) {
          expect(anchors.has(link.anchor), `${page.path}: #${link.anchor} has no section`).toBe(
            true,
          );
        }
      }
    }
  });

  it("every image path exists on disk", () => {
    // A fixture pointing at a file nobody added renders an empty frame, and
    // the page still passes every other check. This is the one that catches
    // it — it already has: card-skilled.jpg was deleted while two pages still
    // referenced it.
    const missing = new Set<string>();

    for (const path of collectImagePaths([...pages.map((page) => page.sections), menus])) {
      if (!existsSync(join(process.cwd(), "public", path))) missing.add(path);
    }

    expect([...missing], `missing from public/: ${[...missing].join(", ")}`).toEqual([]);
  });

  it("every anchor on a page is unique", () => {
    for (const page of pages) {
      const anchors = page.sections
        .map((section) => section.anchor)
        .filter((anchor) => anchor !== undefined);
      expect(new Set(anchors).size, `duplicate anchor on ${page.path}`).toBe(anchors.length);
    }
  });
});

/** Walks a page's sections for anything shaped like a stored link. */
function collectLinks(sections: Section[]): LinkValue[] {
  const found: LinkValue[] = [];

  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== "object") return;

    const candidate = value as { kind?: unknown; label?: unknown };
    if (typeof candidate.kind === "string" && typeof candidate.label === "string") {
      found.push(value as LinkValue);
      return;
    }
    Object.values(value).forEach(visit);
  };

  visit(sections);
  return found;
}

function walkMenu(items: MenuItem[]): MenuItem[] {
  return items.flatMap((item) => [item, ...walkMenu(item.children ?? [])]);
}

/**
 * Field names a type's descriptors declare that its schema does not have.
 *
 * Walks one level into lists and groups, which is where a repeated item's
 * fields live. Zod wrappers (optional, default, nullable) are unwrapped first,
 * since `z.array(...).default([])` is still an array underneath.
 */
function driftingFields(type: Section["type"]): string[] {
  const member = sectionSchema.options.find((option) => option.shape.type.value === type);
  if (!member) return [`no schema for ${type}`];

  const dataShape = shapeOf(member.shape.data);
  if (!dataShape) return [];

  const missing: string[] = [];

  const check = (
    fields: ReturnType<typeof topLevel>,
    shape: Record<string, unknown>,
    prefix: string,
  ) => {
    for (const field of fields) {
      const target = shape[field.name];
      if (target === undefined) {
        missing.push(`${prefix}${field.name}`);
        continue;
      }
      if (field.type === "list" || field.type === "group") {
        const childShape = shapeOf(target);
        // A list of plain strings has no shape to check its one child against.
        if (childShape) check(field.of, childShape, `${prefix}${field.name}[].`);
      }
    }
  };

  check(topLevel(definitionFields(type)), dataShape, "");
  return missing;
}

function definitionFields(type: Section["type"]) {
  return sectionRegistry[type].fields;
}

function topLevel(fields: ReturnType<typeof definitionFields>) {
  return fields;
}

/** The object shape behind a zod schema, unwrapping optional/default/array. */
function shapeOf(schema: unknown): Record<string, unknown> | null {
  let current = schema as { def?: Record<string, unknown> } | undefined;

  for (let depth = 0; current && depth < 6; depth++) {
    const def = current.def;
    if (!def) return null;
    if (def["shape"]) return def["shape"] as Record<string, unknown>;
    const next = (def["innerType"] ?? def["element"] ?? def["type"]) as typeof current;
    if (!next || typeof next !== "object") return null;
    current = next;
  }
  return null;
}

/** Every `/img/...` string anywhere in the given fixtures. */
function collectImagePaths(value: unknown, found: Set<string> = new Set()): string[] {
  if (typeof value === "string") {
    if (value.startsWith("/img/")) found.add(value);
    return [...found];
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectImagePaths(item, found));
    return [...found];
  }
  if (value && typeof value === "object") {
    Object.values(value).forEach((item) => collectImagePaths(item, found));
  }
  return [...found];
}
