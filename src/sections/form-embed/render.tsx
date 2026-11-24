import { Heading } from "@/components/ui/Heading";
import { Section } from "@/components/ui/Section";
import { envelopeProps, headingProps } from "@/sections/render-props";
import type { SectionProps } from "@/sections/render-props";

/**
 * A full form as a section — docs/03 section 3.10.
 *
 * The multi-step job order and the candidate CV form are pages of their own;
 * this is how they are placed on one. The forms themselves are built in
 * Phase 3 and submit for real in Phase 8, so this renders the frame and says
 * plainly that the form is not live yet rather than showing inputs that
 * silently discard what someone types into them.
 */
const LABELS = {
  "job-order": "Job order form",
  "candidate-cv": "Candidate CV form",
} as const;

export function FormEmbedSection({ section, headingId }: SectionProps<"form-embed">) {
  const { data } = section;

  return (
    <Section {...envelopeProps(section)} labelledBy={headingId}>
      <Heading id={headingId} {...headingProps(section.heading)} />

      {data.intro ? <p className="mt-4 measure text-body-lg text-ink-2">{data.intro}</p> : null}

      <div className="mt-10 max-w-3xl rounded-lg border border-dashed border-rule bg-paper-2 p-8">
        <p className="text-label text-ink-3">{LABELS[data.form]}</p>
        <p className="mt-3 text-ink-2">
          This form is built in Phase 3 and starts accepting submissions in Phase 8. Until then,
          please use the contact details on this page.
        </p>
      </div>
    </Section>
  );
}
