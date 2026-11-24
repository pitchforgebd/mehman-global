import NextLink from "next/link";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { iconRegistry, type IconName } from "@/icons/registry";
import { revealDelay } from "@/lib/reveal-delay";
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

      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {chosen.map((service, index) => {
          const iconName = (service.icon in iconRegistry ? service.icon : "suitcase") as IconName;
          const href = ctx.linkIndex.pages[service.pageId];
          if (!href) return null;

          return (
            <Reveal as="li" key={service.id} delay={revealDelay(index)}>
              <NextLink
                href={href}
                className="group/card flex h-full flex-col gap-3 rounded-lg border border-rule bg-paper p-6 shadow-(--shadow-card) transition-[border-color,box-shadow,transform] duration-(--dur-fast) hover:-translate-y-0.5 hover:border-brand hover:shadow-(--shadow-card-hover)"
              >
                <Icon name={iconName} size="lg" decorative className="text-brand-deep" />
                <h3 className="text-h3 text-ink">{service.title}</h3>
                <p className="text-sm text-ink-2">{service.summary}</p>
                <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-medium text-brand-deep">
                  View service
                  <Icon
                    name="arrowRight"
                    size="sm"
                    decorative
                    className="transition-transform duration-(--dur-fast) group-hover/card:translate-x-0.5"
                  />
                </span>
              </NextLink>
            </Reveal>
          );
        })}
      </ul>
    </Section>
  );
}
