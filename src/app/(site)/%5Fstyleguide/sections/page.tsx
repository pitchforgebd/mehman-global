import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { Container } from "@/components/ui/Container";
import { SectionRenderer } from "@/sections/SectionRenderer";
import { content, readOptions } from "@/content";
import { homeSections } from "@/content/fixtures/home";
import { sectionRegistry, sectionTypes } from "@/sections/registry";
import { sectionSchema, type Section } from "@/sections/section";
import type { SectionContext } from "@/sections/context";

/**
 * Every section type, in every variant, rendered from its own defaults —
 * docs/14, Phase 2 acceptance.
 *
 * This is the fastest way to see a regression: a change to the envelope, the
 * heading block or a shared component shows up here across 27 types at once,
 * rather than on whichever page happens to use the one that broke.
 *
 * It renders the **defaults**, not the fixtures, so it also answers the
 * question an editor asks: what do I get when I add this section?
 */
export const metadata: Metadata = {
  title: "Section gallery",
  robots: { index: false, follow: false },
};

function sample(type: Section["type"], variant: string): Section | null {
  const definition = sectionRegistry[type];
  const result = sectionSchema.safeParse({
    id: `${type}-${variant}`,
    type,
    variant,
    heading: {
      eyebrow: definition.label,
      title: `${definition.label} — ${variant}`,
      align: "start",
    },
    // The slider is the exception: one default quote has nothing to slide, so
    // it takes the six the home page keeps (hidden there, D-167).
    data:
      type === "testimonials"
        ? homeSections.find((section) => section.type === type)?.data
        : definition.defaults,
  });

  // A sample that will not parse is a bug in the defaults, and the unit tests
  // say so with a better message than a blank panel here would.
  return result.success ? result.data : null;
}

/** Same gate as the styleguide itself: 404 in production unless opted in. */
const ENABLED = process.env.NODE_ENV !== "production" || process.env.ENABLE_STYLEGUIDE === "1";

export default async function SectionGalleryPage() {
  if (!ENABLED) notFound();

  const opts = await readOptions();
  const [settings, services, linkIndex, posts, managed] = await Promise.all([
    content.getSettings(opts),
    content.listServices(opts),
    content.getLinkIndex(opts),
    content.listPosts({ perPage: 6 }, opts),
    content.getManaged(opts),
  ]);

  const ctx: SectionContext = {
    linkIndex,
    settings,
    services,
    posts: posts.items,
    managed,
    breadcrumbs: [],
  };

  const samples = sectionTypes.flatMap((type) =>
    sectionRegistry[type].variants.map((variant) => ({
      type,
      variant,
      section: sample(type, variant),
    })),
  );

  return (
    <>
      <Container className="py-16">
        <h1 className="text-display-lg">Section gallery</h1>
        <p className="mt-4 measure text-body-lg text-ink-2">
          {sectionTypes.length} section types, {samples.length} variants, each rendered from the
          defaults an editor gets when they add it. Dev only.
        </p>
      </Container>

      {samples.map(({ type, variant, section }) => (
        <section key={`${type}-${variant}`} aria-label={`${type} (${variant})`}>
          <Container className="border-t border-rule pt-10 pb-2">
            <p className="text-label text-ink-3">
              {type} <span className="text-ink-2">/ {variant}</span>
            </p>
          </Container>

          {section ? (
            <SectionRenderer sections={[section]} ctx={ctx} />
          ) : (
            <Container className="py-6">
              <p className="rounded-sm border border-danger/40 bg-danger/5 p-4 text-sm text-danger">
                The defaults for <code>{type}</code> do not parse against its schema.
              </p>
            </Container>
          )}
        </section>
      ))}
    </>
  );
}
