import NextLink from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { cacheLife } from "next/cache";

import { Container } from "@/components/ui/Container";
import { Icon } from "@/icons/Icon";
import { Logo } from "@/components/site/Logo";
import type { PublicSettings } from "@/content/contract";
import type { SiteNav } from "@/components/site/nav-data";
import { popupProps } from "@/lib/popup-props";

/**
 * docs/09 section 5 — inverse, the identity block beside the link columns.
 *
 * Rebuilt in Phase 3.5 (D-074). It was four equal columns of 13px links at 70%
 * opacity with a contact block hand-written into it, which gave a visitor
 * nothing to look at first and repeated an address that lives in settings.
 * What changed:
 *
 *  - **One block leads.** The company, what it is licensed to do and where it
 *    is, in a column twice the width of a link column. The licence number is
 *    set as the stamp it is, which is the signature detail of the design.
 *  - **The address comes from settings** (D-057). A phone number written down
 *    twice is a phone number that gets changed once.
 *  - **The legal links are in it.** Privacy and terms were reachable only from
 *    a consent line inside a form, which is not where anyone looks for them.
 *  - Links sit at `paper/75` rather than `paper/70`. The floor measured in
 *    D-039 is a floor, not a target.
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

export async function Footer({ nav, settings }: { nav: SiteNav; settings: PublicSettings }) {
  const year = await getCopyrightYear();
  const head = settings.offices.find((office) => office.isHeadOffice) ?? settings.offices[0];
  const phone = head?.phones[0] ?? settings.contact.phone;
  const email = head?.email ?? settings.contact.email;

  return (
    <footer data-theme="inverse" className="bg-brand-band text-paper">
      <Container>
        {/* Hidden by globals.css when the page already ends in its own call to
            action: two dark bands asking the same thing, one after the other,
            is what the owner had removed from the home page. */}
        <div
          data-footer-cta
          className="flex flex-col gap-6 border-b border-paper/15 py-14 lg:flex-row lg:items-center lg:justify-between lg:py-16"
        >
          <div className="flex flex-col gap-2">
            <h2 className="max-w-[24ch] text-h2 text-balance text-paper">
              Have a requirement to fill?
            </h2>
            <p className="max-w-[52ch] text-paper/75">
              Send the trades and headcount and a coordinator replies within one working day.
            </p>
          </div>
          <div className="flex flex-shrink-0 flex-col gap-3 sm:flex-row">
            <ButtonLink href="/job-order-form" icon="arrowRight" data-popup="job-order">
              Submit a job demand
            </ButtonLink>
            <ButtonLink href="/contact-us" variant="secondary">
              Contact us
            </ButtonLink>
          </div>
        </div>

        <div className="grid gap-x-8 gap-y-14 py-14 lg:grid-cols-12 lg:py-16">
          {/* The identity block. Twice the width of a link column, because it
              is what a visitor reads first and the rest is navigation. */}
          <div className="flex flex-col gap-5 lg:col-span-4">
            <Logo />

            <p className="max-w-xs leading-relaxed text-paper/75">
              {settings.siteName} recruits, trade-tests and documents workers in Bangladesh and
              mobilises them to employers across the Gulf and Malaysia.
            </p>

            <ul className="flex items-center gap-2">
              {socials.map((social) => (
                <li key={social.name}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex size-10 items-center justify-center rounded-sm border border-paper/20 text-paper/75 transition-colors duration-(--dur-fast) hover:border-paper/50 hover:bg-paper/10 hover:text-paper"
                  >
                    <Icon name={social.icon} size="md" label={social.name} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-4">
            {nav.footerColumns.map((column) => (
              <FooterColumn key={column.title} title={column.title} links={column.items} />
            ))}
          </div>
        </div>

        {head ? (
          <div className="grid gap-x-8 gap-y-10 border-t border-paper/15 py-10 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <FooterHeading>Head office</FooterHeading>
              <address className="mt-4 max-w-xs leading-relaxed text-paper/75 not-italic">
                {head.address}
              </address>
            </div>

            <dl className="grid gap-6 sm:grid-cols-3 lg:col-span-8">
              <ContactRow
                icon="phone"
                label="Phone"
                value={phone}
                href={`tel:${phone.replace(/[^+\d]/g, "")}`}
              />
              <ContactRow icon="email" label="Email" value={email} href={`mailto:${email}`} />
              <ContactRow icon="duration" label="Office hours" value={settings.contact.hours} />
            </dl>
          </div>
        ) : null}

        <div className="flex flex-col gap-4 border-t border-paper/15 py-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-paper/75">
            &copy; {year} {settings.legalName} &middot; All rights reserved
          </p>

          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {nav.legal.map((item) => (
              <li key={item.label}>
                <NextLink
                  href={item.href ?? "/"}
                  className="text-sm text-paper/75 underline-offset-4 transition-colors duration-(--dur-fast) hover:text-paper hover:underline"
                >
                  {item.label}
                </NextLink>
              </li>
            ))}
            <li className="text-label text-paper/75">{settings.associations.join(" · ")} member</li>
          </ul>
        </div>
      </Container>
    </footer>
  );
}

/** Column titles read as headings because they are brighter, not bigger. */
function FooterHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="text-sm font-medium text-paper">{children}</h2>;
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
      <FooterHeading>{title}</FooterHeading>
      <ul className="flex flex-col gap-3">
        {links.map((link) => (
          <li key={link.label}>
            <NextLink
              href={link.href ?? "/"}
              {...popupProps(link)}
              className="text-sm text-paper/75 underline-offset-4 transition-colors duration-(--dur-fast) hover:text-paper hover:underline"
            >
              {link.label}
            </NextLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ContactRow({
  icon,
  label,
  value,
  href,
}: {
  icon: "phone" | "email" | "duration";
  label: string;
  value: string;
  href?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-label text-paper/60">{label}</dt>
      <dd className="flex items-center gap-2 text-paper/75">
        <Icon name={icon} size="sm" decorative />
        {href ? (
          <a
            href={href}
            className="underline-offset-4 transition-colors duration-(--dur-fast) hover:text-paper hover:underline"
          >
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}
