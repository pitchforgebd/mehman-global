"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Icon } from "@/icons/Icon";
import { TextLink } from "@/components/ui/Link";

/**
 * Consultation request — docs/03 section 3.1 item 20, docs/10 section 2.
 *
 * Phase 1 and 2 scope is the form UI only. The submit handler is a stub: the
 * real pipeline (zod parse, honeypot, time-trap, captcha, rate limit, storage,
 * email) is docs/10 section 3 and lands in Phase 8. The stub is explicit on
 * screen rather than pretending to send, so nobody demos it as working.
 */
const SERVICES = [
  "Overseas recruitment",
  "Local recruitment",
  "Construction manpower",
  "Hospitality and facility",
  "Assessment and testing",
  "Executive search",
] as const;

export function ConsultationForm() {
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <div className="flex flex-col items-start gap-3 border border-rule bg-paper p-6">
        <Icon name="checkCircle" size="lg" decorative className="text-brand" />
        <h3 className="text-h3 text-ink">Request received</h3>
        <p className="text-sm text-ink-2">
          A coordinator will reply within one working day with availability and indicative dates.
        </p>
        <p className="text-sm text-ink-3">
          Not connected yet — form delivery is wired up in a later phase.
        </p>
        <Button variant="secondary" size="sm" onClick={() => setSubmitted(false)}>
          Send another
        </Button>
      </div>
    );
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(true);
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="cf-name" label="Full name" required>
          {(props) => <Input {...props} autoComplete="name" placeholder="Rafiqul Islam" />}
        </Field>
        <Field id="cf-company" label="Company">
          {(props) => (
            <Input {...props} autoComplete="organization" placeholder="Al Noor Contracting" />
          )}
        </Field>
        <Field id="cf-email" label="Business email" required>
          {(props) => (
            <Input {...props} type="email" autoComplete="email" placeholder="you@company.com" />
          )}
        </Field>
        <Field id="cf-phone" label="Phone or WhatsApp" required>
          {(props) => (
            <Input {...props} type="tel" autoComplete="tel" placeholder="+880 1700 000000" />
          )}
        </Field>
      </div>

      <Field id="cf-service" label="Service needed" required>
        {(props) => (
          <Select {...props} defaultValue="">
            <option value="" disabled>
              Select a service
            </option>
            {SERVICES.map((service) => (
              <option key={service}>{service}</option>
            ))}
          </Select>
        )}
      </Field>

      <Field
        id="cf-message"
        label="Requirement"
        help="Trades, headcount and target departure window."
        required
      >
        {(props) => <Textarea {...props} placeholder="40 welders, 6G certified, departing March" />}
      </Field>

      <Checkbox
        id="cf-consent"
        required
        label={
          <>
            I agree to the <TextLink href="/privacy-policy">privacy policy</TextLink>.
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" icon="arrowRight">
          Request a consultation
        </Button>
        <span className="text-sm text-ink-3">We reply within one working day</span>
      </div>
    </form>
  );
}
