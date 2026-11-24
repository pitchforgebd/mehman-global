import { CardGridSection } from "@/sections/card-grid/render";
import { ContactPanelSection } from "@/sections/contact-panel/render";
import { CtaBandSection } from "@/sections/cta-band/render";
import { FeatureListSection } from "@/sections/feature-list/render";
import { HeroSection } from "@/sections/hero/render";
import { HeroSliderSection } from "@/sections/hero-slider/render";
import { ImageCardGridSection } from "@/sections/image-card-grid/render";
import { IndustryGridSection } from "@/sections/industry-grid/render";
import { LogoWallSection } from "@/sections/logo-wall/render";
import { MapEmbedSection } from "@/sections/map-embed/render";
import { ProcessStepsSection } from "@/sections/process-steps/render";
import { RichSplitSection } from "@/sections/rich-split/render";
import { RouteNetworkSection } from "@/sections/route-network/render";
import { StatsSection } from "@/sections/stats/render";
import { TestimonialsSection } from "@/sections/testimonials/render";
import { VideoGallerySection } from "@/sections/video-gallery/render";
import type { Section } from "@/sections/schemas";

/**
 * Maps section instances to components — docs/04 section 1.
 *
 * The union is discriminated on `type`, so adding a section type that is not
 * handled here is a compile error rather than a blank space on the page.
 *
 * Each section is given a generated heading id and wires it to its own
 * `aria-labelledby`, which is what makes the landmarks navigable (docs/08
 * section A1).
 */
export function SectionRenderer({ sections }: { sections: Section[] }) {
  return (
    <>
      {sections.map((section) => {
        const headingId = `section-${section.id}`;

        switch (section.type) {
          case "hero":
            return <HeroSection key={section.id} data={section.data} />;
          case "hero-slider":
            return <HeroSliderSection key={section.id} data={section.data} />;
          case "stats":
            return <StatsSection key={section.id} data={section.data} />;
          case "card-grid":
            return (
              <CardGridSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "process-steps":
            return (
              <ProcessStepsSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "route-network":
            return (
              <RouteNetworkSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "feature-list":
            return (
              <FeatureListSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "rich-split":
            return (
              <RichSplitSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "image-card-grid":
            return (
              <ImageCardGridSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "industry-grid":
            return (
              <IndustryGridSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "logo-wall":
            return (
              <LogoWallSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "testimonials":
            return (
              <TestimonialsSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "video-gallery":
            return (
              <VideoGallerySection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "map-embed":
            return (
              <MapEmbedSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "contact-panel":
            return (
              <ContactPanelSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
          case "cta-band":
            return (
              <CtaBandSection
                key={section.id}
                data={section.data}
                envelope={section.envelope}
                headingId={headingId}
              />
            );
        }
      })}
    </>
  );
}
