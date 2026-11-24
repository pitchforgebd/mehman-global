import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Section } from "@/components/ui/Section";
import { iconRegistry, type IconName } from "@/icons/registry";
import type { EnvelopeData } from "@/sections/types";
import type { featureListSchema } from "@/sections/schemas";

/**
 * Why-us as a two-column list rather than another card grid — docs/09
 * section 2 bans identical three-card grids section after section, so the
 * layout changes kind here: hairline rows, icon in a fixed column, labels
 * aligned.
 */
export function FeatureListSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof featureListSchema>;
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
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
        <Heading
          id={headingId}
          {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
          {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
          {...(envelope.heading?.subtitle ? { subtitle: envelope.heading.subtitle } : {})}
        />

        <ul className="divide-y divide-rule border-t border-rule">
          {data.items.map((item) => {
            const iconName = (item.icon in iconRegistry ? item.icon : "check") as IconName;
            return (
              <li key={item.title}>
                <div className="flex gap-4 py-5">
                  <Icon name={iconName} size="md" decorative className="mt-0.5 text-ink-3" />
                  <div className="flex flex-col gap-1">
                    <h3 className="font-medium text-ink">{item.title}</h3>
                    <p className="text-sm text-ink-2">{item.text}</p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
