import NextLink from "next/link";
import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { LogoFrame } from "@/components/site/MediaFrame";
import { Marquee } from "@/components/motion/Marquee";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import type { EnvelopeData } from "@/sections/types";
import type { logoWallSchema } from "@/sections/schemas";

/**
 * Partner, parent and sister-concern logos — docs/03 section 3.1 items 14 to 16.
 *
 * Three variants because the three uses are genuinely different: a long
 * partner list scrolls, a small set sits in a grid, and a single parent mark
 * stands alone. The marquee is CSS keyframes and pauses on hover and focus
 * (docs/12 section 3).
 */
export function LogoWallSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof logoWallSchema>;
  envelope: EnvelopeData;
  headingId: string;
}) {
  const body =
    data.variant === "marquee" ? (
      <Marquee className="mt-10" speedSeconds={60}>
        {data.logos.map((logo) => (
          <LogoFrame
            key={logo.name}
            name={logo.name}
            src={logo.src}
            className="h-24 w-48 shrink-0"
          />
        ))}
      </Marquee>
    ) : data.variant === "single" ? (
      <div className="mt-10 max-w-xs">
        <LogoItem logo={data.logos[0]} />
      </div>
    ) : (
      <ul className="mt-10 grid grid-cols-2 gap-px sm:grid-cols-3 lg:grid-cols-4">
        {data.logos.map((logo) => (
          <li key={logo.name}>
            <LogoItem logo={logo} />
          </li>
        ))}
      </ul>
    );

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

      {body}

      {data.note ? <p className="mt-6 text-sm text-ink-3">{data.note}</p> : null}
    </Section>
  );
}

function LogoItem({
  logo,
}: {
  logo: { name: string; src?: string | undefined; href?: string | undefined } | undefined;
}) {
  if (!logo) return null;

  const frame = <LogoFrame name={logo.name} src={logo.src} />;

  return logo.href ? (
    <NextLink
      href={logo.href}
      className="block transition-colors duration-(--dur-fast) hover:border-brand"
    >
      {frame}
    </NextLink>
  ) : (
    frame
  );
}
