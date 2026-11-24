import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { LazyMap } from "@/sections/map-embed/LazyMap";
import { Section } from "@/components/ui/Section";
import type { EnvelopeData } from "@/sections/types";
import type { mapEmbedSchema } from "@/sections/schemas";

/** Head office location — docs/03 section 3.1 item 19. */
export function MapEmbedSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof mapEmbedSchema>;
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
      <Heading
        id={headingId}
        {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
        {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
        {...(envelope.heading?.subtitle ? { subtitle: envelope.heading.subtitle } : {})}
      />
      <div className="mt-10">
        <LazyMap query={data.query} address={data.address} height={data.height} />
      </div>
    </Section>
  );
}
