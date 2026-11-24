import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { revealDelay } from "@/lib/reveal-delay";
import type { EnvelopeData } from "@/sections/types";
import type { processStepsSchema } from "@/sections/schemas";

/**
 * Deployment steps as numbered ticket stubs on a dashed rule — docs/09
 * section 5. Horizontal on desktop, vertical on mobile.
 *
 * An ordered list, because the order is the meaning. The dashed connector is
 * decorative and hidden from assistive technology; the numbers carry it.
 */
export function ProcessStepsSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof processStepsSchema>;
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

      <ol className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.steps.map((step, index) => (
          <Reveal
            as="li"
            key={step.title}
            delay={revealDelay(index)}
            className="relative rounded-lg border border-rule bg-paper p-6 shadow-(--shadow-card)"
          >
            <div className="flex items-center gap-3">
              <span className="tabular text-code text-ink-3">
                Step {String(index + 1).padStart(2, "0")}
              </span>
              <span aria-hidden="true" className="h-px flex-1 border-t border-dashed border-rule" />
            </div>
            <h3 className="mt-4 text-h3 text-ink">{step.title}</h3>
            <p className="mt-2 text-sm text-ink-2">{step.text}</p>
          </Reveal>
        ))}
      </ol>
    </Section>
  );
}
