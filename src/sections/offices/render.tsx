import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { CERTIFICATE } from "@/components/site/certificate";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

const CONTACT_LINK = "inline-flex items-center gap-2.5 underline-offset-4 hover:underline";

/**
 * The office list — docs/03 section 3.9 item 3.
 *
 * Offices come from settings; this section only chooses which to show, so an
 * address is written down once and the footer, the map and this list cannot
 * disagree.
 */
export function OfficesSection({ section, ctx, headingId }: SectionProps<"offices">) {
  const { data, variant } = section;
  const offices =
    data.mode === "all"
      ? ctx.settings.offices
      : ctx.settings.offices.filter((office) => data.officeIds.includes(office.id));

  if (offices.length === 0) return null;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <ul
        className={cx(
          "mt-[clamp(1.75rem,4vw,3.25rem)] grid",
          variant === "cards"
            ? cx("gap-[1.375rem]", offices.length % 3 === 0 ? "lg:grid-cols-3" : "md:grid-cols-2")
            : "border-t border-rule [[data-theme='inverse']_&]:border-paper/20",
        )}
      >
        {offices.map((office, index) => (
          <Reveal
            as="li"
            key={office.id}
            delay={revealDelay(index)}
            distance={10}
            className={
              variant === "cards"
                ? CERTIFICATE
                : "border-b border-rule py-6 [[data-theme='inverse']_&]:border-paper/20"
            }
          >
            <h3 className="flex flex-wrap items-baseline gap-x-3 text-h3">
              {office.city}
              <span className="text-base font-normal opacity-75">
                {office.isHeadOffice ? "Head office" : office.countryCode}
              </span>
            </h3>
            <address className="mt-2 max-w-[34rem] text-base not-italic opacity-85">
              {office.address}
            </address>
            <ul className="mt-4 flex flex-col gap-2 font-[650]">
              {office.phones.map((phone) => (
                <li key={phone}>
                  <a href={`tel:${phone.replace(/\s+/g, "")}`} className={CONTACT_LINK}>
                    <Icon name="phone" size="md" decorative />
                    {phone}
                  </a>
                </li>
              ))}
              {office.email ? (
                <li>
                  <a href={`mailto:${office.email}`} className={CONTACT_LINK}>
                    <Icon name="email" size="md" decorative />
                    <span className="wrap-anywhere">{office.email}</span>
                  </a>
                </li>
              ) : null}
            </ul>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
