import type { z } from "zod";

import { ButtonLink } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import type { EnvelopeData } from "@/sections/types";
import type { ctaBandSchema } from "@/sections/schemas";

/**
 * Closing CTA — inverse, one sentence, at most two buttons, never a gradient
 * (docs/09 section 5).
 */
export function CtaBandSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof ctaBandSchema>;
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
      <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-col gap-3">
          <h2 id={headingId} className="max-w-[20ch] text-h2 text-balance">
            {data.title}
          </h2>
          {data.text ? <p className="max-w-[52ch] text-paper/70">{data.text}</p> : null}
        </div>

        <div className="flex flex-shrink-0 flex-wrap items-center gap-3">
          {data.ctas.map((cta, index) => (
            <ButtonLink
              key={cta.href}
              href={cta.href}
              variant={cta.style === "primary" ? "primary" : "secondary"}
              size="lg"
              {...(index === 0 ? { icon: "arrowRight" as const } : {})}
            >
              {cta.label}
            </ButtonLink>
          ))}
        </div>
      </div>
    </Section>
  );
}
