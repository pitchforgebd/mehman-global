import type { SectionContext } from "@/sections/context";
import type { Section, SectionType } from "@/sections/section";

/**
 * The shape every section render takes.
 *
 * One signature for all 27, so `SectionRenderer` can hand each the same three
 * things: the instance (its envelope, variant and validated data), the page
 * context, and the id its heading must carry for `aria-labelledby`.
 */
export type SectionProps<T extends SectionType> = {
  section: Extract<Section, { type: T }>;
  ctx: SectionContext;
  headingId: string;
};

type Enveloped = {
  theme: "default" | "muted" | "inverse";
  spacing: "spacious" | "default" | "compact" | "none-top" | "none-bottom" | "none";
  anchor?: string | undefined;
  backgroundImage?: string | undefined;
};

/**
 * Envelope fields, ready to spread onto `<Section>`.
 *
 * Optional keys are omitted rather than passed as undefined, which
 * `exactOptionalPropertyTypes` requires and which also keeps the rendered
 * markup free of empty attributes.
 */
export function envelopeProps(section: Enveloped) {
  return {
    theme: section.theme,
    spacing: section.spacing,
    ...(section.anchor ? { anchor: section.anchor } : {}),
    ...(section.backgroundImage ? { backgroundImage: section.backgroundImage } : {}),
  };
}

/** Heading fields, ready to spread onto `<Heading>`. */
export function headingProps(
  heading:
    | {
        eyebrow?: string | undefined;
        title?: string | undefined;
        subtitle?: string | undefined;
        align?: "start" | "center" | undefined;
      }
    | undefined,
) {
  return {
    ...(heading?.eyebrow ? { eyebrow: heading.eyebrow } : {}),
    ...(heading?.title ? { title: heading.title } : {}),
    ...(heading?.subtitle ? { subtitle: heading.subtitle } : {}),
    ...(heading?.align ? { align: heading.align } : {}),
  };
}
