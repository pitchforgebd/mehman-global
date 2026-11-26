import { Heading } from "@/components/ui/Heading";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { TrackCarousel } from "@/components/motion/TrackCarousel";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";
import type { TestimonialsData } from "@/sections/testimonials/schema";

/**
 * Client feedback — docs/03 section 3.1 item 17.
 *
 * `carousel` is **three cards that slide**, which is what the owner asked for
 * (D-073). It was one large rotating quote (D-053), on the reasoning that three
 * statements side by side get compared rather than read — true of three
 * paragraphs, not of three short cards with a name under each.
 *
 * The track scrolls natively with scroll snapping, so every quote is readable
 * and reachable with no JavaScript, and a phone gets real momentum scrolling.
 *
 * Real `<blockquote>` and `<cite>` so the attribution is structural rather than
 * styling. No Review schema is emitted: docs/08 section A4 notes that marking up
 * self-hosted testimonials as reviews breaks Google's guidelines.
 *
 * No avatars. A stock face beside an unverified quote invites the reader to
 * doubt both.
 */
export function TestimonialsSection({ section, headingId }: SectionProps<"testimonials">) {
  const { data, variant } = section;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Reveal>
        <Heading id={headingId} {...headingProps(section.heading)} />
      </Reveal>

      {variant === "carousel" ? (
        <TrackCarousel
          className="mt-12"
          label="Client feedback"
          autoplaySeconds={data.autoplaySeconds}
          items={data.items.map((item) => (
            <Quote key={item.name + item.quote} item={item} />
          ))}
        />
      ) : (
        <ul className="mt-12 grid gap-5 lg:grid-cols-3">
          {data.items.map((item, index) => (
            <Reveal as="li" key={item.name + item.quote} delay={revealDelay(index)}>
              <Quote item={item} />
            </Reveal>
          ))}
        </ul>
      )}
    </Section>
  );
}

/**
 * The card is set like a short letter: the statement, a rule, then the
 * signature block. The quote mark is a real one in the text rather than a
 * decorative glyph behind it.
 */
function Quote({ item }: { item: TestimonialsData["items"][number] }) {
  return (
    <figure className="flex h-full flex-col justify-between gap-6 rounded-lg border border-rule bg-paper p-6 md:p-7">
      <blockquote
        {...(item.lang ? { lang: item.lang } : {})}
        className="text-body-lg text-pretty text-ink"
      >
        {item.quote}
      </blockquote>

      <figcaption className="flex flex-col gap-1 border-t border-rule pt-5">
        <cite className="text-sm font-medium text-ink not-italic">{item.name}</cite>
        <span className="text-label text-ink-3">
          {[item.role, item.company].filter(Boolean).join(" · ")}
        </span>
      </figcaption>
    </figure>
  );
}
