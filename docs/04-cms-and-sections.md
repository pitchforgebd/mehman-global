# 04 — CMS & Section System

## 1. Concept

A page = ordered list of **sections**. Each section has a `type`, a `variant`, a `data` object and flags.
Each section type is defined **once** in the registry and gives us four things:

```
src/sections/<type>/
  schema.ts     # zod schema for `data` (source of truth for types, validation, defaults)
  fields.ts     # editor field descriptors → admin form is generated from this
  defaults.ts   # default data when an editor adds the section
  render.tsx    # server component that renders the section on the public site
```

```ts
// src/sections/registry.ts
export const sectionRegistry = {
  "hero-slider": {
    label: "Hero slider",
    icon: "SlideshowIcon",
    schema,
    fields,
    defaults,
    Render,
    variants: ["default"],
  },
  "card-grid": {
    label: "Card grid",
    icon: "SquaresFourIcon",
    schema,
    fields,
    defaults,
    Render,
    variants: ["icon", "image", "numbered", "link-tile", "compact"],
  },
  // …
} satisfies Record<SectionType, SectionDefinition>;
```

Adding a new section type = add one folder + one registry line. Nothing else in the CMS changes.

## 2. Common section envelope

```ts
type SectionInstance = {
  id: string; // cuid
  type: SectionType;
  variant: string;
  anchor?: string; // for in-page links, slug format, unique per page
  isVisible: boolean;
  theme?: "default" | "muted" | "inverse"; // background tone from design tokens only (no free colours)
  spacing?: "default" | "compact" | "none-top" | "none-bottom";
  heading?: { eyebrow?: string; title?: string; subtitle?: string; align?: "start" | "center" };
  data: unknown; // validated by the type's zod schema
};
```

The `heading` block is shared so every section can have an eyebrow/title/subtitle with consistent typography.

## 3. Section catalogue (v1 — 28 types)

| Type | Variants | Data (summary) |
|---|---|---|
| `hero-slider` | default | slides[1–5]: eyebrow, title, text, image, imageAlt, ctas[≤2], autoplay(sec), pauseOnHover |
| `page-hero` | default, with-image, compact | eyebrow, title, intro, image?, ctas[≤2], badges[≤4] (label+value), showBreadcrumb |
| `stats` | strip, compact, cards | items[2–6]: value(number), suffix, prefix, label, note? |
| `rich-split` | image-right, image-left, text-only | body (rich text JSON), image?, bullets[], badges[], cta? |
| `rich-text` | narrow, wide, two-column | body (rich text JSON) |
| `card-grid` | icon, image, numbered, link-tile, compact | columns(2–4), cards[]: icon?, image?, tag?, title, text, link? (LinkValue); actions[≤2]? |
| `feature-list` | checklist, with-image, two-column | items[]: icon?, title, text?; image? |
| `process-steps` | horizontal, vertical, cards | steps[3–8]: title, text, icon? |
| `route-network` | map, list | origin {city,country}, destinations[]: country, countryCode, cities[], since?, note? |
| `cta-band` | default, statement, split | title, text?, ctas[1–2], image? |
| `video-gallery` | single, grid | videos[]: youtubeId, title, poster? |
| `logo-wall` | grid, marquee, single | logos[]: image, name, url?; grayscale(bool) |
| `team` | carousel | showAllLink(bool); people and heading from the Team screen (D-173) |
| `testimonials` | carousel, grid | items[]: quote, name, role, company, photo?, lang? |
| `mission-vision` | default | mission {title, body}, vision {title, body}, values[]? |
| `leader-message` | default | photo, name, title, message (rich text), signoff |
| `faq` | default | items[]: question, answer (rich text) — emits FAQPage JSON-LD |
| `contact-panel` | info, with-form | form: "contact" \ | "consultation" \ | "job-demand-quick" \ | none; showOffices(bool); showHours(bool) |
| `map-embed` | default | mode: "embed-url" \ | "place-query"; value; height; lazy (bool, default true) |
| `offices` | cards, list | officeIds[] (offices live in settings) or "all" |
| `image-gallery` | grid, masonry | images[]: media, alt (required), caption? ; lightbox(bool); cta? |
| `anchor-nav` | default | links[]: label, anchor (validated against anchors on the page) |
| `document-gallery` | grid, stacked | groups[]: title, items[]: title, issuer?, number?, pages[] (media), pdf? (media) |
| `pull-quote` | default | quote, attribution? |
| `related-services` | default | mode: "auto" \ | "manual"; serviceIds[] |
| `blog-feed` | default | count(3–6), categoryId? |
| `form-embed` | default | form: "job-order" \ | "candidate-cv" |
| `spacer-divider` | line, space | size |

### LinkValue (used everywhere a link appears)

```ts
type LinkValue =
  | { kind: "page"; pageId: string }
  | { kind: "post"; postId: string }
  | { kind: "url"; href: string; newTab?: boolean } // https:, mailto:, tel: only
  | { kind: "anchor"; anchor: string }
  | { kind: "popup"; popup: "job-order" | "cv" | "consultation" }
  | { kind: "file"; mediaId: string }; // e.g. company profile PDF
// + label: string, style?: "primary" | "secondary" | "link"
```

Internal links are stored by **ID**, resolved to the current slug at render time → changing a slug never breaks links. A link with `kind: "url"` and `href: "#"` fails validation.

## 4. Editor generation (fields.ts)

Field descriptor types:

`text`, `textarea`, `richtext`, `number`, `select`, `toggle`, `image` (media picker, alt required), `file`, `icon` (curated icon picker), `link` (LinkValue builder), `list` (repeatable group with min/max, drag to reorder, collapse/expand, duplicate), `group`, `reference` (page/post/office picker), `youtube` (paste URL → id).

Each descriptor supports `label`, `help`, `placeholder`, `maxLength` (with live counter), `required`, `showWhen` (conditional on another field / variant).

The admin `SectionEditor` renders any section from its descriptors — **no hand-written editor per section** (exceptions allowed only with a DECISIONS entry).

## 5. Page editor UX

- Left: section list (drag to reorder, show/hide toggle, duplicate, delete with confirm, "add section" picker with thumbnails per type/variant).
- Center: selected section form (generated).
- Right (toggle): **live preview** iframe of `/<path>` in draft mode, refreshed on save (debounced autosave every 3 s of inactivity + `Ctrl/Cmd+S`).
- Top bar: page title, slug, status pill (Draft / Published / Changed since publish), **Preview**, **Publish**, **Revisions**.
- Page-level tabs: **Content** (sections) · **SEO** (see `08`) · **Settings** (title, slug, template, parent for breadcrumbs, show in sitemap).
- Unsaved-changes guard on navigation.
- Validation errors shown inline and summarised at top; publish is blocked while any section is invalid.

## 6. Draft → publish → revisions

```
PageSection rows   = working draft (what the editor edits)
PageRevision rows  = immutable snapshots { sections JSON, seo JSON, createdBy, createdAt, note }
Page.publishedRevisionId → the snapshot the public site renders
```

- **Publish**: validate all sections → create `PageRevision` → set `publishedRevisionId` → bump `ContentVersion` → `updateTag("page:<id>")` → audit log.
- **Public read** = 1 query (page + published revision JSON). Fast and cache-friendly.
- **Preview** reads `PageSection` rows (requires session + `draftMode`).
- **Restore revision** copies the snapshot back into `PageSection` rows (becomes the draft) — the editor then publishes.
- Keep the last **30** revisions per page (cron prunes older, never the published one).
- "Unpublish" sets status to Draft and the route returns 404 (or a redirect if one exists).

## 7. Blog posts

- Fields: title, slug, excerpt (≤ 200 chars), cover image (+alt), body (Tiptap JSON), categories, tags, author, status (Draft / Scheduled / Published), publishedAt, reading time (computed), SEO tab.
- Scheduled posts become visible when `publishedAt <= now` (query condition; cron bumps ContentVersion every 5 min if a scheduled post went live).
- Save on a published post = new `PostRevision` snapshot + live update.

## 8. Rich text rendering (security + design)

- Stored as Tiptap JSON. Rendered by `src/components/site/RichText.tsx`, a **whitelist** renderer: paragraph, heading (h2–h4), bold, italic, link, bulletList, orderedList, listItem, blockquote, hardBreak, horizontalRule. Long descriptions on the dashboard screens also take pictures, videos and tables (D-169), underline, a named palette colour and centre/right alignment (D-170).
- Unknown nodes/marks are dropped. Links pass `sanitizeUrl()` (http, https, mailto, tel only); external links get `rel="noopener noreferrer"`.
- No `dangerouslySetInnerHTML` anywhere except JSON-LD (escaped).

## 9. Global content (not pages)

Edited in Settings / Menus, rendered by layout:

- Header (logo, CTAs), footer (text, columns), popups, sticky bar, offices, social links, company profile PDF + QR.
  Each is a settings group validated by zod (see `05` → `SiteSetting`).

## 10. Phase note

- Phases 1–3: schemas + render components + fixtures are built and used by the public site.
- Phase 7: the CMS editor reuses the same `schema.ts` and `fields.ts`. If a section renders correctly from fixtures, it will render correctly from the DB.

## Sections fed by the D-168 screens

A list replaces what is typed into its section once it has an entry; an empty list leaves the typed content alone. When every category, solution or country is hidden, that part of the page is left out (D-175).

| Section | Reads | How |
|---|---|---|
| `hero-slider` | Hero slides | always |
| `card-grid` | Job categories or Employer solutions | `source` |
| `route-network` `cards` | Countries | always; the `list` variant keeps its own corridors |
| `image-gallery` | Gallery | `source: dashboard`; `homeOnly` limits it to marked photographs |
| `logo-wall` | Clients | cards link to `/clients/<slug>` |
| `team` | Team | always; those ticked for Home, or the first eight; heading from the same screen; left out while empty |
