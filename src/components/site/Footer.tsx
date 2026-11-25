import NextLink from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { cacheLife } from "next/cache";

import { Container } from "@/components/ui/Container";
import { DataLabel } from "@/components/ui/DataLabel";
import { Icon } from "@/icons/Icon";
import { Logo } from "@/components/site/Logo";
import type { SiteNav } from "@/components/site/nav-data";
import { popupProps } from "@/lib/popup-props";

/**
 * docs/09 section 5 — inverse, four columns: brand and licence, services, quick
 * links, HQ contact.
 *
 * A server component: no state, no handlers, so none of it ships as JS.
 * `data-theme="inverse"` is what flips the focus ring and the brand colour to
 * the shades that pass contrast on ink.
 */
const socials = [
  { name: "LinkedIn", icon: "linkedin", href: "https://www.linkedin.com/" },
  { name: "Facebook", icon: "facebook", href: "https://www.facebook.com/" },
  { name: "YouTube", icon: "youtube", href: "https://www.youtube.com/" },
] as const;

/**
 * The copyright year is a dynamic read, and under Cache Components an
 * uncached `new Date()` would make every page that renders the footer dynamic.
 * Caching it for a day keeps the whole site prerenderable and the year is never
 * more than a day stale.
 */
// "use cache" requires an async function. This one has nothing to await, which
// is the point: the value is computed once and cached rather than read per
// request. The directive must sit immediately above the function to apply.
// eslint-disable-next-line @typescript-eslint/require-await
async function getCopyrightYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function Footer({ nav }: { nav: SiteNav }) {
  const year = await getCopyrightYear();

  return (
    <footer data-theme="inverse" className="bg-brand-band text-paper">
      <Container className="py-16 md:py-20">
        {/* Hidden by globals.css when the page already ends in its own call to
            action: two dark bands asking the same thing, one after the other,
            is what the owner had removed from the home page. */}
        <div
          data-footer-cta
          className="mb-14 flex flex-col gap-6 border-b border-paper/15 pb-12 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="flex flex-col gap-2">
            <h2 className="max-w-[22ch] text-2xl font-semibold text-balance text-paper">
              Have a requirement to fill?
            </h2>
            <p className="max-w-[50ch] text-sm text-paper/70">
              Send the trades and headcount and a coordinator replies within one working day.
            </p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap gap-3">
            <ButtonLink href="/job-order-form" icon="arrowRight" data-popup="job-order">
              Submit a job demand
            </ButtonLink>
            <ButtonLink href="/contact-us" variant="secondary">
              Contact us
            </ButtonLink>
          </div>
        </div>

        <div className="grid gap-12 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
          <div className="flex flex-col gap-5 lg:col-span-1">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-paper/70">
              A Government of Bangladesh licensed recruiting agency placing skilled and general
              workers with employers across the Gulf and Malaysia.
            </p>
            <ul className="flex items-center gap-2">
              {socials.map((social) => (
                <li key={social.name}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex size-9 items-center justify-center rounded-sm text-paper/70 transition-colors duration-(--dur-fast) hover:bg-paper/10 hover:text-paper"
                  >
                    <Icon name={social.icon} size="md" label={social.name} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {nav.footerColumns.map((column) => (
            <FooterColumn key={column.title} title={column.title} links={column.items} />
          ))}

          <div className="flex flex-col gap-4">
            <DataLabel className="text-paper/70">Head Office</DataLabel>
            <address className="text-sm leading-relaxed text-paper/70 not-italic">
              House 42, Road 11, Banani
              <br />
              Dhaka 1213, Bangladesh
            </address>
            <ul className="flex flex-col gap-2 text-sm">
              <li>
                <a
                  href="tel:+8801700000000"
                  className="flex items-center gap-2 text-paper/70 transition-colors duration-(--dur-fast) hover:text-paper"
                >
                  <Icon name="phone" size="sm" decorative />
                  +880 1700 000000
                </a>
              </li>
              <li>
                <a
                  href="mailto:info@mehmanglobal.com"
                  className="flex items-center gap-2 text-paper/70 transition-colors duration-(--dur-fast) hover:text-paper"
                >
                  <Icon name="email" size="sm" decorative />
                  info@mehmanglobal.com
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-paper/15 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-paper/70">
            &copy; {year} Mehman Global Services. All rights reserved.
          </p>
          <DataLabel className="text-paper/70">
            Govt. Licence RL-2337 &middot; BAIRA Member
          </DataLabel>
        </div>
      </Container>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: Array<{ label: string; href: string | null; popup?: string }>;
}) {
  return (
    <div className="flex flex-col gap-4">
      <DataLabel className="text-paper/70">{title}</DataLabel>
      <ul className="flex flex-col gap-2.5">
        {links.map((link) => (
          <li key={link.label}>
            <NextLink
              href={link.href ?? "/"}
              {...popupProps(link)}
              className="text-sm text-paper/70 transition-colors duration-(--dur-fast) hover:text-paper"
            >
              {link.label}
            </NextLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
