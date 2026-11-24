import NextLink from "next/link";
import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { revealDelay } from "@/lib/reveal-delay";
import { iconRegistry, type IconName } from "@/icons/registry";
import type { EnvelopeData } from "@/sections/types";
import type { cardGridSchema } from "@/sections/schemas";

/**
 * Service cards — bordered, the rule moving to brand on hover (docs/09
 * section 5). Each card is a real link to its service page, so the whole tile
 * is one target rather than a card with a "Read more" stub.
 *
 * The icon sits in a band-coloured chip that inverts on hover (D-051). One
 * scheme for all six rather than a colour per card: six chip colours is the
 * decoration the brief is trying to get away from, and each would need its own
 * contrast check.
 */
export function CardGridSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof cardGridSchema>;
  envelope: EnvelopeData;
  headingId: string;
}) {
  return (
    <Section
      theme={envelope.theme}
      spacing={envelope.spacing}
      labelledBy={headingId}
      {...(envelope.backgroundImage ? { backgroundImage: envelope.backgroundImage } : {})}
    >
      <Reveal>
        <Heading
          id={headingId}
          {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
          {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
          {...(envelope.heading?.subtitle ? { subtitle: envelope.heading.subtitle } : {})}
        />
      </Reveal>

      <ul
        className={
          data.columns === 2
            ? "mt-12 grid gap-5 sm:grid-cols-2"
            : "mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        }
      >
        {data.cards.map((card, index) => {
          const iconName = (card.icon in iconRegistry ? card.icon : "suitcase") as IconName;
          return (
            <Reveal as="li" key={card.href} delay={revealDelay(index)}>
              <NextLink
                href={card.href}
                className="group/card flex h-full flex-col gap-3 rounded-lg border border-rule bg-paper p-6 shadow-(--shadow-card) transition-[border-color,box-shadow,transform] duration-(--dur-fast) hover:-translate-y-0.5 hover:border-brand hover:shadow-(--shadow-card-hover) focus-visible:border-brand"
              >
                <span className="flex size-12 items-center justify-center rounded-md bg-brand-band text-brand-on-band transition-colors duration-(--dur-fast) group-hover/card:bg-brand-bright group-hover/card:text-brand-band">
                  <Icon name={iconName} size="lg" decorative />
                </span>
                <h3 className="mt-1 text-h3 text-ink">{card.title}</h3>
                <p className="text-sm text-ink-2">{card.text}</p>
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
