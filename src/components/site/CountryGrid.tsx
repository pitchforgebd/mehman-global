import NextLink from "next/link";

import { MediaImage } from "@/components/site/MediaImage";
import { TwoRows } from "@/components/motion/Marquee";
import { Reveal } from "@/components/motion/Reveal";
import { flagFor } from "@/lib/flags";
import { revealDelay } from "@/lib/reveal-delay";

/**
 * Flag cards: a flag, the name, and nothing else (D-167). A card leads to the
 * country's own page (D-170); one typed into a section has no page and is a
 * plain card.
 */
export type CountryCard = {
  readonly name: string;
  readonly isoCode?: string | undefined;
  /** A picture used in place of the built-in flag. */
  readonly flag?: string | undefined;
  readonly href?: string | undefined;
};

export function CountryGrid({ countries }: { countries: readonly CountryCard[] }) {
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-[1.625rem] sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-6">
      {countries.map((country, index) => (
        <Reveal as="li" key={country.name} delay={revealDelay(index)}>
          <Card country={country} />
        </Reveal>
      ))}
    </ul>
  );
}

/** Every country, moving past in two rows; pointing at them stops both (D-177). */
export function CountryRows({ countries }: { countries: readonly CountryCard[] }) {
  return (
    <TwoRows
      items={countries}
      secondsPerCard={5}
      card={(country, copy, key) => (
        <div key={key} className="w-36 shrink-0 sm:w-[11.5rem]">
          <Card country={country} copy={copy} />
        </div>
      )}
    />
  );
}

const CARD =
  "flex h-full flex-col overflow-hidden rounded-lg bg-paper text-center text-[1.05rem] leading-tight font-[650] text-ink shadow-(--shadow-lift)";

function Card({ country, copy = false }: { country: CountryCard; copy?: boolean }) {
  const inside = (
    <>
      <CountryFlag country={country} className="aspect-4/3 border-b border-rule" />
      <span className="grid min-h-[3.875rem] flex-1 place-items-center px-2 py-3">
        {country.name}
      </span>
    </>
  );
  if (!country.href) return <div className={CARD}>{inside}</div>;
  return (
    <NextLink
      href={country.href}
      {...(copy ? { tabIndex: -1, prefetch: false } : {})}
      className={`${CARD} transition-[transform,box-shadow] duration-(--dur-base) hover:-translate-y-1 hover:shadow-[0_0_0_3px_var(--color-sun)]`}
    >
      {inside}
    </NextLink>
  );
}

/** Decorative wherever it is used: the name is always beside it. */
export function CountryFlag({
  country,
  className,
}: {
  country: Pick<CountryCard, "name" | "isoCode" | "flag">;
  className: string;
}) {
  if (country.flag)
    return (
      <span className={`block overflow-hidden ${className}`}>
        <MediaImage media={country.flag} alt="" sizes="(min-width: 1024px) 13rem, 50vw" />
      </span>
    );
  const src = flagFor(country.name, country.isoCode);
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- a small static SVG
    <img
      src={src}
      alt=""
      width={640}
      height={480}
      loading="lazy"
      className={`w-full object-cover ${className}`}
    />
  ) : null;
}
