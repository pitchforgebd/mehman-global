import { Heading } from "@/components/ui/Heading";
import { PhotoCard } from "@/components/site/PhotoCard";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import { serviceCopy } from "@/content/module-copy";
import type { SectionProps } from "@/sections/render-props";

/**
 * The other services rail — docs/03 section 3.7.
 *
 * In `auto` it reads the service list and leaves out the page it is on, so a
 * new service appears on every other service page without anyone editing
 * them. That is the whole reason services are data rather than seven copies of
 * a card.
 */
export function RelatedServicesSection({
  section,
  ctx,
  headingId,
}: SectionProps<"related-services">) {
  const { data } = section;

  const chosen =
    data.mode === "manual"
      ? data.serviceIds
          .map((id) => ctx.services.find((service) => service.id === id))
          .filter((service) => service !== undefined)
      : ctx.services.filter((service) => service.pageId !== ctx.currentPageId).slice(0, data.count);

  if (chosen.length === 0) return null;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <ul className="mt-[clamp(1.75rem,4vw,3.25rem)] grid gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
        {chosen.map((service, index) => {
          const href = ctx.linkIndex.pages[service.pageId];
          if (!href) return null;
          return (
            <Reveal as="li" key={service.id} delay={revealDelay(index)}>
              <PhotoCard
                src={service.image}
                title={service.title}
                text={service.summary}
                more={serviceCopy.cardLabel}
                href={href}
              />
            </Reveal>
          );
        })}
      </ul>
    </Section>
  );
}
