import { describe, expect, it } from "vitest";

import { jobOrderReference } from "@/lib/reference-number";

describe("jobOrderReference", () => {
  it("matches JO-<year>-<6 digits>", () => {
    const reference = jobOrderReference(new Date("2026-03-05T00:00:00Z"));
    expect(reference).toMatch(/^JO-2026-\d{6}$/);
  });

  it("is not the same number twice in a row", () => {
    const date = new Date("2026-03-05T00:00:00Z");
    // Not a uniqueness guarantee — the caller retries on a DB collision — but
    // two calls returning the same six digits every time would mean the
    // random source isn't being used at all.
    const samples = new Set(Array.from({ length: 20 }, () => jobOrderReference(date)));
    expect(samples.size).toBeGreaterThan(1);
  });
});
