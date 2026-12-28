import NextLink from "next/link";

import { MediaImage } from "@/components/site/MediaImage";
import { Reveal } from "@/components/motion/Reveal";
import { Icon } from "@/icons/Icon";
import { countryCopy } from "@/content/module-copy";
import { flagFor } from "@/lib/flags";
import { revealDelay } from "@/lib/reveal-delay";

/**
 * Flag cards under "Where we deploy": a flag, the name, and nothing else.
 *
 * A card opens the CV form with its country chosen (`PopupHost` reads the data
 * attributes). The rest of the countries sit in a `<details>`, so the button
 * works before the script loads and says for itself whether it is open.
 */
export type CountryCard = {
  readonly name: string;
  readonly isoCode?: string | undefined;
  /** A picture used in place of the built-in flag. */
  readonly image?: string | undefined;
  readonly cities?: string | undefined;
  readonly work?: string | undefined;
};

const GRID = "grid grid-cols-2 gap-x-3 gap-y-[1.625rem] sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-6";

export function CountryGrid({
  active,
  more = [],
  formHref,
}: {
  active: readonly CountryCard[];
  more?: readonly CountryCard[];
  formHref: string;
}) {
  return (
    <>
      <ul className={GRID}>
        {active.map((country, index) => (
          <Reveal as="li" key={country.name} delay={revealDelay(index)}>
            <Card country={country} href={formHref} />
          </Reveal>
        ))}
      </ul>
      {more.length > 0 ? (
        <details className="group/more mt-8">
          <summary className="mx-auto flex min-h-[3.25rem] w-fit cursor-pointer list-none items-center gap-2 rounded-sm border-2 border-current px-6 font-semibold [&::-webkit-details-marker]:hidden">
            {countryCopy.viewAll(active.length + more.length)}
            <Icon
              name="caretDown"
              size="sm"
              decorative
              className="transition-transform duration-(--dur-fast) group-open/more:rotate-180"
            />
          </summary>
          <h3 className="mt-10 text-h3">{countryCopy.moreTitle}</h3>
          <p className="mt-2 mb-6 text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
            {countryCopy.moreText}
          </p>
          <ul className={GRID}>
            {more.map((country) => (
              <li key={country.name}>
                <Card country={country} href={formHref} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );
}

function Card({ country, href }: { country: CountryCard; href: string }) {
  const flag = country.image ? null : flagFor(country.name, country.isoCode);
  return (
    <NextLink
      href={href}
      data-popup="cv"
      data-country={country.name}
      {...(country.cities ? { "data-cities": country.cities } : {})}
      {...(country.work ? { "data-work": country.work } : {})}
      className="flex h-full flex-col overflow-hidden rounded-lg bg-paper text-center text-[1.05rem] leading-tight font-[650] text-ink shadow-(--shadow-lift) transition-[transform,box-shadow] duration-(--dur-base) hover:-translate-y-1 hover:shadow-[0_0_0_3px_var(--color-sun)]"
    >
      {flag ? (
        // eslint-disable-next-line @next/next/no-img-element -- a small static SVG
        <img
          src={flag}
          alt=""
          width={640}
          height={480}
          loading="lazy"
          className="aspect-4/3 w-full border-b border-rule object-cover"
        />
      ) : country.image ? (
        <span className="aspect-4/3 border-b border-rule">
          <MediaImage media={country.image} alt="" sizes="(min-width: 1024px) 13rem, 50vw" />
        </span>
      ) : null}
      <span className="grid min-h-[3.875rem] flex-1 place-items-center px-2 py-3">
        {country.name}
      </span>
    </NextLink>
  );
}
