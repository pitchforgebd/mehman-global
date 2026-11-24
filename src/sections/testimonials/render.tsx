import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import type { EnvelopeData } from "@/sections/types";
import type { testimonialsSchema } from "@/sections/schemas";

/**
 * Client feedback — docs/03 section 3.1 item 17.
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

      <ul className="mt-12 grid gap-5 lg:grid-cols-3">
        {data.items.map((item, index) => (
          <li
            key={item.name}
            data-reveal
            style={{ animationDelay: `${Math.min(index, 5) * 40}ms` }}
            className="flex flex-col rounded-lg border border-rule bg-paper p-6 shadow-(--shadow-card)"
          >
            <blockquote className="flex-1 text-lg leading-relaxed text-ink">
              {item.quote}
            </blockquote>
            <footer className="mt-6 border-t border-rule pt-4">
              <cite className="block text-sm font-medium text-ink not-italic">{item.name}</cite>
              <span className="mt-1 block text-label text-ink-3">
                {[item.role, item.company].filter(Boolean).join(" · ")}
              </span>
            </footer>
          </li>
        ))}
      </ul>
    </Section>
  );
}
