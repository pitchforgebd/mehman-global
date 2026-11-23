import { describe, expect, it } from "vitest";

import { iconNames, iconRegistry } from "@/icons/registry";

/**
 * docs/09 section 6 — the registry is the only way icons enter the UI, and the
 * Phase 7 CMS picker is generated from it. A name that resolves to nothing
 * would render an empty box in the editor's picker and on the live site, so the
 * registry is checked rather than trusted.
 */
describe("icon registry", () => {
  it("exposes a usable set", () => {
    expect(iconNames.length).toBeGreaterThan(60);
  });

  it("resolves every name to a component", () => {
    for (const name of iconNames) {
      const glyph = iconRegistry[name];
      expect(glyph, `"${name}" resolves to nothing`).toBeTruthy();
      expect(typeof glyph, `"${name}" is not a component`).toMatch(/function|object/);
    }
  });

  it("uses camelCase names, so the CMS picker reads consistently", () => {
    for (const name of iconNames) {
      expect(name, `"${name}" is not camelCase`).toMatch(/^[a-z][a-zA-Z]*$/);
    }
  });

  it("covers the domain terms the sections rely on", () => {
    // These are referenced by the services panel and by section defaults in
    // Phase 2; losing one silently would break a nav entry.
    const required = [
      "deployment",
      "recruitment",
      "construction",
      "hospitality",
      "assessment",
      "logistics",
      "corporate",
      "licence",
      "certificate",
      "route",
    ] as const;

    for (const name of required) {
      expect(iconNames, `registry is missing "${name}"`).toContain(name);
    }
  });

  it("has no duplicate names", () => {
    expect(new Set(iconNames).size).toBe(iconNames.length);
  });
});
