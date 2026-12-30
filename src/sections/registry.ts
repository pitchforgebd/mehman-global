import { anchorNavDefaults } from "@/sections/anchor-nav/defaults";
import { anchorNavFields } from "@/sections/anchor-nav/fields";
import { blogFeedDefaults } from "@/sections/blog-feed/defaults";
import { blogFeedFields } from "@/sections/blog-feed/fields";
import { cardGridDefaults } from "@/sections/card-grid/defaults";
import { cardGridFields } from "@/sections/card-grid/fields";
import { contactPanelDefaults } from "@/sections/contact-panel/defaults";
import { contactPanelFields } from "@/sections/contact-panel/fields";
import { ctaBandDefaults } from "@/sections/cta-band/defaults";
import { ctaBandFields } from "@/sections/cta-band/fields";
import { documentGalleryDefaults } from "@/sections/document-gallery/defaults";
import { documentGalleryFields } from "@/sections/document-gallery/fields";
import { faqDefaults } from "@/sections/faq/defaults";
import { faqFields } from "@/sections/faq/fields";
import { featureListDefaults } from "@/sections/feature-list/defaults";
import { featureListFields } from "@/sections/feature-list/fields";
import { formEmbedDefaults } from "@/sections/form-embed/defaults";
import { formEmbedFields } from "@/sections/form-embed/fields";
import { heroSliderDefaults } from "@/sections/hero-slider/defaults";
import { heroSliderFields } from "@/sections/hero-slider/fields";
import { imageGalleryDefaults } from "@/sections/image-gallery/defaults";
import { imageGalleryFields } from "@/sections/image-gallery/fields";
import { leaderMessageDefaults } from "@/sections/leader-message/defaults";
import { leaderMessageFields } from "@/sections/leader-message/fields";
import { logoWallDefaults } from "@/sections/logo-wall/defaults";
import { logoWallFields } from "@/sections/logo-wall/fields";
import { mapEmbedDefaults } from "@/sections/map-embed/defaults";
import { mapEmbedFields } from "@/sections/map-embed/fields";
import { missionVisionDefaults } from "@/sections/mission-vision/defaults";
import { missionVisionFields } from "@/sections/mission-vision/fields";
import { officesDefaults } from "@/sections/offices/defaults";
import { officesFields } from "@/sections/offices/fields";
import { pageHeroDefaults } from "@/sections/page-hero/defaults";
import { pageHeroFields } from "@/sections/page-hero/fields";
import { processStepsDefaults } from "@/sections/process-steps/defaults";
import { processStepsFields } from "@/sections/process-steps/fields";
import { pullQuoteDefaults } from "@/sections/pull-quote/defaults";
import { pullQuoteFields } from "@/sections/pull-quote/fields";
import { relatedServicesDefaults } from "@/sections/related-services/defaults";
import { relatedServicesFields } from "@/sections/related-services/fields";
import { richSplitDefaults } from "@/sections/rich-split/defaults";
import { richSplitFields } from "@/sections/rich-split/fields";
import { richTextDefaults } from "@/sections/rich-text/defaults";
import { richTextFields } from "@/sections/rich-text/fields";
import { routeNetworkDefaults } from "@/sections/route-network/defaults";
import { routeNetworkFields } from "@/sections/route-network/fields";
import { spacerDividerDefaults } from "@/sections/spacer-divider/defaults";
import { spacerDividerFields } from "@/sections/spacer-divider/fields";
import { statsDefaults } from "@/sections/stats/defaults";
import { statsFields } from "@/sections/stats/fields";
import { teamDefaults } from "@/sections/team/defaults";
import { teamFields } from "@/sections/team/fields";
import { testimonialsDefaults } from "@/sections/testimonials/defaults";
import { testimonialsFields } from "@/sections/testimonials/fields";
import { videoGalleryDefaults } from "@/sections/video-gallery/defaults";
import { videoGalleryFields } from "@/sections/video-gallery/fields";
import { sectionSchema, type SectionType } from "@/sections/section";
import type { Fields } from "@/sections/fields";
import type { IconName } from "@/icons/registry";

/**
 * The section registry — docs/04 section 1.
 *
 * One entry per type: what to call it in the "add section" picker, which icon
 * it gets, its editor descriptors, and the data an editor starts with. Phase 7
 * builds the whole page editor from this, and `/_styleguide/sections` renders
 * every type from it.
 *
 * It deliberately does **not** hold the render component. Rendering goes
 * through `SectionRenderer`'s exhaustive switch instead, which is what makes
 * an unhandled type a compile error; a `Render` field here would have to be
 * typed loosely enough to erase that (D-056).
 */
export type SectionDefinition = {
  label: string;
  icon: IconName;
  fields: Fields;
  defaults: unknown;
  variants: readonly [string, ...string[]];
  /**
   * `false` for the types that never print the envelope heading because they
   * carry their own title fields; the editor then hides its Heading box rather
   * than offer inputs that change nothing on the page (D-162).
   */
  heading?: false;
};

/** The variants declared for each type, read back off the schema. */
function variantsOf(type: SectionType): readonly [string, ...string[]] {
  const member = sectionSchema.options.find((option) => option.shape.type.value === type);
  if (!member) throw new Error(`No schema for section type "${type}"`);
  const variant = member.shape.variant;
  return variant.def.innerType.options as unknown as readonly [string, ...string[]];
}

export const sectionRegistry = {
  "hero-slider": {
    heading: false,
    label: "Hero slider",
    icon: "deployment",
    fields: heroSliderFields,
    defaults: heroSliderDefaults,
    variants: variantsOf("hero-slider"),
  },
  "page-hero": {
    heading: false,
    label: "Page hero",
    icon: "stamp",
    fields: pageHeroFields,
    defaults: pageHeroDefaults,
    variants: variantsOf("page-hero"),
  },
  stats: {
    heading: false,
    label: "Figures",
    icon: "metrics",
    fields: statsFields,
    defaults: statsDefaults,
    variants: variantsOf("stats"),
  },
  "rich-split": {
    label: "Text and image",
    icon: "demandLetter",
    fields: richSplitFields,
    defaults: richSplitDefaults,
    variants: variantsOf("rich-split"),
  },
  "rich-text": {
    label: "Text block",
    icon: "demandLetter",
    fields: richTextFields,
    defaults: richTextDefaults,
    variants: variantsOf("rich-text"),
  },
  "card-grid": {
    label: "Card grid",
    icon: "warehouse",
    fields: cardGridFields,
    defaults: cardGridDefaults,
    variants: variantsOf("card-grid"),
  },
  "feature-list": {
    label: "Feature list",
    icon: "check",
    fields: featureListFields,
    defaults: featureListDefaults,
    variants: variantsOf("feature-list"),
  },
  "process-steps": {
    label: "Process steps",
    icon: "route",
    fields: processStepsFields,
    defaults: processStepsDefaults,
    variants: variantsOf("process-steps"),
  },
  "route-network": {
    label: "Corridors",
    icon: "globe",
    fields: routeNetworkFields,
    defaults: routeNetworkDefaults,
    variants: variantsOf("route-network"),
  },
  "cta-band": {
    heading: false,
    label: "Call to action",
    icon: "arrowRight",
    fields: ctaBandFields,
    defaults: ctaBandDefaults,
    variants: variantsOf("cta-band"),
  },
  "video-gallery": {
    label: "Videos",
    icon: "play",
    fields: videoGalleryFields,
    defaults: videoGalleryDefaults,
    variants: variantsOf("video-gallery"),
  },
  team: {
    // The heading is kept on the Team screen, for Home and `/team` together.
    heading: false,
    label: "Team",
    icon: "users",
    fields: teamFields,
    defaults: teamDefaults,
    variants: variantsOf("team"),
  },
  "logo-wall": {
    label: "Logo wall",
    icon: "partnership",
    fields: logoWallFields,
    defaults: logoWallDefaults,
    variants: variantsOf("logo-wall"),
  },
  testimonials: {
    label: "Testimonials",
    icon: "candidate",
    fields: testimonialsFields,
    defaults: testimonialsDefaults,
    variants: variantsOf("testimonials"),
  },
  "mission-vision": {
    label: "Mission and vision",
    icon: "assessment",
    fields: missionVisionFields,
    defaults: missionVisionDefaults,
    variants: variantsOf("mission-vision"),
  },
  "leader-message": {
    label: "Leader's message",
    icon: "candidate",
    fields: leaderMessageFields,
    defaults: leaderMessageDefaults,
    variants: variantsOf("leader-message"),
  },
  faq: {
    label: "Questions and answers",
    icon: "interview",
    fields: faqFields,
    defaults: faqDefaults,
    variants: variantsOf("faq"),
  },
  "contact-panel": {
    label: "Contact panel",
    icon: "email",
    fields: contactPanelFields,
    defaults: contactPanelDefaults,
    variants: variantsOf("contact-panel"),
  },
  "map-embed": {
    label: "Map",
    icon: "location",
    fields: mapEmbedFields,
    defaults: mapEmbedDefaults,
    variants: variantsOf("map-embed"),
  },
  offices: {
    label: "Offices",
    icon: "corporate",
    fields: officesFields,
    defaults: officesDefaults,
    variants: variantsOf("offices"),
  },
  "image-gallery": {
    label: "Image gallery",
    icon: "upload",
    fields: imageGalleryFields,
    defaults: imageGalleryDefaults,
    variants: variantsOf("image-gallery"),
  },
  "anchor-nav": {
    heading: false,
    label: "Jump links",
    icon: "link",
    fields: anchorNavFields,
    defaults: anchorNavDefaults,
    variants: variantsOf("anchor-nav"),
  },
  "document-gallery": {
    label: "Documents",
    icon: "certificate",
    fields: documentGalleryFields,
    defaults: documentGalleryDefaults,
    variants: variantsOf("document-gallery"),
  },
  "pull-quote": {
    heading: false,
    label: "Pull quote",
    icon: "demandLetter",
    fields: pullQuoteFields,
    defaults: pullQuoteDefaults,
    variants: variantsOf("pull-quote"),
  },
  "related-services": {
    label: "Other services",
    icon: "suitcase",
    fields: relatedServicesFields,
    defaults: relatedServicesDefaults,
    variants: variantsOf("related-services"),
  },
  "blog-feed": {
    label: "Latest posts",
    icon: "demandLetter",
    fields: blogFeedFields,
    defaults: blogFeedDefaults,
    variants: variantsOf("blog-feed"),
  },
  "form-embed": {
    label: "Form",
    icon: "jobOrder",
    fields: formEmbedFields,
    defaults: formEmbedDefaults,
    variants: variantsOf("form-embed"),
  },
  "spacer-divider": {
    heading: false,
    label: "Spacer or divider",
    icon: "minus",
    fields: spacerDividerFields,
    defaults: spacerDividerDefaults,
    variants: variantsOf("spacer-divider"),
  },
} satisfies Record<SectionType, SectionDefinition>;

export const sectionTypes = Object.keys(sectionRegistry) as SectionType[];
