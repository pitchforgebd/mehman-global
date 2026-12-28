import { ServiceDetailPage } from "@/components/site/ListingPages";
import { BlogHeader } from "@/components/site/blog";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { SectionRenderer } from "@/sections/SectionRenderer";
import { sectionSchema } from "@/sections/section";
import { serviceCopy } from "@/content/module-copy";
import type { PublicPage } from "@/content/contract";
import type { SectionContext } from "@/sections/context";

/**
 * The chrome a template adds around a page's sections — docs/03 section 1.
 *
 * Templates control layout chrome only; the body is always sections. That is
 * what lets an editor build any page from the same parts, and it is why this
 * is one component switching on `page.template` rather than four nearly
 * identical route files that would drift apart.
 *
 *  - `home`     nothing. The hero is the first thing on the page.
 *  - `standard` breadcrumbs, unless the page opens with a page hero, which
 *               prints the trail inside itself (D-166). A page with no hero
 *               at all gets a plain one with its own title, so that every page
 *               has its h1 (D-171).
 *  - `service`  the same, plus an "other services" rail appended when the
 *               page has not already placed one itself. A service kept as the
 *               simple form (D-170) has no sections: its fields are drawn in
 *               one fixed layout, with the same rail.
 *  - `form`     bare: the form is the content and chrome gets in its way.
 */
export function PageTemplate({ page, ctx }: { page: PublicPage; ctx: SectionContext }) {
  if (page.service) {
    const rail = serviceRail();
    return (
      <ServiceDetailPage
        title={page.title}
        service={page.service}
        crumbs={ctx.breadcrumbs}
        rail={rail ? <SectionRenderer sections={[rail]} ctx={ctx} /> : null}
      />
    );
  }

  const sections = withServiceRail(page);
  const visible = sections.filter((section) => section.isVisible);
  const hasHero = visible.some(({ type }) => type === "page-hero" || type === "hero-slider");
  const showBreadcrumbs =
    hasHero &&
    page.template !== "home" &&
    page.template !== "form" &&
    visible[0]?.type !== "page-hero";

  return (
    <>
      {hasHero ? null : <BlogHeader crumbs={ctx.breadcrumbs} title={page.title} />}
      {showBreadcrumbs && ctx.breadcrumbs.length > 0 ? (
        <Container className="pt-6">
          <Breadcrumbs items={ctx.breadcrumbs} />
        </Container>
      ) : null}

      <SectionRenderer sections={sections} ctx={ctx} />
    </>
  );
}

/**
 * Service pages end with the other services unless they already say so.
 *
 * Appended here rather than written into every service fixture: a new service
 * should appear at the foot of the other six without anyone editing them, and
 * duplicating the rail on a page that already placed one is worse than not
 * having it.
 */
function withServiceRail(page: PublicPage) {
  if (page.template !== "service") return page.sections;
  if (page.sections.some((section) => section.type === "related-services")) return page.sections;

  const rail = serviceRail();
  return rail ? [...page.sections, rail] : page.sections;
}

function serviceRail() {
  const rail = sectionSchema.safeParse({
    id: "related-auto",
    type: "related-services",
    variant: "default",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Also available", title: serviceCopy.othersTitle, align: "start" },
    data: { mode: "auto", serviceIds: [], count: 3 },
  });

  return rail.success ? rail.data : null;
}
