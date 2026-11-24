import { Heading } from "@/components/ui/Heading";
import { Icon } from "@/icons/Icon";
import { Section } from "@/components/ui/Section";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { officeById } from "@/sections/context";
import type { SectionProps } from "@/sections/render-props";

/**
 * Office location — docs/03 section 3.1 item 19.
 *
 * The map is embedded and visible rather than hidden behind a "Load map"
 * button (D-050). docs/12 section 3 asked for the click-to-load gate to avoid
 * third-party cookies, and that cost is real; but a visitor looking for the
 * office found a blank grey box. The iframe is lazy, so it costs nothing until
 * it scrolls close.
 *
 * The address comes from settings via `officeId`, so the map and the footer
 * cannot disagree about where the company is.
 */
export function MapEmbedSection({ section, ctx, headingId }: SectionProps<"map-embed">) {
  const office = officeById(ctx, section.data.officeId);
  if (!office) return null;

  const embed = `https://www.google.com/maps?q=${encodeURIComponent(office.mapQuery)}&output=embed`;
  const link = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(office.mapQuery)}`;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Heading id={headingId} {...headingProps(section.heading)} />

      <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
        <iframe
          src={embed}
          title={`Map showing ${office.address}`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="w-full rounded-lg border border-rule"
          style={{ height: section.data.height }}
        />

        <div className="flex flex-col justify-between gap-6 rounded-lg border border-rule bg-paper-2 p-6">
          <div className="flex flex-col gap-4">
            <span className="text-label text-ink-3">
              {office.isHeadOffice ? "Head office" : office.city}
            </span>
            <address className="flex items-start gap-2.5 text-ink not-italic">
              <Icon name="location" size="md" decorative className="mt-0.5 shrink-0 text-brand" />
              <span className="leading-relaxed">{office.address}</span>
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
