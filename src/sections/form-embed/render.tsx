import { CandidateCvFormLoader } from "@/forms/PanelFormLoader";
import { Heading } from "@/components/ui/Heading";
import { deploymentCountryChoices, preferredCountryChoices, tradeChoices } from "@/forms/choices";
import { JobOrderFormLoader } from "@/forms/JobOrderFormLoader";
import { Section } from "@/components/ui/Section";
import { cx } from "@/lib/cx";
import { contactOf } from "@/sections/context";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * A full form as a section — docs/03 section 3.10.
 *
 * The multi-step job order and the candidate CV form are pages of their own;
 * this is how they are placed on one. Their trade and country lists come from
 * the dashboard (D-169).
 */
export function FormEmbedSection({ section, headingId, ctx }: SectionProps<"form-embed">) {
  const { data } = section;
  const countries = ctx.managed.countries.map((country) => country.name);
  const contact = contactOf(ctx);

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Heading id={headingId} {...headingProps(section.heading)} />

      {data.intro ? (
        <p className="mt-4 max-w-[46rem] text-[1.12rem] text-ink-2">{data.intro}</p>
      ) : null}

      <div
        className={cx(
          (section.heading?.title || data.intro) && "mt-10",
          data.form === "candidate-cv" && "max-w-4xl",
        )}
      >
        {data.form === "job-order" ? (
          <JobOrderFormLoader contact={contact} countries={deploymentCountryChoices(countries)} />
        ) : (
          <CandidateCvFormLoader
            contact={contact}
            trades={tradeChoices(ctx.managed.jobCategories.map((category) => category.title))}
            countries={preferredCountryChoices(countries)}
          />
        )}
      </div>
    </Section>
  );
}
