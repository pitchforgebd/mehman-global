import NextLink from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { DataLabel } from "@/components/ui/DataLabel";
import { Icon } from "@/icons/Icon";

/**
 * The body of the 404 page — docs/03 section 1.
 *
 * Shared because the site serves it from two places and the copy must not
 * drift between them (D-092): `/_404`, the static route the proxy rewrites
 * unknown URLs to, and `(site)/not-found.tsx`, which `notFound()` reaches from
 * inside the site tree when a published path turns out not to exist.
 *
 * Real links rather than a search box: this site has eighteen pages, and a
 * visitor who mistyped one of them is better served by being shown the four
 * they probably wanted.
 */
const LINKS = [
  { href: "/overseas-recruitment", label: "Overseas recruitment", icon: "deployment" },
  { href: "/assessment-and-testing-services", label: "Assessment and testing", icon: "assessment" },
  { href: "/blog", label: "Insights and news", icon: "demandLetter" },
  { href: "/contact-us", label: "Contact us", icon: "email" },
] as const;

export function NotFoundBody() {
  return (
    <>
      <div className="flex flex-col gap-4">
        <DataLabel>Error 404</DataLabel>
        <h1 className="max-w-[18ch] text-display-lg text-balance">That page is not here</h1>
        <p className="measure text-body-lg text-ink-2">
          The link may be out of date, or the page may have moved. These are the ones people usually
          want.
        </p>
      </div>

      <ul className="grid w-full gap-3 sm:grid-cols-2 lg:max-w-3xl">
        {LINKS.map((link) => (
          <li key={link.href}>
            <NextLink
              href={link.href}
              className="group/card flex items-center gap-3 rounded-lg border border-rule bg-paper p-4 shadow-(--shadow-card) transition-[border-color] duration-(--dur-fast) hover:border-brand"
            >
              <Icon name={link.icon} size="md" decorative className="text-brand-deep" />
              <span className="font-medium text-ink">{link.label}</span>
              <Icon
                name="arrowRight"
                size="sm"
                decorative
                className="ml-auto text-ink-3 transition-transform duration-(--dur-fast) group-hover/card:translate-x-0.5"
              />
            </NextLink>
          </li>
        ))}
      </ul>

      <ButtonLink href="/" icon="arrowRight">
        Back to the home page
      </ButtonLink>
    </>
  );
}
