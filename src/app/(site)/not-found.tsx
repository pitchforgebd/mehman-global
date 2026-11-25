import NextLink from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DataLabel } from "@/components/ui/DataLabel";
import { Icon } from "@/icons/Icon";

/**
 * 404 — docs/03 section 1.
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

export default function NotFound() {
  return (
    <Container className="flex flex-col items-start gap-8 py-24 md:py-32">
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
              className="group/card flex items-center gap-3 rounded-lg border border-rule bg-paper p-4 shadow-(--shadow-card) transition-[border-color,transform] duration-(--dur-fast) hover:-translate-y-0.5 hover:border-brand"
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
    </Container>
  );
}
