import { PanelFormLoader } from "@/forms/PanelFormLoader";
import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { IconChip } from "@/components/ui/IconChip";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * Contact panel — docs/03 section 3.1 item 20.
 *
 * Contact routes sit beside the form rather than under it, so someone who
 * would rather phone does not have to scroll past a form to find the number.
 *
 * Each route is a card with an icon chip (D-078), which is how the reference
 * design puts a phone number next to a form: the thing a visitor is looking
 * for should look like something to press, not like a row in a table.
 *
 * The details come from settings, not from this section's data: one phone
 * number, written down once (D-057). The form arrives in Phase 3 and submits
 * for real in Phase 8.
 */
export function ContactPanelSection({ section, ctx, headingId }: SectionProps<"contact-panel">) {
  const { data } = section;
  const { contact, offices } = ctx.settings;
  const withForm = section.variant === "with-form" && data.form !== "none";

  const details = (
    <div className="flex flex-col gap-6">
      <Heading id={headingId} {...headingProps(section.heading)} />

      <dl className="grid gap-3 sm:grid-cols-2">
        <ContactRow
          icon="phone"
          label="Give us a call"
          value={contact.phone}
          href={`tel:${contact.phone.replace(/\s+/g, "")}`}
        />
        <ContactRow
          icon="email"
          label="Send us mail"
          value={contact.email}
          href={`mailto:${contact.email}`}
        />
        {data.showHours ? (
          <ContactRow icon="duration" label="Office hours" value={contact.hours} />
        ) : null}
      </dl>

      {data.showOffices ? (
        <ul className="flex flex-col gap-3 text-sm text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
          {offices.map((office) => (
            <li key={office.id} className="flex items-start gap-2">
              <Icon name="location" size="sm" decorative className="mt-0.5 shrink-0" />
              <span>
                <span className="font-medium text-ink [[data-theme='inverse']_&]:text-paper">
                  {office.city}
                </span>{" "}
                — {office.address}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {data.note ? (
        <p className="text-sm text-ink-3 [[data-theme='inverse']_&]:text-paper/70">{data.note}</p>
      ) : null}
    </div>
  );

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <div
        className={cx(
          "grid gap-12",
          withForm && "lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16",
        )}
      >
        {details}
        {withForm && data.form !== "none" ? <PanelFormLoader kind={data.form} /> : null}
      </div>
    </Section>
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
  // dt and dd sit directly inside this div, which is the only wrapper a <dl>
  // allows. Nesting them deeper fails axe dlitem/definition-list.
  return (
    // Paper, whatever the section around it is — which is why nothing in here
    // uses a theme-dependent colour. A card is its own surface.
    //
    // A grid rather than a flex row with a text column inside it: `dt` and
    // `dd` have to be direct children of this one wrapper, and nesting them a
    // second level deep fails axe's dlitem and definition-list rules. The
    // chip spans both rows instead of owning a column of its own.
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 rounded-lg border border-rule bg-paper p-4">
      <IconChip name={icon} size="sm" tone="onPaper" className="row-span-2" />
      <dt className="text-label text-ink-3">{label}</dt>
      <dd className="truncate font-medium text-ink">
        {href ? (
          <a href={href} className="transition-colors duration-(--dur-fast) hover:text-brand-deep">
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}
