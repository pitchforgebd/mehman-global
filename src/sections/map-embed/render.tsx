import type { z } from "zod";

import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Section } from "@/components/ui/Section";
import type { EnvelopeData } from "@/sections/types";
import type { mapEmbedSchema } from "@/sections/schemas";

/**
 * Head office location — docs/03 section 3.1 item 19.
 *
 * The map is embedded and visible, rather than hidden behind a "Load map"
 * button (D-050). docs/12 section 3 asked for the click-to-load gate to avoid
 * third-party cookies, and that cost was real; but the owner's point is
 * stronger — a visitor looking for the office found a blank grey box. The
 * iframe is lazy-loaded, so it costs nothing until it scrolls close.
 *
 * Server-rendered: this used to be a client component purely to hold the
 * "has the visitor clicked yet" state, which no longer exists.
 */
export function MapEmbedSection({
  data,
  envelope,
  headingId,
}: {
  data: z.infer<typeof mapEmbedSchema>;
  envelope: EnvelopeData;
  headingId: string;
}) {
  const embed = `https://www.google.com/maps?q=${encodeURIComponent(data.query)}&output=embed`;
  const link = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(data.query)}`;

  return (
    <Section
      theme={envelope.theme}
      spacing={envelope.spacing}
      labelledBy={headingId}
      {...(envelope.backgroundImage ? { backgroundImage: envelope.backgroundImage } : {})}
    >
      <Heading
        id={headingId}
        {...(envelope.heading?.eyebrow ? { eyebrow: envelope.heading.eyebrow } : {})}
        {...(envelope.heading?.title ? { title: envelope.heading.title } : {})}
        {...(envelope.heading?.subtitle ? { subtitle: envelope.heading.subtitle } : {})}
      />

      <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
        <iframe
          src={embed}
          title={`Map showing ${data.address}`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="w-full rounded-lg border border-rule"
          style={{ height: data.height }}
        />

        <div className="flex flex-col justify-between gap-6 rounded-lg border border-rule bg-paper-2 p-6">
          <div className="flex flex-col gap-4">
            <span className="text-label text-ink-3">Head office</span>
            <address className="flex items-start gap-2.5 text-ink not-italic">
              <Icon name="location" size="md" decorative className="mt-0.5 shrink-0 text-brand" />
              <span className="leading-relaxed">{data.address}</span>
            </address>
          </div>

          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-2 border-b border-brand/40 pb-0.5 text-sm font-medium text-brand-deep transition-colors duration-(--dur-fast) hover:border-brand"
          >
            Open in Google Maps
            <Icon name="arrowRight" size="sm" decorative />
          </a>
        </div>
      </div>
    </Section>
  );
}
