import NextLink from "next/link";

import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { getCopyrightYear } from "@/lib/copyright-year";
import { Icon } from "@/icons/Icon";
import { Logo } from "@/components/site/Logo";
import type { PublicSettings } from "@/content/contract";
import type { SiteNav } from "@/components/site/nav-data";
import { popupProps } from "@/lib/popup-props";
import { telHref } from "@/lib/url";

/**
 * docs/09 section 5, D-166 — a green call to action, then the petrol footer:
 * the company beside four link columns, the head office row, the legal row.
 *
 * The address, phone and hours come from settings (D-057): a phone number
 * written down twice is one that gets changed once. A server component, so
 * none of it ships as JS.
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
    <footer data-theme="inverse" className="bg-footer text-paper/80">
      {/* Hidden by globals.css when the page already ends in its own call to
          action: two bands asking the same thing, one after the other. */}
      <div
        data-footer-cta
        data-surface="green"
        className="bg-brand py-[clamp(2.375rem,5vw,3.75rem)] text-paper"
      >
        <Container className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
          <div className="flex max-w-[44rem] flex-col gap-2.5">
            <h2 className="text-h2 text-balance">{settings.footer.ctaTitle}</h2>
            <p className="text-[1.08rem]">{settings.footer.ctaDescription}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/job-order-form" size="lg" icon="arrowRight" data-popup="job-order">
              Submit a job demand
            </ButtonLink>
            <ButtonLink
              href="/contact-us"
              size="lg"
              variant="secondary"
              className="[[data-theme='inverse']_&]:border-paper"
            >
              Contact us
            </ButtonLink>
          </div>
        </Container>
      </div>

      <Container className="pt-[clamp(3rem,6vw,4.75rem)] pb-7">
        <div className="grid grid-cols-2 gap-x-7 gap-y-9 lg:grid-cols-[minmax(0,1.7fr)_repeat(4,minmax(0,1fr))]">
          <div className="col-span-2 flex flex-col items-start gap-[1.125rem] lg:col-span-1">
            <Logo
              size="lg"
              logoSrc={logoSrc}
              scale={settings.branding.logoScale}
              siteName={settings.siteName}
              licenceNumber={settings.licenceNumber}
            />

            <p className="max-w-[24rem] text-base">
              {settings.siteName} recruits, trade-tests and documents workers in Bangladesh and
              mobilises them to employers across the Gulf and Malaysia.
            </p>

            {settings.social.length > 0 ? (
              <ul className="flex flex-wrap items-center gap-2">
                {settings.social.map((social) => (
                  <li key={social.network}>
                    <a
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex size-11 items-center justify-center rounded-sm border border-paper/25 transition-colors duration-(--dur-fast) hover:bg-paper/10 hover:text-paper"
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
            ) : null}

            {/* The PDF chosen under Settings > Header & footer, opened in a new
                tab for reading in the browser's own viewer (D-174). */}
            {companyProfileHref ? (
              <ButtonLink
                href={companyProfileHref}
                newTab
                variant="secondary"
                icon="pdf"
                iconPosition="start"
                prefetch={false}
                aria-label="Company profile (PDF, opens in a new tab)"
                className="[[data-theme='inverse']_&]:border-paper"
              >
                Company profile
              </ButtonLink>
            ) : null}
          </div>

          {nav.footerColumns.map((column) => (
            <FooterColumn key={column.title} title={column.title} links={column.items} />
          ))}
        </div>

        {head ? (
          <dl className="mt-11 grid grid-cols-1 gap-x-8 gap-y-5 border-y border-paper/15 py-[1.625rem] min-[421px]:grid-cols-2 lg:grid-cols-[2.2fr_1fr_1.2fr_1.2fr]">
            <div className="min-[421px]:col-span-2 lg:col-span-1">
              <dt className="text-[0.93rem] text-paper/70">Head office</dt>
              <dd className="text-base font-[550] text-paper">
                <address className="not-italic">{head.address}</address>
              </dd>
            </div>
            <ContactRow label="Phone" value={phone} href={telHref(phone)} />
            <ContactRow label="Email" value={email} href={`mailto:${email}`} />
            <ContactRow label="Office hours" value={settings.contact.hours} />
          </dl>
        ) : null}

        <div className="flex flex-wrap gap-x-[1.625rem] gap-y-2.5 pt-[1.375rem] text-[0.94rem]">
          <p className="mr-auto">
            &copy; {year} {settings.legalName} &middot; All rights reserved
          </p>
          <ul className="flex flex-wrap gap-x-[1.625rem] gap-y-2.5">
            {nav.legal.map((item) => (
              <li key={item.label}>
                <NextLink
                  href={item.href ?? "/"}
                  className="underline underline-offset-4 hover:text-paper"
                >
                  {item.label}
                </NextLink>
              </li>
            ))}
            {settings.associations.length ? (
              <li>{settings.associations.join(" · ")} member</li>
            ) : null}
          </ul>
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
    <div>
      <h2 className="mb-3.5 text-[1.03rem] font-[650] text-paper">{title}</h2>
      <ul>
        {links.map((link) => (
          <li key={link.label}>
            <NextLink
              href={link.href ?? "/"}
              {...popupProps(link)}
              className="block py-[0.3125rem] text-base leading-[1.35] underline-offset-4 transition-colors duration-(--dur-fast) hover:text-paper hover:underline"
            >
              {link.label}
            </NextLink>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ContactRow({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div>
      <dt className="text-[0.93rem] text-paper/70">{label}</dt>
      <dd className="text-base font-[550] wrap-anywhere text-paper">
        {href ? (
          <a href={href} className="underline-offset-4 hover:underline">
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}
