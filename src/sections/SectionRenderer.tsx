import { AnchorNavSection } from "@/sections/anchor-nav/render";
import { BlogFeedSection } from "@/sections/blog-feed/render";
import { CardGridSection } from "@/sections/card-grid/render";
import { ContactPanelSection } from "@/sections/contact-panel/render";
import { CtaBandSection } from "@/sections/cta-band/render";
import { DocumentGallerySection } from "@/sections/document-gallery/render";
import { FaqSection } from "@/sections/faq/render";
import { FeatureListSection } from "@/sections/feature-list/render";
import { FormEmbedSection } from "@/sections/form-embed/render";
import { HeroSliderSection } from "@/sections/hero-slider/render";
import { ImageGallerySection } from "@/sections/image-gallery/render";
import { LeaderMessageSection } from "@/sections/leader-message/render";
import { LogoWallSection } from "@/sections/logo-wall/render";
import { TeamSection } from "@/sections/team/render";
import { MapEmbedSection } from "@/sections/map-embed/render";
import { MissionVisionSection } from "@/sections/mission-vision/render";
import { OfficesSection } from "@/sections/offices/render";
import { PageHeroSection } from "@/sections/page-hero/render";
import { ProcessStepsSection } from "@/sections/process-steps/render";
import { PullQuoteSection } from "@/sections/pull-quote/render";
import { RelatedServicesSection } from "@/sections/related-services/render";
import { RichSplitSection } from "@/sections/rich-split/render";
import { RichTextSection } from "@/sections/rich-text/render";
import { RouteNetworkSection } from "@/sections/route-network/render";
import { SpacerDividerSection } from "@/sections/spacer-divider/render";
import { StatsSection } from "@/sections/stats/render";
import { TestimonialsSection } from "@/sections/testimonials/render";
import { VideoGallerySection } from "@/sections/video-gallery/render";
import type { Section } from "@/sections/section";
import type { SectionContext } from "@/sections/context";

/**
 * Maps section instances to components — docs/04 section 1.
 *
 * The union is discriminated on `type`, so adding a section type that is not
 * handled here is a compile error rather than a blank space on the page. That
 * is also why the registry does not hold the component: a `Render` field would
 * have to be typed loosely enough to erase exactly this check (D-056).
 *
 * Each section is given a generated heading id and wires it to its own
 * `aria-labelledby`, which is what makes the landmarks navigable (docs/08
 * section A1).
 *
 * A section with `isVisible: false` is skipped. Editors use that to take a
 * block off the page while keeping the content in it, so it must not render
 * hidden markup that a screen reader would still read out.
 */
export function SectionRenderer({ sections, ctx }: { sections: Section[]; ctx: SectionContext }) {
  const visible = sections.filter((section) => section.isVisible);
  const anchors = new Set(visible.flatMap((section) => (section.anchor ? [section.anchor] : [])));

  return (
    <>
      {visible
        .map((section) => withoutDeadJumps(section, anchors))
        .map((section) => {
          const headingId = `section-${section.id}`;
          const props = { ctx, headingId };

          switch (section.type) {
            case "hero-slider":
              return <HeroSliderSection key={section.id} section={section} {...props} />;
            case "page-hero":
              return <PageHeroSection key={section.id} section={section} {...props} />;
            case "stats":
              return <StatsSection key={section.id} section={section} {...props} />;
            case "rich-split":
              return <RichSplitSection key={section.id} section={section} {...props} />;
            case "rich-text":
              return <RichTextSection key={section.id} section={section} {...props} />;
            case "card-grid":
              return <CardGridSection key={section.id} section={section} {...props} />;
            case "feature-list":
              return <FeatureListSection key={section.id} section={section} {...props} />;
            case "process-steps":
              return <ProcessStepsSection key={section.id} section={section} {...props} />;
            case "route-network":
              return <RouteNetworkSection key={section.id} section={section} {...props} />;
            case "cta-band":
              return <CtaBandSection key={section.id} section={section} {...props} />;
            case "video-gallery":
              return <VideoGallerySection key={section.id} section={section} {...props} />;
            case "logo-wall":
              return <LogoWallSection key={section.id} section={section} {...props} />;
            case "team":
              return <TeamSection key={section.id} section={section} {...props} />;
            case "testimonials":
              return <TestimonialsSection key={section.id} section={section} {...props} />;
            case "mission-vision":
              return <MissionVisionSection key={section.id} section={section} {...props} />;
            case "leader-message":
              return <LeaderMessageSection key={section.id} section={section} {...props} />;
            case "faq":
              return <FaqSection key={section.id} section={section} {...props} />;
            case "contact-panel":
              return <ContactPanelSection key={section.id} section={section} {...props} />;
            case "map-embed":
              return <MapEmbedSection key={section.id} section={section} {...props} />;
            case "offices":
              return <OfficesSection key={section.id} section={section} {...props} />;
            case "image-gallery":
              return <ImageGallerySection key={section.id} section={section} {...props} />;
            case "anchor-nav":
              return <AnchorNavSection key={section.id} section={section} {...props} />;
            case "document-gallery":
              return <DocumentGallerySection key={section.id} section={section} {...props} />;
            case "pull-quote":
              return <PullQuoteSection key={section.id} section={section} {...props} />;
            case "related-services":
              return <RelatedServicesSection key={section.id} section={section} {...props} />;
            case "blog-feed":
              return <BlogFeedSection key={section.id} section={section} {...props} />;
            case "form-embed":
              return <FormEmbedSection key={section.id} section={section} {...props} />;
            case "spacer-divider":
              return <SpacerDividerSection key={section.id} section={section} {...props} />;
          }
        })}
    </>
  );
}

/**
 * Drops a button or jump link to a section that is not on the page. Hiding the
 * section an opening button points at used to leave a button that did nothing.
 */
function withoutDeadJumps(section: Section, anchors: ReadonlySet<string>): Section {
  if (section.type === "page-hero" || section.type === "cta-band") {
    const ctas = section.data.ctas.filter(
      (link) => link.kind !== "anchor" || anchors.has(link.anchor),
    );
    return { ...section, data: { ...section.data, ctas } } as Section;
  }
  if (section.type === "anchor-nav") {
    const links = section.data.links.filter((link) => anchors.has(link.anchor));
    return { ...section, data: { ...section.data, links } };
  }
  return section;
}
