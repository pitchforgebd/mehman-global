import NextLink from "next/link";

import { Heading } from "@/components/ui/Heading";
import { LogoFrame } from "@/components/site/MediaFrame";
import { Marquee } from "@/components/motion/Marquee";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { resolveLink, type LinkIndex } from "@/sections/link";
import type { LogoWallData } from "@/sections/logo-wall/schema";
import type { SectionProps } from "@/sections/render-props";

/**
 * Partner, parent and sister-concern marks — docs/03 section 3.1 items 14-16.
 *
 * Three variants because the three uses are genuinely different: a long
 * partner list scrolls, a small set sits in a grid, and a single parent mark
 * stands alone. The marquee is CSS keyframes and pauses on hover and focus
 * (docs/12 section 3).
 */
export function LogoWallSection({ section, ctx, headingId }: SectionProps<"logo-wall">) {
  const { data, variant } = section;

  // `dashboard` reads the Clients screen. A client's website becomes an
  // external link; one without a website is a plain tile. While the screen is
  // still empty the typed logos are shown, so a site that has not added its
  // first client yet is not left with a heading and nothing under it.
  const fromScreen = data.source === "dashboard" && ctx.managed.clients.length > 0;
  const logos: LogoWallData["logos"] = fromScreen
    ? ctx.managed.clients.map((client) => ({
        name: client.name,
        ...(client.src ? { src: client.src } : {}),
        ...(client.websiteUrl
          ? {
              link: {
                kind: "url" as const,
                href: client.websiteUrl,
                newTab: true,
                label: client.name,
                style: "link" as const,
              },
            }
          : {}),
      }))
    : data.logos;

  if (logos.length === 0) return null;

  // A marquee needs enough logos to fill the row twice over; with a handful it
  // is one logo sliding past again and again (the live home page with its
  // first client). Below that it lays the same tiles out as a still row.
  const scrolls = logos.length >= MARQUEE_MIN;

  const body =
    variant === "marquee" && !scrolls ? (
      <ul className="mt-10 flex flex-wrap items-center gap-6">
        {logos.map((logo) => (
          <li key={logo.name}>
            <LogoItem logo={logo} index={ctx.linkIndex} className="h-24 w-48" />
          </li>
        ))}
      </ul>
    ) : variant === "marquee" ? (
      <Marquee className="mt-10" speedSeconds={60}>
        {logos.map((logo) => (
          <LogoItem
            key={logo.name}
            logo={logo}
            index={ctx.linkIndex}
            className="h-24 w-48 shrink-0"
          />
        ))}
      </Marquee>
    ) : variant === "single" ? (
      <div className="mt-10 max-w-xs">
        {logos[0] ? <LogoItem logo={logos[0]} index={ctx.linkIndex} /> : null}
      </div>
    ) : (
      <ul className="mt-10 grid grid-cols-2 gap-px sm:grid-cols-3 lg:grid-cols-4">
        {logos.map((logo) => (
          <li key={logo.name}>
            <LogoItem logo={logo} index={ctx.linkIndex} />
          </li>
        ))}
      </ul>
    );

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      {body}

      {data.note ? <p className="mt-6 text-sm text-ink-3">{data.note}</p> : null}
    </Section>
  );
}

/** The fewest logos that read as a moving band rather than one logo repeating. */
const MARQUEE_MIN = 6;

function LogoItem({
  logo,
  index,
  className,
}: {
  logo: LogoWallData["logos"][number];
  index: LinkIndex;
  className?: string;
}) {
  const frame = <LogoFrame name={logo.name} src={logo.src} className={className} />;
  if (!logo.link) return frame;

  const resolved = resolveLink(logo.link, index);
  return (
    <NextLink
      href={resolved.href}
      {...(resolved.target ? { target: resolved.target } : {})}
      {...(resolved.rel ? { rel: resolved.rel } : {})}
      {...(resolved.popup ? { "data-popup": resolved.popup } : {})}
      className="block transition-colors duration-(--dur-fast) hover:border-brand"
    >
      {frame}
    </NextLink>
  );
}
