import { afterEach, beforeAll, describe, expect, it } from "vitest";

import { validEnv } from "../helpers/valid-env";
import { BAND, PAPER } from "@/styleguide/palette";
import { settings } from "@/content/fixtures/settings";

/**
 * `app/manifest.ts` (Phase 9a) is a dynamic route rather than the static
 * file it replaced, because the name and description now come from
 * settings instead of being typed twice. Calling it directly here, against
 * the fixture source, is what the old static-file version of this test
 * could never do.
 *
 * `@/env` parses at module load, so the route is imported lazily, after
 * `beforeAll` has set a valid environment — the same shape every other unit
 * test that reaches a server module uses (`tests/unit/inquiries-service.test.ts`).
 */
let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterEach(() => {
  process.env = previousEnv;
});

const route = () => import("@/app/manifest").then((module) => module.default);

describe("the web app manifest", () => {
  it("names the company exactly as settings does", async () => {
    const manifest = await route();
    const result = await manifest();
    expect(result.name).toBe(settings.legalName);
    expect(result.short_name).toBe(settings.siteName);
    expect(result.description).toBe(settings.seo.defaultDescription);
  });

  it("uses the palette, not a colour someone typed", async () => {
    const manifest = await route();
    const result = await manifest();
    expect(result.background_color).toBe(PAPER);
    expect(result.theme_color).toBe(BAND);
  });

  it("is not a PWA: no service worker, no install prompt", async () => {
    const manifest = await route();
    const result = await manifest();
    expect(result.display).toBe("browser");
    expect(result).not.toHaveProperty("icons");
  });
});
