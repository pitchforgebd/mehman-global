import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { EMPTY_MANAGED, type ManagedContent } from "@/content/contract";
import { pagePathIndex } from "@/content/fixtures/routes";
import { postPathIndex, posts } from "@/content/fixtures/posts";
import { services } from "@/content/fixtures/services";
import { settings } from "@/content/fixtures/settings";
import { SectionRenderer } from "@/sections/SectionRenderer";
import type { SectionContext } from "@/sections/context";
import type { Field, FieldCondition, Fields } from "@/sections/fields";
import { sectionRegistry, type SectionDefinition } from "@/sections/registry";
import { sectionSchema, type SectionType } from "@/sections/section";

/**
 * QA round trip: whatever an editor types into a section reaches the page.
 *
 * For every section type, every variant and (where the section has one) both
 * sources, this fills **every** field the editor shows with a value of its own
 * (a unique token for text, a fresh upload path for a picture, a labelled link,
 * two rows in every list), parses it with the section's schema exactly as a
 * save does, renders the real component and requires each token that the
 * editor would show for that variant/source to be in the HTML.
 *
 * A token missing from the page is a field an editor can fill in and never
 * see, which is the bug the owner keeps reporting ("added but not showing").
 * The few fields that are deliberately not printed are listed in `NOT_PRINTED`
 * with the reason; anything else missing fails.
 */

const managed: ManagedContent = {
  ...EMPTY_MANAGED,
  albums: [
    {
      id: "alb1",
      title: "QA album one",
      slug: "qa-album-one",
      images: [{ id: "img1", src: "/media/2026/12/qa-album-photo", alt: "QA album photo" }],
    },
  ],
  videos: [{ id: "vid1", title: "QA screen video", youtubeId: "dQw4w9WgXcQ" }],
  clients: [{ id: "cl1", name: "QA screen client", src: "/media/2026/12/qa-client-logo" }],
  documents: [
    {
      id: "doc1",
      groupName: "QA screen licences",
      title: "QA screen licence",
      number: "QA-REF-1",
      pages: [{ src: "/media/2026/12/qa-licence-page", alt: "QA licence page" }],
    },
  ],
};

const ctx: SectionContext = {
  linkIndex: { pages: pagePathIndex, posts: postPathIndex, files: {} },
  settings,
  services,
  posts,
  managed,
  breadcrumbs: [],
};

/**
 * `type.path` (list rows written `[]`) of fields that are stored but, by
 * design, never printed as text. Keep each one justified.
 */
const NOT_PRINTED: Record<string, string> = {
  "logo-wall.dashboard.logos":
    "the typed logos stand in only until the Clients screen has a client; the fixture has one",
};

type Token = { path: string; token: string };

/** Builds one value per descriptor, recording which tokens must be printed. */
class Filler {
  private n = 0;
  readonly tokens: Token[] = [];

  next(prefix: string): string {
    this.n += 1;
    return `${prefix}${this.n}x`;
  }

  fields(
    fields: Fields,
    base: Record<string, unknown>,
    path: string,
    variant: string,
    source?: string,
  ): Record<string, unknown> {
    const out: Record<string, unknown> = { ...base };
    for (const field of fields) {
      if (field.name === "source" && source) {
        out[field.name] = source;
        continue;
      }
      out[field.name] = this.leaf(field, base[field.name], `${path}${field.name}`, variant, source);
    }
    // Drop tokens from fields the editor would not show for this choice.
    for (const field of fields) {
      if (!visible(field.showWhen, out, variant)) {
        const prefix = `${path}${field.name}`;
        for (let i = this.tokens.length - 1; i >= 0; i--) {
          if (this.tokens[i]!.path.startsWith(prefix)) this.tokens.splice(i, 1);
        }
      }
    }
    return out;
  }

  leaf(field: Field, current: unknown, path: string, variant: string, source?: string): unknown {
    switch (field.type) {
      case "text":
      case "textarea": {
        const token = this.next("qa");
        this.tokens.push({ path, token });
        return token;
      }
      case "richtext": {
        const token = this.next("qarich");
        this.tokens.push({ path, token });
        return {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: token }] }],
        };
      }
      case "number":
        return typeof field.min === "number" ? Math.max(field.min, Math.min(field.max ?? 3, 3)) : 3;
      case "select":
        return typeof current === "string" ? current : field.options[0]?.value;
      case "toggle":
        return true;
      case "image": {
        const token = this.next("qaimg");
        this.tokens.push({ path, token });
        const src = `/media/2026/12/${token}`;
        if (current && typeof current === "object" && !Array.isArray(current)) {
          return { ...(current as Record<string, unknown>), src, alt: `alt ${token}` };
        }
        // A section's own picture slot is the `{ brief, ratio, src, alt }`
        // object (src/sections/media.ts) even where the defaults leave it out.
        return field.name === "media"
          ? { brief: "Photograph", ratio: "4/3", src, alt: `alt ${token}` }
          : src;
      }
      case "link": {
        const token = this.next("qalink");
        this.tokens.push({ path, token });
        return {
          kind: "url",
          href: `https://example.com/${token}`,
          newTab: false,
          label: token,
          style: "primary",
        };
      }
      case "youtube":
        return "dQw4w9WgXcQ";
      case "albums":
        return [];
      case "file":
      case "icon":
      case "reference":
        return current;
      case "group": {
        const base =
          current && typeof current === "object" ? (current as Record<string, unknown>) : {};
        return this.fields(field.of, base, `${path}.`, variant, source);
      }
      case "list": {
        // A `single` layout shows the first row only, by design.
        const max = variant === "single" ? 1 : (field.max ?? 2);
        const rows = Math.max(Math.min(2, max), field.min ?? 0);
        const sample = Array.isArray(current) ? current : [];
        if (field.of.length === 1) {
          return Array.from({ length: rows }, (_, i) =>
            this.leaf(field.of[0]!, sample[i] ?? sample[0], `${path}[]`, variant, source),
          );
        }
        return Array.from({ length: rows }, (_, i) => {
          const row = sample[i] ?? sample[0];
          return this.fields(
            field.of,
            row && typeof row === "object" ? (row as Record<string, unknown>) : {},
            `${path}[].`,
            variant,
            source,
          );
        });
      }
    }
  }
}

function visible(
  condition: FieldCondition | undefined,
  siblings: Record<string, unknown>,
  variant: string,
) {
  if (!condition) return true;
  if ("variant" in condition) return condition.variant.includes(variant);
  return condition.equals.includes(siblings[condition.field] as string | number | boolean);
}

function getAt(root: unknown, path: (string | number)[]): unknown {
  return path.reduce<unknown>(
    (value, key) =>
      value && typeof value === "object"
        ? (value as Record<string | number, unknown>)[key]
        : undefined,
    root,
  );
}

function setAt(root: Record<string, unknown>, path: (string | number)[], value: unknown) {
  let cursor: Record<string | number, unknown> = root;
  for (const key of path.slice(0, -1)) cursor = cursor[key] as Record<string | number, unknown>;
  const last = path[path.length - 1]!;
  if (value === undefined) delete cursor[last];
  else cursor[last] = value;
}

type Case = { type: SectionType; variant: string; source: string | undefined };

const cases: Case[] = (Object.keys(sectionRegistry) as SectionType[]).flatMap((type) => {
  const definition = sectionRegistry[type];
  const sources = definition.fields.some((field) => field.name === "source")
    ? ["manual", "dashboard"]
    : [undefined];
  return definition.variants.flatMap((variant) =>
    sources.map((source) => ({ type, variant, source })),
  );
});

function build({ type, variant, source }: Case) {
  const definition = sectionRegistry[type];
  const filler = new Filler();
  const defaults = structuredClone(definition.defaults) as Record<string, unknown>;
  const data = filler.fields(definition.fields, defaults, "", variant, source);
  const headingToken = filler.next("qahead");
  const raw = {
    id: "qa-section",
    type,
    variant,
    heading: { title: headingToken },
    data,
  };

  // A token the schema rejects (a three-letter route code, a URL, a length
  // limit) is put back to the default and not checked: the editor refuses
  // that input too, so it can never be "saved but not shown".
  const rejected: string[] = [];
  let parsed = sectionSchema.safeParse(raw);
  for (let attempt = 0; attempt < 20 && !parsed.success; attempt++) {
    for (const issue of parsed.error.issues) {
      const path = issue.path.filter((key): key is string | number => typeof key !== "symbol");
      if (path[0] !== "data") continue;
      const inner = path.slice(1);
      const fallback =
        getAt(defaults, inner) ??
        getAt(
          defaults,
          inner.map((key) => (typeof key === "number" ? 0 : key)),
        );
      if (fallback === undefined && inner.length > 1) {
        // Nothing to put back: drop the optional group or row it sits in.
        const parent = inner.slice(0, -1);
        setAt(data, parent, structuredClone(getAt(defaults, parent)));
        rejected.push(parent.join("."));
      } else {
        setAt(data, inner, fallback === undefined ? undefined : structuredClone(fallback));
        rejected.push(inner.join("."));
      }
    }
    parsed = sectionSchema.safeParse(raw);
  }
  return { parsed, tokens: filler.tokens, headingToken, rejected, data };
}

describe("every field an editor fills in reaches the page", () => {
  it("covers every section type", () => {
    expect(new Set(cases.map((c) => c.type)).size).toBe(Object.keys(sectionRegistry).length);
  });

  for (const testCase of cases) {
    const label = `${testCase.type} (${testCase.variant}${testCase.source ? `, ${testCase.source}` : ""})`;
    it(label, () => {
      const { parsed, tokens, headingToken, rejected } = build(testCase);
      expect(
        parsed.success,
        parsed.success ? "" : JSON.stringify(parsed.error.issues.slice(0, 3)),
      ).toBe(true);
      if (!parsed.success) return;

      // A jump link is only drawn when its target is on the page, so the
      // targets this section names are put there.
      const targets =
        parsed.data.type === "anchor-nav"
          ? parsed.data.data.links.map(({ anchor }) =>
              sectionSchema.parse({
                id: `target-${anchor}`,
                type: "spacer-divider",
                anchor,
                data: structuredClone(sectionRegistry["spacer-divider"].defaults),
              }),
            )
          : [];
      const html = renderToStaticMarkup(
        <SectionRenderer sections={[parsed.data, ...targets]} ctx={ctx} />,
      );
      const missing = tokens
        .filter(
          ({ path }) =>
            !rejected.some((r) => path.replace(/\[\]/g, "").startsWith(r.replace(/\.\d+/g, ""))),
        )
        .filter(({ path }) => {
          const root = path.split(/[.[]/)[0];
          return (
            !NOT_PRINTED[`${testCase.type}.${path}`] &&
            !NOT_PRINTED[`${testCase.type}.${testCase.source ?? ""}.${root}`]
          );
        })
        .filter(({ token }) => !html.includes(token))
        .map(({ path, token }) => `${path} (${token})`);

      // The Heading box is only offered where the section prints it.
      if ((sectionRegistry[testCase.type] as SectionDefinition).heading !== false) {
        expect(html, "section heading").toContain(headingToken);
      }
      expect(missing, `filled in but not on the page:\n${missing.join("\n")}`).toEqual([]);
    });
  }
});
