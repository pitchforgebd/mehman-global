import { Section } from "@/components/ui/Section";
import { Heading } from "@/components/ui/Heading";
import { ButtonLink } from "@/components/ui/Button";
import { DataBadge } from "@/components/ui/Badge";
import { RouteCode } from "@/components/ui/DataLabel";

/**
 * Placeholder home page. Phase 3 assembles the real one from the section
 * registry and fixture content; this exists so the chrome has something to
 * wrap and so `/` is not a 404 during Phase 1 review.
 */
export default function HomePage() {
  return (
    <Section spacing="default">
      <div className="flex flex-col gap-8">
        <RouteCode from="DAC" to="DOH" />
        <Heading
          level={1}
          size="display-xl"
          title="Skilled crews, documented and deployed"
          subtitle="Mehman Global Services recruits, trade-tests and mobilises workers from Bangladesh to employers across the Gulf and Malaysia."
        />
        <div className="flex flex-wrap items-center gap-3">
          <ButtonLink href="/job-order-form" icon="arrowRight">
            Submit a job demand
          </ButtonLink>
          <ButtonLink href="/candidate-cv-form" variant="secondary">
            Submit your CV
          </ButtonLink>
        </div>
        <div className="flex flex-wrap gap-2">
          <DataBadge label="Licence" value="RL-2337" />
          <DataBadge label="Member" value="BAIRA" />
        </div>
        <p className="text-sm text-ink-3">
          Phase 1 — design system. The full page is built in Phase 3. See{" "}
          <a className="text-brand underline underline-offset-4" href="/_styleguide">
            the styleguide
          </a>
          .
        </p>
      </div>
    </Section>
  );
}
