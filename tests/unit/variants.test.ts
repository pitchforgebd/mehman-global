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

  it("keeps a custom type utility alongside a text colour", () => {
    // tailwind-merge cannot tell a custom `text-*` size from a `text-*` colour
    // unless told. Before the type scale was registered it deleted one of
    // these: 20 eyebrows lost `text-label` and `text-body-lg` vanished from
    // the build entirely, so every subtitle rendered at the wrong size.
    expect(cx("text-label", "text-ink-3")).toBe("text-label text-ink-3");
    expect(cx("measure", "text-body-lg", "text-ink-2")).toBe("measure text-body-lg text-ink-2");
    expect(cx("text-h2", "text-balance")).toBe("text-h2 text-balance");
    expect(cx("text-code", "text-brand-on-band")).toBe("text-code text-brand-on-band");
  });

  it("still collapses two type utilities to the last one", () => {
    // They are a real group, so a later size must win over an earlier one.
    expect(cx("text-body", "text-h2")).toBe("text-h2");
    expect(cx("text-label", "text-code")).toBe("text-code");
    expect(cx("text-sm", "text-h3")).toBe("text-h3");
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
