import { Carousel } from "@/components/motion/Carousel";
import { Heading } from "@/components/ui/Heading";
import { Reveal } from "@/components/motion/Reveal";
import { Section } from "@/components/ui/Section";
import { envelopeProps, headingProps } from "@/sections/render-props";
import { revealDelay } from "@/lib/reveal-delay";
import type { SectionProps } from "@/sections/render-props";
import type { TestimonialsData } from "@/sections/testimonials/schema";

/**
 * Client feedback — docs/03 section 3.1 item 17.
 *
 * `carousel` shows one quote at a time, set large and rotating (D-053): three
 * short statements side by side get compared rather than read. It reuses the
 * hero's `Carousel` in its light tone, so pause, keyboard and the
 * reduced-motion rule are the ones already tested, and every quote stays in
 * the server HTML.
 *
 * Real `<blockquote>` and `<cite>` so the attribution is structural rather
 * than styling. No Review schema is emitted: docs/08 section A4 notes that
 * marking up self-hosted testimonials as reviews breaks Google's guidelines.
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
        <div className="mt-12">
          <Carousel
            slides={data.items.map((item) => (
              <Quote key={item.name} item={item} size="large" />
            ))}
            tone="default"
            label="Client feedback"
            autoplaySeconds={data.autoplaySeconds}
          />
        </div>
      ) : (
        <ul className="mt-12 grid gap-5 lg:grid-cols-3">
          {data.items.map((item, index) => (
            <Reveal
              as="li"
              key={item.name}
              delay={revealDelay(index)}
              className="flex h-full flex-col rounded-lg border border-rule bg-paper p-6 shadow-(--shadow-card)"
            >
              <Quote item={item} size="small" />
            </Reveal>
          ))}
        </ul>
      )}
    </Section>
  );
}

function Quote({
  item,
  size,
}: {
  item: TestimonialsData["items"][number];
  size: "large" | "small";
}) {
  return (
    <figure className="flex h-full flex-col gap-8">
      <blockquote
        {...(item.lang ? { lang: item.lang } : {})}
        className={
          size === "large"
            ? "measure text-h2 leading-snug text-balance text-ink"
            : "flex-1 text-lg leading-relaxed text-ink"
        }
      >
        {item.quote}
      </blockquote>

      <figcaption className="flex flex-col gap-1 border-l-2 border-brand pl-4">
        <cite className="text-sm font-medium text-ink not-italic">{item.name}</cite>
        <span className="text-label text-ink-3">
          {[item.role, item.company].filter(Boolean).join(" · ")}
        </span>
      </figcaption>
    </figure>
  );
}
