import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";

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
  const inverse = section.theme === "inverse";

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      <ul
        className={cx(
          "mt-10",
          variant === "cards"
            ? "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
            : cx(
                "divide-y border-t",
                inverse ? "divide-paper/15 border-paper/15" : "divide-rule border-rule",
              ),
        )}
      >
        {offices.map((office, index) => (
          <Reveal
            as="li"
            key={office.id}
            delay={revealDelay(index)}
            distance={10}
            className={cx(
              variant === "cards" &&
                cx(
                  "flex h-full flex-col gap-3 rounded-lg border p-6",
                  inverse
                    ? "border-paper/15 bg-ink/15"
                    : "border-rule bg-paper shadow-(--shadow-card)",
                ),
            )}
          >
            <div className={cx("flex flex-col gap-3", variant === "list" && "py-5")}>
              <div className="flex items-baseline gap-2">
                <h3 className={cx("font-medium", inverse ? "text-paper" : "text-ink")}>
                  {office.city}
                </h3>
                <span
                  className={cx("text-code", inverse ? "text-brand-on-band" : "text-brand-deep")}
                >
                  {office.countryCode}
                </span>
                {office.isHeadOffice ? (
                  <span
                    className={cx(
                      "rounded-xs px-1.5 py-0.5 text-label",
                      inverse ? "bg-paper/10 text-paper" : "bg-paper-2 text-ink-2",
                    )}
                  >
                    Head office
                  </span>
                ) : null}
              </div>

              <address
                className={cx(
                  "flex items-start gap-2 text-sm not-italic",
                  inverse ? "text-paper/80" : "text-ink-2",
                )}
              >
                <Icon name="location" size="sm" decorative className="mt-0.5 shrink-0" />
                {office.address}
              </address>

              <ul className="flex flex-col gap-1 text-sm">
                {office.phones.map((phone) => (
                  <li key={phone}>
                    <a
                      href={`tel:${phone.replace(/\s+/g, "")}`}
                      className={cx(
                        "inline-flex items-center gap-2 transition-colors duration-(--dur-fast)",
                        inverse
                          ? "text-paper hover:text-brand-on-band"
                          : "text-ink hover:text-brand-deep",
                      )}
                    >
                      <Icon name="phone" size="sm" decorative />
                      {phone}
                    </a>
                  </li>
                ))}
                {office.email ? (
                  <li>
                    <a
                      href={`mailto:${office.email}`}
                      className={cx(
                        "inline-flex items-center gap-2 transition-colors duration-(--dur-fast)",
                        inverse
                          ? "text-paper hover:text-brand-on-band"
                          : "text-ink hover:text-brand-deep",
                      )}
                    >
                      <Icon name="email" size="sm" decorative />
                      {office.email}
                    </a>
                  </li>
                ) : null}
              </ul>
            </div>
          </Reveal>
        ))}
      </ul>
    </Section>
  );
}
