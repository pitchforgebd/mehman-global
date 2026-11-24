import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Section } from "@/components/ui/Section";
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
    <Section theme={envelope.theme} spacing={envelope.spacing} labelledBy={headingId}>
      <Heading
        id={headingId}
        {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
        {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
        {...(envelope.heading?.subtitle ? { subtitle: envelope.heading.subtitle } : {})}
      />

      <ul className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {data.items.map((item) => {
          const iconName = (item.icon in iconRegistry ? item.icon : "suitcase") as IconName;
          return (
            <li
              key={item.name}
              className="flex flex-col gap-2 rounded-lg border border-rule bg-paper p-5 shadow-(--shadow-card) sm:p-6"
            >
              <Icon name={iconName} size="lg" decorative className="text-ink-3" />
              <span className="mt-1 font-medium text-ink">{item.name}</span>
              {item.text ? <span className="text-sm text-ink-3">{item.text}</span> : null}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
