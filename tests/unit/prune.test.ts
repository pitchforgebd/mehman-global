import { describe, expect, it } from "vitest";

import { pageHeroSchema } from "@/sections/page-hero/schema";
import { pruneEmpty } from "@/sections/prune";

describe("pruneEmpty", () => {
  it("removes an optional group nobody filled in, so the hero validates", () => {
    const sent = {
      title: "Page title",
      ctas: [],
      badges: [],
      showBreadcrumb: true,
      route: { from: undefined, to: undefined },
    };
    expect(pageHeroSchema.safeParse(sent).success).toBe(false);
    expect(pageHeroSchema.safeParse(pruneEmpty(sent)).success).toBe(true);

    const blank = { ...sent, route: { from: "", to: "" } };
    expect(pageHeroSchema.safeParse(blank).success).toBe(false);
    expect(pageHeroSchema.safeParse(pruneEmpty(blank)).success).toBe(true);
  });

  it("keeps a group that has something in it, and every list row", () => {
    const value = {
      route: { from: "DAC", to: "" },
      badges: [
        { label: "", value: "" },
        { label: "A", value: "B" },
      ],
      title: "T",
    };
    expect(pruneEmpty(value)).toEqual(value);
  });
});
