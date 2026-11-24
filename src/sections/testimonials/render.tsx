import type { z } from "zod";

import { Carousel } from "@/components/motion/Carousel";
import { Heading } from "@/components/ui/Heading";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import type { EnvelopeData } from "@/sections/types";
import type { testimonialsSchema } from "@/sections/schemas";

/**
 * Client feedback — docs/03 section 3.1 item 17.
 *
 * One quote at a time, rotating (D-053). Three quotes side by side made the
 * reader compare three short statements; one at a time, set large, is read.
 * The same `Carousel` the hero uses, in its light tone — so pause, keyboard
 * and the reduced-motion rule are the ones already tested.
 *
 * Every quote is in the server HTML, not fetched or revealed by script.
 *
 * Real <blockquote> and <cite> so the attribution is structural rather than
 * styling. No Review schema is emitted: docs/08 section A4 notes that marking
 * up self-hosted testimonials as reviews breaks Google's guidelines.
 *
 * No avatars. The reference uses small logo images here; a stock face next to
 * an unverified quote adds nothing and invites the reader to doubt both.
 */
export function TestimonialsSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof testimonialsSchema>;
  envelope: EnvelopeData;
  headingId: string;
}) {
  const slides = data.items.map((item) => (
    <figure key={item.name} className="flex flex-col gap-8">
      <blockquote className="measure text-h2 leading-snug text-balance text-ink">
        {item.quote}
      </blockquote>

      <figcaption className="flex flex-col gap-1 border-l-2 border-brand pl-4">
        <cite className="text-sm font-medium text-ink not-italic">{item.name}</cite>
        <span className="text-label text-ink-3">
          {[item.role, item.company].filter(Boolean).join(" · ")}
        </span>
      </figcaption>
    </figure>
  ));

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

      <div className="mt-12">
        <Carousel
          slides={slides}
          tone="default"
          label="Client feedback"
          autoplaySeconds={data.autoplaySeconds}
        />
      </div>
    </Section>
  );
}
