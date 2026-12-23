import { Container } from "@/components/ui/Container";
import { CountUp } from "@/components/motion/CountUp";
import { DataBadge } from "@/components/ui/Badge";
import { GrowRule } from "@/components/motion/GrowRule";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * The manifest strip — docs/09 section 5, rebuilt in D-051 and restyled in
 * D-080.
 *
 * `band` is the owner's reference design: white cards that **straddle the foot
 * of the hero**, half on the photograph and half on the paper below. It is the
 * strongest device in the references, and it is built with a negative margin
 * on a grid that sits in the light section below — not with absolute
 * positioning against a hero height this component does not own.
 *
 * Below `lg` the cards simply sit under the hero. Two cards half-overlapping a
 * phone-height hero would cover the slide copy, and the carousel's own
 * controls live along that edge.
 *
 * `strip` is the quieter hairline version for an interior page, and `cards`
 * boxes each figure without the overlap.
 *
 * The numbers are rendered server-side (docs/08 section A1). `CountUp` only
 * animates a figure that is already in the HTML — the reference site's
 * counters rendered "0+" to crawlers, which docs/00 section 6 tells us not to
 * repeat. An unconfirmed figure is marked on screen: these are material claims
 * for a licensed agency and must not be mistaken for verified data.
 */
export function StatsSection({ section }: SectionProps<"stats">) {
  const { data, variant } = section;
  const overlap = variant === "band";
  const columns = data.items.length >= 4 ? "md:grid-cols-4" : "md:grid-cols-3";

  const figures = (
    <dl
      className={cx(
        "grid grid-cols-2 gap-4",
        columns,
        // The overlap. The hero's own foot padding leaves room for it, and the
        // section's top padding below is what the cards drop into.
        overlap && "lg:-mt-32",
        !overlap && variant === "strip" && "gap-x-6 gap-y-10 py-10",
      )}
    >
      {data.items.map((item, index) => (
        /* dt and dd sit directly inside this one div, which is what `dl`
           allows — an extra wrapper breaks the dlitem role (axe caught
           exactly that in the contact panel). */
        <div
          key={item.label}
          className={cx(
            "flex flex-col-reverse",
            variant !== "strip" &&
              "rounded-lg border border-rule bg-paper p-5 shadow-(--shadow-card) md:p-6",
          )}
        >
          <dt className="mt-3 flex flex-wrap items-center gap-2 text-label text-ink-3">
            {item.label}
            {item.unconfirmed ? (
              <span
                title="Placeholder — awaiting confirmed figures from the client"
                className="rounded-xs border border-warning/40 px-1.5 py-0.5 text-[10px] tracking-[0.06em] text-warning"
              >
                to confirm
              </span>
            ) : null}
            {/* The editor has always offered a note per figure; it was never
                printed (D-162). Inside the `dt`, so the dl structure holds. */}
            {item.note ? (
              <span className="basis-full text-sm tracking-normal text-ink-2 normal-case">
                {item.note}
              </span>
            ) : null}
          </dt>

          <dd className="flex flex-col gap-3">
            <span aria-hidden="true" className="tabular text-code text-brand-deep">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="tabular text-display-lg leading-none text-ink">
              <CountUp value={item.value}>{item.display}</CountUp>
            </span>
            {variant === "strip" ? <GrowRule delay={index * 0.08} /> : null}
          </dd>
        </div>
      ))}
    </dl>
  );

  const credentials =
    data.credentials.length > 0 || data.footnote ? (
      <div className="mt-10 flex flex-col gap-4 border-t border-rule pt-6 md:flex-row md:items-center md:justify-between">
        {data.credentials.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {data.credentials.map((credential) => (
              <DataBadge key={credential.label} label={credential.label} value={credential.value} />
            ))}
          </div>
        ) : null}
        {data.footnote ? <p className="text-sm text-ink-3">{data.footnote}</p> : null}
      </div>
    ) : null;

  // The band owns its own vertical rhythm, because the top of it is sitting on
  // the section above rather than below it.
  if (overlap) {
    return (
      // `relative z-10` is what makes the overlap visible. The hero's carousel
      // is `relative`, so it paints in the positioned layer — above a later
      // sibling that is statically positioned, however far up the cards were
      // pulled. The bounding boxes said they overlapped and the screen showed
      // the hero covering them (D-088).
      <section
        data-stats-band
        className="relative z-10 bg-paper pt-14 pb-10 md:pb-12"
        id={section.anchor}
      >
        <Container>
          {figures}
          {credentials}
        </Container>
      </section>
    );
  }

  return (
    <Section {...envelopeProps(section)} spacing="compact">
      {figures}
      {credentials}
    </Section>
  );
}
