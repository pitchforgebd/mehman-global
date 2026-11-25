import NextLink from "next/link";
import type { Metadata } from "next";

import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { DataLabel } from "@/components/ui/DataLabel";
import { Icon } from "@/icons/Icon";
import { Logo } from "@/components/site/Logo";

/**
 * The 404 page, as a fully static route — and deliberately outside `(site)`.
 *
 * `notFound()` cannot set a 404 status under Cache Components: the shell is
 * already streaming by the time a page resolves, so the first request to an
 * unknown URL answers 200 and only later ones answer 404
 * (vercel/next.js#98518, #89254). The proxy rewrites unknown paths here with
 * an explicit status instead.
 *
 * That only works if *this* route does not stream either, which is why it does
 * not use the site layout: that layout reads the menus, so it is async, and an
 * async layout produces the same shell and the same wrong status.
 *
 * The visitor keeps the address they typed; this URL is never shown.
 */
export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

const LINKS = [
  { href: "/overseas-recruitment", label: "Overseas recruitment", icon: "deployment" },
  { href: "/assessment-and-testing-services", label: "Assessment and testing", icon: "assessment" },
  { href: "/blog", label: "Insights and news", icon: "demandLetter" },
  { href: "/contact-us", label: "Contact us", icon: "email" },
] as const;

export default function NotFoundRoute() {
  return (
    <main id="main">
      <Container className="flex flex-col items-start gap-8 py-20 md:py-28">
        <NextLink href="/" aria-label="Mehman Global Services — home">
          <Logo showWordmark />
        </NextLink>

        <div className="flex flex-col gap-4">
          <DataLabel>Error 404</DataLabel>
          <h1 className="max-w-[18ch] text-display-lg text-balance">That page is not here</h1>
          <p className="measure text-body-lg text-ink-2">
            The link may be out of date, or the page may have moved. These are the ones people
            usually want.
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
    </main>
  );
}
