import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { revealDelay } from "@/lib/reveal-delay";
import { iconRegistry, type IconName } from "@/icons/registry";
import type { EnvelopeData } from "@/sections/types";
import type { industryGridSchema } from "@/sections/schemas";

/**
 * Industries served — docs/03 section 3.1 item 12, compact variant.
 *
 * Deliberately icon tiles rather than photographs: the reference repeats one
 * background photo across all eight, which reads as filler. Eight quiet tiles
 * on a hairline grid say the same thing without pretending to show anything.
 */
export function IndustryGridSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof industryGridSchema>;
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

      <ul className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {data.items.map((item, index) => {
          const iconName = (item.icon in iconRegistry ? item.icon : "suitcase") as IconName;
          return (
            <Reveal
              as="li"
              key={item.name}
              delay={revealDelay(index)}
              className="group/ind relative isolate overflow-hidden rounded-lg border border-rule shadow-(--shadow-card) transition-[transform,box-shadow] duration-(--dur-fast) hover:-translate-y-0.5 hover:shadow-(--shadow-card-hover)"
            >
              {item.image ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- plain
                      file until the media library lands in Phase 4. */}
                  <img
                    src={item.image}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-(--dur-slow) ease-(--ease-out-soft) group-hover/ind:scale-105"
                  />
                  {/* A heavy flat tint: the photograph is texture here, and the
                      label has to stay readable over whatever it happens to be. */}
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-brand-band/88 transition-colors duration-(--dur-fast) group-hover/ind:bg-brand-band/82"
                  />
                </>
              ) : null}

              <div
                data-theme={item.image ? "inverse" : undefined}
                className="flex min-h-36 flex-col gap-2 p-5 sm:p-6"
              >
                <Icon
                  name={iconName}
                  size="lg"
                  decorative
                  className={item.image ? "text-paper/80" : "text-ink-3"}
                />
                <span
                  className={
                    item.image ? "mt-auto font-medium text-paper" : "mt-auto font-medium text-ink"
                  }
                >
                  {item.name}
                </span>
                {item.text ? (
                  <span className={item.image ? "text-sm text-paper/85" : "text-sm text-ink-3"}>
                    {item.text}
                  </span>
                ) : null}
              </div>
            </Reveal>
          );
        })}
      </ul>
    </Section>
  );
}
