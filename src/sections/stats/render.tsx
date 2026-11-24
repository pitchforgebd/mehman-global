import { Container } from "@/components/ui/Container";
import { CountUp } from "@/components/motion/CountUp";
import { DataBadge } from "@/components/ui/Badge";
import { GrowRule } from "@/components/motion/GrowRule";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * The manifest strip — docs/09 section 5, rebuilt in D-051.
 *
 * `band` gives each figure an index code, a rule that draws itself as the
 * number counts, and the licence closing the row, so the claims are signed
 * rather than floating. `strip` is the quieter hairline version for an
 * interior page, and `cards` boxes each figure.
 *
 * The numbers are rendered server-side (docs/08 section A1). `CountUp` only
 * animates a figure that is already in the HTML — the reference site's
 * counters rendered "0+" to crawlers, which docs/00 section 6 tells us not to
 * repeat. An unconfirmed figure is marked on screen: these are material claims
 * for a licensed agency and must not be mistaken for verified data.
 */
export function StatsSection({ section }: SectionProps<"stats">) {
  const { data, variant } = section;
  const inverse = variant === "band";
  const columns = data.items.length >= 4 ? "md:grid-cols-4" : "md:grid-cols-3";

  const body = (
    <>
      <dl
        className={cx(
          "grid grid-cols-2 gap-x-6 gap-y-10",
          columns,
          inverse ? "py-14 md:gap-x-10 md:py-16" : "py-10",
          variant === "cards" && "gap-4 py-0",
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
              variant === "cards" && "rounded-lg border border-rule bg-paper p-6",
            )}
          >
            <dt
              className={cx(
                "mt-3 flex flex-wrap items-center gap-2 text-label",
                inverse ? "text-paper/80" : "text-ink-3",
              )}
            >
              {item.label}
              {item.unconfirmed ? (
                <span
                  title="Placeholder — awaiting confirmed figures from the client"
                  className={cx(
                    "rounded-xs border px-1.5 py-0.5 text-[10px] tracking-[0.06em]",
                    inverse
                      ? "border-warning-on-band/50 text-warning-on-band"
                      : "border-warning/40 text-warning",
                  )}
                >
                  to confirm
                </span>
              ) : null}
            </dt>

            <dd className="flex flex-col gap-3">
              {inverse ? (
                <span aria-hidden="true" className="tabular text-code text-brand-on-band">
                  {String(index + 1).padStart(2, "0")}
                </span>
              ) : null}
              <span
                className={cx(
                  "tabular text-display-lg leading-none",
                  inverse ? "text-paper" : "text-ink",
                )}
              >
                <CountUp value={item.value}>{item.display}</CountUp>
              </span>
              {inverse ? <GrowRule delay={index * 0.08} /> : null}
            </dd>
          </div>
        ))}
      </dl>

      {data.credentials.length > 0 || data.footnote ? (
        <div
          className={cx(
            "flex flex-col gap-4 border-t py-6 md:flex-row md:items-center md:justify-between",
            inverse ? "border-paper/15" : "border-rule",
          )}
        >
          {data.credentials.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {data.credentials.map((credential) => (
                <DataBadge
                  key={credential.label}
                  label={credential.label}
                  value={credential.value}
                />
              ))}
            </div>
          ) : null}
          {data.footnote ? (
            <p className={cx("text-sm", inverse ? "text-paper/80" : "text-ink-3")}>
              {data.footnote}
            </p>
          ) : null}
        </div>
      ) : null}
    </>
  );

  // The band is its own full-width surface rather than a Section, because it
  // carries no heading and sits directly against the hero above it.
  if (inverse) {
    return (
      <section data-theme="inverse" className="bg-brand-band" id={section.anchor}>
        <Container>{body}</Container>
      </section>
    );
  }

  return (
    <Section {...envelopeProps(section)} spacing="compact">
      {body}
    </Section>
  );
}
