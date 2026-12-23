import NextLink from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { getCopyrightYear } from "@/lib/copyright-year";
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
const SOCIAL_NAME: Record<string, string> = {
  facebook: "Facebook",
  linkedin: "LinkedIn",
  instagram: "Instagram",
  youtube: "YouTube",
  whatsapp: "WhatsApp",
  x: "X",
};

export async function Footer({
  nav,
  settings,
  logoSrc,
  companyProfileHref,
}: {
  nav: SiteNav;
  settings: PublicSettings;
  logoSrc?: string | undefined;
  companyProfileHref?: string | undefined;
}) {
  const year = await getCopyrightYear();
  const head = settings.offices.find((office) => office.isHeadOffice) ?? settings.offices[0];
  const phone = head?.phones[0] ?? settings.contact.phone;
  const email = head?.email ?? settings.contact.email;

  return (
    <footer data-theme="inverse" className="bg-brand-band pb-20 text-paper lg:pb-0">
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
              {settings.footer.ctaTitle}
            </h2>
            <p className="max-w-[52ch] text-paper/75">{settings.footer.ctaDescription}</p>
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
            <Logo
              size="lg"
              logoSrc={logoSrc}
              scale={settings.branding.logoScale}
              siteName={settings.siteName}
              licenceNumber={settings.licenceNumber}
            />

            <p className="max-w-xs leading-relaxed text-paper/75">
              {settings.siteName} recruits, trade-tests and documents workers in Bangladesh and
              mobilises them to employers across the Gulf and Malaysia.
            </p>

            <ul className="flex items-center gap-2">
              {settings.social.map((social) => (
                <li key={social.network}>
                  <a
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex size-10 items-center justify-center rounded-sm border border-paper/20 text-paper/75 transition-colors duration-(--dur-fast) hover:border-paper/50 hover:bg-paper/10 hover:text-paper"
                  >
                    <Icon
                      name={social.network}
                      size="md"
                      label={SOCIAL_NAME[social.network] ?? social.network}
                    />
                  </a>
                </li>
              ))}
            </ul>

            {companyProfileHref ? (
              <a
                href={companyProfileHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm text-paper/75 underline-offset-4 transition-colors duration-(--dur-fast) hover:text-paper hover:underline"
              >
                <Icon name="pdf" size="sm" decorative />
                Download our company profile
              </a>
            ) : null}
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
