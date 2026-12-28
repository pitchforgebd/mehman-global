import { ContactRows } from "@/components/site/ContactRows";
import { Heading } from "@/components/ui/Heading";
import { PanelFormLoader } from "@/forms/PanelFormLoader";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { contactOf } from "@/sections/context";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * Contact panel — docs/03 section 3.1 item 20, D-167.
 *
 * Contact routes sit beside the form rather than under it, so someone who
 * would rather phone does not have to scroll past a form to find the number.
 */
export function ContactPanelSection({ section, ctx, headingId }: SectionProps<"contact-panel">) {
  const { data } = section;
  const { contact, offices } = ctx.settings;
  const form = section.variant === "with-form" && data.form !== "none" ? data.form : null;

  const heading = <Heading id={headingId} {...headingProps(section.heading)} />;
  const details = (
    <>
      <ContactRows contact={contact} showHours={data.showHours} />
      {data.showOffices ? (
        <ul className="flex flex-col gap-3 text-base text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
          {offices.map((office) => (
            <li key={office.id}>
              <span className="font-[650] text-ink [[data-theme='inverse']_&]:text-paper">
                {office.city}
              </span>
              , {office.address}
            </li>
          ))}
        </ul>
      ) : null}
      {data.note ? (
        <p className="text-[0.95rem] text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
          {data.note}
        </p>
      ) : null}
    </>
  );

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <div
        className={cx(
          "grid items-start gap-[clamp(2rem,5vw,4.5rem)]",
          form
            ? "lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
            : "lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]",
        )}
      >
        {form ? (
          <>
            <div className="flex flex-col gap-[1.875rem]">
              {heading}
              {details}
            </div>
            <PanelFormLoader kind={form} contact={contactOf(ctx)} />
          </>
        ) : (
          <>
            {heading}
            <div className="flex flex-col gap-6">{details}</div>
          </>
        )}
      </div>
    </Section>
  );
}
