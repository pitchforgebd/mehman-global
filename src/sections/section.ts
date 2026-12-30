import { z } from "zod";

import { anchorNavSchema } from "@/sections/anchor-nav/schema";
import { blogFeedSchema } from "@/sections/blog-feed/schema";
import { cardGridSchema } from "@/sections/card-grid/schema";
import { contactPanelSchema } from "@/sections/contact-panel/schema";
import { ctaBandSchema } from "@/sections/cta-band/schema";
import { documentGallerySchema } from "@/sections/document-gallery/schema";
import { faqSchema } from "@/sections/faq/schema";
import { featureListSchema } from "@/sections/feature-list/schema";
import { formEmbedSchema } from "@/sections/form-embed/schema";
import { heroSliderSchema } from "@/sections/hero-slider/schema";
import { imageGallerySchema } from "@/sections/image-gallery/schema";
import { leaderMessageSchema } from "@/sections/leader-message/schema";
import { logoWallSchema } from "@/sections/logo-wall/schema";
import { mapEmbedSchema } from "@/sections/map-embed/schema";
import { missionVisionSchema } from "@/sections/mission-vision/schema";
import { officesSchema } from "@/sections/offices/schema";
import { pageHeroSchema } from "@/sections/page-hero/schema";
import { processStepsSchema } from "@/sections/process-steps/schema";
import { pullQuoteSchema } from "@/sections/pull-quote/schema";
import { relatedServicesSchema } from "@/sections/related-services/schema";
import { richSplitSchema } from "@/sections/rich-split/schema";
import { richTextSchema } from "@/sections/rich-text/schema";
import { routeNetworkSchema } from "@/sections/route-network/schema";
import { sectionInstance } from "@/sections/types";
import { spacerDividerSchema } from "@/sections/spacer-divider/schema";
import { statsSchema } from "@/sections/stats/schema";
import { teamSchema } from "@/sections/team/schema";
import { testimonialsSchema } from "@/sections/testimonials/schema";
import { videoGallerySchema } from "@/sections/video-gallery/schema";

/**
 * The 27 section types, as one discriminated union — docs/04 section 3.
 *
 * Discriminated on `type`, so a page holding a section the renderer does not
 * handle is a compile error rather than a blank band in front of a client.
 * The variant list per type is declared here and the first entry is the
 * default: a section added in the CMS renders before anyone picks one.
 */
export const sectionSchema = z.discriminatedUnion("type", [
  sectionInstance("hero-slider", ["default"], heroSliderSchema),
  sectionInstance("page-hero", ["default", "with-image", "compact"], pageHeroSchema),
  sectionInstance("stats", ["strip", "band", "cards"], statsSchema),
  sectionInstance("rich-split", ["image-right", "image-left", "text-only"], richSplitSchema),
  sectionInstance("rich-text", ["narrow", "wide", "two-column"], richTextSchema),
  sectionInstance(
    "card-grid",
    ["icon", "image", "numbered", "link-tile", "compact"],
    cardGridSchema,
  ),
  sectionInstance("feature-list", ["checklist", "with-image", "two-column"], featureListSchema),
  sectionInstance("process-steps", ["cards", "vertical", "horizontal"], processStepsSchema),
  // `map` became `cards` when the drawn corridor map was removed (D-049).
  sectionInstance("route-network", ["cards", "list"], routeNetworkSchema),
  sectionInstance("cta-band", ["default", "statement", "split"], ctaBandSchema),
  sectionInstance("video-gallery", ["grid", "single"], videoGallerySchema),
  sectionInstance("logo-wall", ["grid", "marquee", "single"], logoWallSchema),
  sectionInstance("testimonials", ["carousel", "grid"], testimonialsSchema),
  sectionInstance("team", ["carousel"], teamSchema),
  sectionInstance("mission-vision", ["default"], missionVisionSchema),
  sectionInstance("leader-message", ["default"], leaderMessageSchema),
  sectionInstance("faq", ["default"], faqSchema),
  sectionInstance("contact-panel", ["with-form", "info"], contactPanelSchema),
  sectionInstance("map-embed", ["default"], mapEmbedSchema),
  sectionInstance("offices", ["cards", "list"], officesSchema),
  sectionInstance("image-gallery", ["grid", "masonry"], imageGallerySchema),
  sectionInstance("anchor-nav", ["default"], anchorNavSchema),
  sectionInstance("document-gallery", ["grid", "stacked"], documentGallerySchema),
  sectionInstance("pull-quote", ["default"], pullQuoteSchema),
  sectionInstance("related-services", ["default"], relatedServicesSchema),
  sectionInstance("blog-feed", ["default"], blogFeedSchema),
  sectionInstance("form-embed", ["default"], formEmbedSchema),
  sectionInstance("spacer-divider", ["line", "space"], spacerDividerSchema),
]);

export type Section = z.infer<typeof sectionSchema>;
export type SectionInput = z.input<typeof sectionSchema>;
export type SectionType = Section["type"];

/**
 * Parses a list of sections, failing the build rather than the page.
 *
 * Takes `unknown[]`, not `SectionInput[]`. Validating is the whole job, and
 * the two callers that matter hand it genuinely unknown data: the fixtures
 * annotate their own arrays as `SectionInput[]` at the literal, which is where
 * that check is useful, and the database source hands it JSON columns whose
 * shape nothing has checked yet (D-090).
 */
export function parseSections(raw: readonly unknown[]): Section[] {
  return raw.map((section, index) => {
    const result = sectionSchema.safeParse(section);
    if (!result.success) {
      const where = `section ${index + 1} (${String((section as { type?: string }).type ?? "unknown")})`;
      const issues = result.error.issues
        .map((issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`)
        .join("\n");
      throw new Error(`Invalid ${where}:\n${issues}`);
    }
    return result.data;
  });
}
