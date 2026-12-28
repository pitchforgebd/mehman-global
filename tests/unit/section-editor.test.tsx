import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { validEnv } from "../helpers/valid-env";

/**
 * The one thing Phase 7a Stage 2 most needs caught: every one of the 27
 * types in `sectionRegistry` has to render in the generic `SectionEditor`
 * without a per-type exception or crash — see that component's own comment
 * for why `fields.ts` alone cannot be trusted to prove this (a descriptor
 * can name a field shape the renderer doesn't actually handle, and a
 * `list`'s single- vs multi-field `of` only resolves at render time).
 *
 * `react-dom/server`'s `renderToStaticMarkup` is enough: it runs the real
 * component tree, including every field type a type's own `fields.ts`
 * reaches for, with no `jsdom` needed — `RichTextField` never touches
 * `document` because `useEditor`'s `immediatelyRender: false` makes Tiptap
 * report `editor: null` under SSR (see that component's own comment), and
 * nothing else in this tree needs a live browser to mount.
 *
 * `SectionEditor` imports `src/actions/link-search.ts`, which reaches
 * `src/server/db.ts`, which parses `src/env.ts` at module load — so, exactly
 * like `tests/unit/dashboard-repository.test.ts`, a valid environment has to
 * be in place and every touched module imported dynamically, after that env
 * is set, not at this file's own top level.
 *
 * A generous timeout: this is the one test in the suite that pulls in
 * Tiptap/ProseMirror and renders all 27 types' full forms, and the cold
 * module transform the first time a suite run reaches this file is slower
 * than the default 5s, not hung.
 */
let previousEnv: NodeJS.ProcessEnv;

beforeAll(() => {
  previousEnv = process.env;
  process.env = validEnv() as NodeJS.ProcessEnv;
});

afterAll(() => {
  process.env = previousEnv;
});

describe("SectionEditor", () => {
  it("renders every one of the 27 section types without throwing", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { SectionEditor } = await import("@/components/admin/pages/SectionEditor");
    const { sectionRegistry, sectionTypes } = await import("@/sections/registry");
    const { sectionSchema } = await import("@/sections/section");

    for (const type of sectionTypes) {
      const definition = sectionRegistry[type];
      const parsed = sectionSchema.safeParse({
        id: `test-${type}`,
        type,
        variant: definition.variants[0],
        data: definition.defaults,
      });
      if (!parsed.success) {
        throw new Error(
          `${type}'s own defaults do not parse against its own schema (tests/unit/sections.test.ts should have already failed this): ${parsed.error.message}`,
        );
      }

      expect(
        () =>
          renderToStaticMarkup(
            <SectionEditor
              section={parsed.data}
              definition={definition}
              onChange={() => {}}
              canUpload={false}
            />,
          ),
        `${type} threw when rendered in SectionEditor`,
      ).not.toThrow();
    }
  }, 90_000);

  describe("image fields are upload-only", () => {
    async function markup(type: "image-gallery" | "logo-wall", canUpload: boolean) {
      const { renderToStaticMarkup } = await import("react-dom/server");
      const { SectionEditor } = await import("@/components/admin/pages/SectionEditor");
      const { sectionRegistry } = await import("@/sections/registry");
      const { sectionSchema } = await import("@/sections/section");
      const definition = sectionRegistry[type];
      const parsed = sectionSchema.parse({
        id: `test-${type}`,
        type,
        variant: definition.variants[0],
        // The typed-in list only shows while the items are typed in; a new
        // section starts on the dashboard screen.
        data: { ...definition.defaults, source: "manual" },
      });
      return renderToStaticMarkup(
        <SectionEditor
          section={parsed}
          definition={definition}
          onChange={() => {}}
          canUpload={canUpload}
        />,
      );
    }

    it.each(["image-gallery", "logo-wall"] as const)(
      "%s offers a multi-file drop and no library search",
      async (type) => {
        const html = await markup(type, true);
        expect(html).toContain("Drop several images here");
        expect(html).toContain("multiple");
        expect(html).not.toMatch(/Search (media|files) by name/);
      },
    );

    it("shows no upload control, and says why, when the account cannot upload", async () => {
      const html = await markup("image-gallery", false);
      expect(html).not.toContain("Drop several images here");
      expect(html).toContain("Your account cannot upload files.");
    });
  });
});
