import { ButtonLink } from "@/components/ui/Button";
import { Heading } from "@/components/ui/Heading";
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
      <div
        data-theme="inverse"
        className="grid overflow-hidden rounded-sm bg-brand-band text-paper md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
      >
        <div className="flex flex-col items-start gap-4 p-[clamp(1.75rem,4vw,3.25rem)]">
          <Heading id={headingId} {...headingProps(section.heading)} />
          <address className="text-[1.1rem] not-italic">
            <span className="block text-base text-paper/75">
              {office.isHeadOffice ? "Head office" : office.city}
            </span>
            {office.address}
          </address>
          <ButtonLink
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            size="lg"
            icon="arrowRight"
            className="mt-3"
          >
            Open in Google Maps
          </ButtonLink>
        </div>
        <iframe
          src={embed}
          title={`Map showing ${office.address}`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="block w-full"
          style={{ height: "100%", minHeight: section.data.height }}
        />
      </div>
    </Section>
  );
}
