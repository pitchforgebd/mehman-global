import { Container } from "@/components/ui/Container";
import { CountUp } from "@/components/motion/CountUp";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { envelopeProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * Figures and credentials — docs/09 section 5, D-167.
 *
 * `band` is the yellow strip under the home hero: the credentials first (they
 * are what a licensed agency leads with), then the figures, as equal cells.
 * `strip` is the same facts on an interior page under a petrol rule, and
 * `cards` boxes them.
 *
 * The numbers are rendered server-side (docs/08 section A1). An unconfirmed
 * figure is marked on screen: these are material claims for a licensed agency
 * and must not be mistaken for verified data.
 */
export function StatsSection({ section }: SectionProps<"stats">) {
  const { data, variant } = section;

  if (variant === "band") {
    const count = data.credentials.length + data.items.length;
    return (
      <section
        data-stats-band
        data-surface="sun"
        aria-label="At a glance"
        className="bg-sun text-ink"
        id={section.anchor}
      >
        <Container>
          <dl
            className={cx(
              "grid grid-cols-2 fact-cells",
              count % 3 === 0 && count % 4 !== 0 ? "lg:grid-cols-3" : "lg:grid-cols-4",
            )}
          >
            {data.credentials.map((credential) => (
              <Fact key={credential.label} label={credential.label}>
                {credential.value}
              </Fact>
            ))}
            {data.items.map((item) => (
              <Fact
                key={item.label}
                label={item.label}
                note={item.note}
                unconfirmed={item.unconfirmed}
              >
                <CountUp value={item.value}>{item.display}</CountUp>
              </Fact>
            ))}
          </dl>
          {data.footnote ? <p className="pb-5 text-sm">{data.footnote}</p> : null}
        </Container>
      </section>
    );
  }

  const boxed = variant === "cards";
  return (
    <Section {...envelopeProps(section)} spacing="compact">
      <dl
        className={cx(
          "grid grid-cols-2 gap-x-6 gap-y-8",
          data.items.length % 4 === 0 ? "lg:grid-cols-4" : "lg:grid-cols-3",
          !boxed && "border-t-2 border-brand-band pt-8 [[data-theme='inverse']_&]:border-sun",
        )}
      >
        {data.items.map((item) => (
          <div
            key={item.label}
            className={cx(
              "flex flex-col-reverse justify-end",
              boxed && "rounded-sm bg-paper p-6 text-ink shadow-(--shadow-lift)",
            )}
          >
            <dt
              className={cx(
                "mt-2 text-base text-ink-2",
                !boxed && "[[data-theme='inverse']_&]:text-paper/80",
              )}
            >
              {item.label}
              {item.unconfirmed ? <ToConfirm /> : null}
              {item.note ? <span className="block text-sm">{item.note}</span> : null}
            </dt>
            <dd className="tabular text-display-lg leading-none">
              <CountUp value={item.value}>{item.display}</CountUp>
            </dd>
          </div>
        ))}
      </dl>
      {data.credentials.length > 0 || data.footnote ? (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 text-ink-2 [[data-theme='inverse']_&]:text-paper/80">
          <p className="flex flex-wrap gap-x-6 gap-y-1">
            {data.credentials.map((credential) => (
              <span key={credential.label}>
                {credential.label} <b className="font-[650]">{credential.value}</b>
              </span>
            ))}
          </p>
          {data.footnote ? <p className="text-sm">{data.footnote}</p> : null}
        </div>
      ) : null}
    </Section>
  );
}

function Fact({
  label,
  note,
  unconfirmed = false,
  children,
}: {
  label: string;
  note?: string | undefined;
  unconfirmed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col-reverse justify-end px-3.5 py-[1.125rem] lg:px-[1.375rem] lg:py-[1.625rem]">
      <dt className="text-[0.98rem]">
        {label}
        {unconfirmed ? <ToConfirm /> : null}
        {note ? <span className="block text-sm">{note}</span> : null}
      </dt>
      <dd className="tabular text-[clamp(1.4rem,2.4vw,2rem)] leading-[1.1] font-[750] [font-stretch:110%]">
        {children}
      </dd>
    </div>
  );
}

function ToConfirm() {
  return (
    <span
      title="Placeholder: awaiting confirmed figures from the client"
      className="ml-2 inline-block rounded-xs border border-warning/40 bg-paper px-1.5 text-xs text-warning"
    >
      to confirm
    </span>
  );
}
