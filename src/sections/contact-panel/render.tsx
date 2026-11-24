import type { z } from "zod";

import { ConsultationForm } from "@/sections/contact-panel/ConsultationForm";
import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Section } from "@/components/ui/Section";
import type { EnvelopeData } from "@/sections/types";
import type { contactPanelSchema } from "@/sections/schemas";

/**
 * Consultation panel — docs/03 section 3.1 item 20.
 *
 * Contact routes sit beside the form rather than under it, so someone who
 * would rather phone does not have to scroll past a form to find the number.
 */
export function ContactPanelSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof contactPanelSchema>;
  envelope: EnvelopeData;
  headingId: string;
}) {
  return (
    <Section
      theme={envelope.theme}
      spacing={envelope.spacing}
      labelledBy={headingId}
      {...(envelope.backgroundImage ? { backgroundImage: envelope.backgroundImage } : {})}
    >
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-16">
        <div className="flex flex-col gap-6">
          <Heading
            id={headingId}
            {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
            {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
            {...(envelope.heading?.subtitle ? { subtitle: envelope.heading.subtitle } : {})}
          />

          <dl className="flex flex-col divide-y divide-rule border-t border-rule">
            {data.phone ? (
              <ContactRow
                icon="phone"
                label="Phone"
                value={data.phone}
                href={`tel:${data.phone.replace(/\s+/g, "")}`}
              />
            ) : null}
            {data.email ? (
              <ContactRow
                icon="email"
                label="Email"
                value={data.email}
                href={`mailto:${data.email}`}
              />
            ) : null}
            {data.hours ? (
              <ContactRow icon="duration" label="Office hours" value={data.hours} />
            ) : null}
          </dl>
        </div>

        <ConsultationForm />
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
    <div className="py-4">
      <dt className="flex items-center gap-2 text-label text-ink-3">
        <Icon name={icon} size="sm" decorative />
        {label}
      </dt>
      <dd className="mt-1 pl-6 text-ink">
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
