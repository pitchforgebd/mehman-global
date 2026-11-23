import { describe, expect, it } from "vitest";

import { cx } from "@/lib/cx";
import { variants } from "@/lib/variants";

describe("cx", () => {
  it("joins and flattens", () => {
    expect(cx("a", ["b", ["c"]], null, undefined, false)).toBe("a b c");
  });

  it("lets a later Tailwind utility win over an earlier conflicting one", () => {
    // This is the whole reason tailwind-merge is a dependency: without it a
    // className prop could not override a component's own padding.
    expect(cx("p-4", "p-6")).toBe("p-6");
    expect(cx("text-ink", "text-brand")).toBe("text-brand");
  });

  it("keeps non-conflicting utilities", () => {
    expect(cx("flex", "p-4")).toBe("flex p-4");
  });
});

describe("variants", () => {
  const button = variants({
    base: "inline-flex",
    variants: {
      tone: { primary: "bg-brand", secondary: "border" },
      size: { sm: "h-9", md: "h-11" },
      block: { true: "w-full", false: "" },
    },
    defaults: { tone: "primary", size: "md", block: false },
  });

  it("applies the defaults", () => {
    expect(button()).toBe("inline-flex bg-brand h-11");
  });

  it("keeps the defaults when a prop is explicitly undefined", () => {
    // A component that destructures an optional prop passes `undefined`, not a
    // missing key. Spreading that over the defaults silently dropped every
    // variant class and left Buttons, Cards and Badges unstyled.
    expect(button({ tone: undefined, size: undefined, block: undefined })).toBe(
      "inline-flex bg-brand h-11",
    );
    expect(button({ tone: undefined, size: "sm" })).toBe("inline-flex bg-brand h-9");
  });

  it("overrides a single variant", () => {
    expect(button({ tone: "secondary" })).toBe("inline-flex border h-11");
  });

  it("accepts a boolean flag", () => {
    expect(button({ block: true })).toContain("w-full");
    expect(button({ block: false })).not.toContain("w-full");
  });

  it("ignores a null variant rather than throwing", () => {
    expect(button({ size: null })).toBe("inline-flex bg-brand");
  });

  it("appends and merges the class escape hatch last", () => {
    expect(button({ class: "h-12" })).toBe("inline-flex bg-brand h-12");
  });

  it("applies compound rules only when every condition matches", () => {
    const control = variants({
      variants: {
        tone: { primary: "bg-brand", ghost: "bg-transparent" },
        size: { sm: "h-9", md: "h-11" },
      },
      defaults: { tone: "primary", size: "md" },
      compound: [{ when: { tone: "ghost", size: "sm" }, class: "px-2" }],
    });

    expect(control({ tone: "ghost", size: "sm" })).toContain("px-2");
    expect(control({ tone: "ghost", size: "md" })).not.toContain("px-2");
    expect(control({ tone: "primary", size: "sm" })).not.toContain("px-2");
  });
});
