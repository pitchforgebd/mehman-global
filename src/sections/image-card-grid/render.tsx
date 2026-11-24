import NextLink from "next/link";
import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { MediaFrame } from "@/components/site/MediaFrame";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { revealDelay } from "@/lib/reveal-delay";
import type { EnvelopeData } from "@/sections/types";
import type { imageCardGridSchema } from "@/sections/schemas";

/**
 * Cards with a photograph — docs/03 section 3.1 items 5, 6 and 11.
 *
 * The image sits at the top at a fixed ratio so a row of cards keeps one
 * baseline whatever the caption length. Until the client's photographs arrive,
 * each frame names the shot it needs.
 */
const COLUMN_CLASS = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
} as const;

export function ImageCardGridSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof imageCardGridSchema>;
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

      <ul className={`mt-12 grid gap-5 ${COLUMN_CLASS[data.columns]}`}>
        {data.cards.map((card, index) => (
          <Reveal as="li" key={card.href + card.title} delay={revealDelay(index)}>
            <NextLink
              href={card.href}
              className="group/card flex h-full flex-col overflow-hidden rounded-lg border border-rule bg-paper shadow-(--shadow-card) transition-[border-color,box-shadow,transform] duration-(--dur-fast) hover:-translate-y-0.5 hover:border-brand hover:shadow-(--shadow-card-hover)"
            >
              {/* The tag sits on the image, not above the title: a card without
                  one would otherwise push its heading off the shared baseline. */}
              <div className="relative">
                <MediaFrame
                  brief={card.media.brief}
                  ratio={card.media.ratio}
                  {...(card.media.src ? { src: card.media.src, alt: card.media.alt ?? "" } : {})}
                  className="rounded-none border-0 border-b"
                />
                {card.tag ? (
                  <span className="absolute top-3 left-3 rounded-xs bg-brand-band px-2 py-1 text-code text-paper">
                    {card.tag}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-1 flex-col gap-2 p-5">
                <h3 className="text-h3 text-ink">{card.title}</h3>
                <p className="text-sm text-ink-2">{card.text}</p>
                <span className="mt-auto flex items-center gap-1.5 pt-4 text-sm font-medium text-brand-deep">
                  Learn more
                  <Icon
                    name="arrowRight"
                    size="sm"
                    decorative
                    className="transition-transform duration-(--dur-fast) group-hover/card:translate-x-0.5"
                  />
                </span>
              </div>
            </NextLink>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
