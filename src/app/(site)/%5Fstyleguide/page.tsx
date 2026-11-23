import { notFound } from "next/navigation";
import type { Metadata } from "next";

import { Section } from "@/components/ui/Section";
import { Heading } from "@/components/ui/Heading";
import { Button } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/Link";
import { Badge, DataBadge } from "@/components/ui/Badge";
import { DataLabel, RouteCode } from "@/components/ui/DataLabel";
import { Rule } from "@/components/ui/Rule";
import { Card, PaperCard } from "@/components/ui/Card";
import { Accordion, AccordionItem } from "@/components/ui/Accordion";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Pagination } from "@/components/ui/Pagination";
import {
  Checkbox,
  ErrorSummary,
  Field,
  FileInput,
  Input,
  Select,
  Textarea,
} from "@/components/ui/Field";
import { Icon } from "@/icons/Icon";
import { iconNames } from "@/icons/registry";
import { PALETTE } from "@/styleguide/palette";
import { StyleguideInteractive } from "./interactive";
import { contrastRatio } from "@/lib/contrast";

/**
 * docs/09 section 11 — a dev-only route showing tokens, type, components,
 * icons and motion. Phase 2 adds every section variant to it.
 *
 * The folder is named %5Fstyleguide, not _styleguide: Next treats an
 * underscore prefix as a private folder and would not create a route at all.
 * %5F is the documented way to get a literal underscore in the URL.
 *
 * It lives inside the (site) group so the header, footer and sticky bar are
 * reviewable here too.
 *
 * Off in production unless ENABLE_STYLEGUIDE=1 is set at build time. Default
 * off keeps docs/09 section 11 true, while the opt-in lets us publish it on a
 * staging URL for a phase review and lets the e2e suite exercise it against a
 * real production build.
 */
export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false, follow: false },
};

const ENABLED = process.env.NODE_ENV !== "production" || process.env.ENABLE_STYLEGUIDE === "1";

export default function StyleguidePage() {
  if (!ENABLED) notFound();

  return (
    <>
      <Section spacing="compact" theme="muted">
        <Heading
          level={1}
          size="display-lg"
          eyebrow="Phase 1 · Design system"
          title="Manifest"
          subtitle="The visual language for Mehman Global Services. Borrowed from logistics paperwork and travel documents: manifests, boarding passes, visa stamps, trade-test certificates."
        />
      </Section>

      {/* ── Colour ─────────────────────────────────────────────────────── */}
      <Section>
        <Heading
          title="Colour"
          subtitle="Taken from the company badge, not invented. The logo colours are too light to carry text on paper, so each has a darkened counterpart; the originals are used on the ink sections, where they do reach contrast."
        />
        <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PALETTE.map((swatch) => (
            <Card key={swatch.token} padding="none" className="overflow-hidden">
              <div className="h-20 w-full" style={{ backgroundColor: swatch.value }} />
              <div className="flex flex-col gap-1 p-4">
                <code className="text-sm font-medium text-ink">{swatch.token}</code>
                <span className="text-label text-ink-3">{swatch.value}</span>
                <span className="mt-1 text-sm text-ink-2">{swatch.note}</span>
                {swatch.against ? (
                  <span className="mt-1 text-label text-ink-3">
                    {contrastRatio(swatch.value, swatch.against).toFixed(2)}:1 vs{" "}
                    {swatch.againstLabel}
                  </span>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      </Section>

      {/* ── Type ───────────────────────────────────────────────────────── */}
      <Section theme="muted">
        <Heading
          title="Type"
          subtitle="Archivo across a width axis for the departure-board character, IBM Plex Mono for the data that identifies this company. Two families, and weights stop at 600."
        />
        <div className="mt-10 flex flex-col gap-8">
          <TypeRow label="display-xl · hero">
            <p className="text-display-xl">Deployed on schedule</p>
          </TypeRow>
          <TypeRow label="display-lg · page hero">
            <p className="text-display-lg">Overseas recruitment</p>
          </TypeRow>
          <TypeRow label="h2 · section title">
            <p className="text-h2">How deployment works</p>
          </TypeRow>
          <TypeRow label="h3 · card title">
            <p className="text-h3">Trade test and skill verification</p>
          </TypeRow>
          <TypeRow label="body-lg · intro">
            <p className="measure text-body-lg">
              Every candidate is trade-tested before travel, so the crew that lands on site is the
              crew the employer approved.
            </p>
          </TypeRow>
          <TypeRow label="body">
            <p className="measure text-body">
              Documentation, medical, visa processing and pre-departure briefing are handled in
              house and tracked against the demand letter.
            </p>
          </TypeRow>
          <TypeRow label="label · mono, the signature">
            <div className="flex flex-wrap items-center gap-4">
              <DataLabel>Deployment manifest</DataLabel>
              <RouteCode from="DAC" to="RUH" />
              <RouteCode from="DAC" to="DOH" />
            </div>
          </TypeRow>
        </div>
      </Section>

      {/* ── Buttons ────────────────────────────────────────────────────── */}
      <Section>
        <Heading
          title="Buttons"
          subtitle="Primary fill, ink outline, ghost and link. 44 to 48px tall, radius-sm, and the arrow nudges 2px on hover."
        />
        <div className="mt-10 flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <Button icon="arrowRight">Submit job demand</Button>
            <Button variant="secondary">Download profile</Button>
            <Button variant="ghost" icon="download">
              Demand letter
            </Button>
            <Button variant="link">Read the process</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg" icon="arrowRight">
              Large
            </Button>
          </div>
        </div>
      </Section>

      {/* ── On ink ─────────────────────────────────────────────────────── */}
      <Section theme="inverse">
        <Heading
          title="On ink"
          subtitle="The inverse sections carry the full-saturation logo colours, which only reach contrast here. The stats strip, CTA bands and footer use this tone."
        />
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Button icon="arrowRight">Submit job demand</Button>
          <Button variant="secondary">Download profile</Button>
          <Button variant="ghost">Ghost</Button>
          <Badge tone="brand">Licensed</Badge>
          <Badge tone="accent">GCC</Badge>
          <DataBadge label="Licence" value="RL-2337" />
        </div>

        <dl className="mt-12 grid grid-cols-2 gap-px border-y border-paper/15 lg:grid-cols-4">
          {[
            { value: "12,400", label: "Workers deployed" },
            { value: "18", label: "Years licensed" },
            { value: "6", label: "Countries served" },
            { value: "340", label: "Employer partners" },
          ].map((stat) => (
            // flex-col-reverse so the DOM keeps the required dt-then-dd order
            // while the figure still reads above its label.
            <div key={stat.label} className="flex flex-col-reverse gap-2 py-8 pr-6">
              <dt className="text-label text-paper/60">{stat.label}</dt>
              <dd className="tabular text-display-lg">{stat.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-paper/50">
          Figures are placeholders until the client confirms the real numbers.
        </p>
      </Section>

      {/* ── Cards and surfaces ─────────────────────────────────────────── */}
      <Section>
        <Heading
          title="Cards and surfaces"
          subtitle="Bordered, square-ish, and the rule moves to brand on hover. No floating cards with soft shadows — the single exception is a document lying on a desk."
        />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <Card interactive>
            <Icon name="construction" size="lg" decorative className="text-ink-3" />
            <h3 className="mt-4 text-h3">Construction manpower</h3>
            <p className="mt-2 text-sm text-ink-2">
              Trade-tested crews for civil and infrastructure projects.
            </p>
          </Card>
          <Card tone="muted">
            <Badge tone="accent">Exclusive</Badge>
            <h3 className="mt-4 text-h3">Bulk mobilisation</h3>
            <p className="mt-2 text-sm text-ink-2">
              Staged departures against a single demand letter.
            </p>
          </Card>
          <PaperCard>
            <div className="flex aspect-3/4 items-center justify-center bg-paper-2 text-center text-label text-ink-3">
              Scan: demand letter
            </div>
            <p className="mt-3 text-sm text-ink-2">Demand letter · Riyadh</p>
            <DataLabel className="mt-1">Issued 2026</DataLabel>
          </PaperCard>
        </div>
      </Section>

      {/* ── Navigation ─────────────────────────────────────────────────── */}
      <Section theme="muted">
        <Heading title="Navigation" />
        <div className="mt-10 flex flex-col gap-10">
          <div>
            <DataLabel className="mb-3 block">Breadcrumbs</DataLabel>
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "About Us", href: "/about-us" },
                { label: "Legal Documents" },
              ]}
            />
          </div>
          <div>
            <DataLabel className="mb-3 block">Pagination</DataLabel>
            <Pagination page={2} totalPages={6} hrefFor={(page) => `/_styleguide?page=${page}`} />
          </div>
          <div>
            <DataLabel className="mb-3 block">
              Accordion — native details, so the answers are in the HTML
            </DataLabel>
            <Accordion>
              <AccordionItem name="sg-faq" question="How long does deployment take?" defaultOpen>
                <p>
                  Six to twelve weeks from signed demand letter to departure, depending on embassy
                  processing in the destination country.
                </p>
              </AccordionItem>
              <AccordionItem name="sg-faq" question="Who pays the recruitment fee?">
                <p>As per applicable law and the written agreement with the employer.</p>
              </AccordionItem>
              <AccordionItem name="sg-faq" question="Can we interview candidates ourselves?">
                <p>Yes — in person in Dhaka, or by video with a trade test recorded on site.</p>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </Section>

      {/* ── Forms ──────────────────────────────────────────────────────── */}
      <Section>
        <Heading
          title="Forms"
          subtitle="Labels above fields, 48px controls, errors below the field, required marked. The error summary links straight to the field that failed."
        />
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <form className="flex flex-col gap-5">
            <ErrorSummary
              errors={[{ id: "sg-email", message: "Enter a valid business email address" }]}
            />
            <Field id="sg-name" label="Full name" required>
              {(props) => <Input {...props} placeholder="Rafiqul Islam" autoComplete="name" />}
            </Field>
            <Field
              id="sg-email"
              label="Business email"
              required
              error="Enter a valid business email address"
            >
              {(props) => <Input {...props} type="email" defaultValue="not-an-email" />}
            </Field>
            <Field id="sg-country" label="Country of deployment" required>
              {(props) => (
                <Select {...props} defaultValue="">
                  <option value="" disabled>
                    Select a country
                  </option>
                  <option>Saudi Arabia</option>
                  <option>United Arab Emirates</option>
                  <option>Qatar</option>
                  <option>Malaysia</option>
                </Select>
              )}
            </Field>
            <Field
              id="sg-message"
              label="Requirement details"
              help="Trades, headcount and target departure window."
            >
              {(props) => (
                <Textarea {...props} placeholder="40 welders, 6G certified, departing March" />
              )}
            </Field>
            <Field id="sg-letter" label="Attach demand letter">
              {(props) => <FileInput {...props} accept=".pdf" hint="PDF, up to 5 MB." />}
            </Field>
            <Checkbox
              id="sg-consent"
              label={
                <>
                  I agree to the <TextLink href="/privacy-policy">privacy policy</TextLink>.
                </>
              }
            />
            <div>
              <Button icon="arrowRight">Send requirement</Button>
            </div>
          </form>

          <div className="flex flex-col gap-4">
            <DataLabel>Inline elements</DataLabel>
            <p className="measure text-body">
              Read the <TextLink href="/legal-documents">legal documents</TextLink>, or{" "}
              <TextLink href="https://example.com" newTab>
                verify the licence
              </TextLink>{" "}
              with the ministry.
            </p>
            <div className="flex flex-wrap gap-2">
              <Badge>Neutral</Badge>
              <Badge tone="brand">Brand</Badge>
              <Badge tone="accent">Accent</Badge>
              <Badge tone="outline">Outline</Badge>
            </div>
            <Rule className="my-2" />
            <Rule dashed />
          </div>
        </div>
      </Section>

      {/* ── Overlays, tabs and motion (client island) ──────────────────── */}
      <StyleguideInteractive />

      {/* ── Icons ──────────────────────────────────────────────────────── */}
      <Section theme="muted">
        <Heading
          title="Icons"
          subtitle={`Phosphor regular, one weight and one stroke. ${iconNames.length} curated names — the CMS picker in Phase 7 is generated from this same list, so an editor can never pick an icon the build does not ship.`}
        />
        <ul className="mt-10 grid grid-cols-3 gap-px sm:grid-cols-4 lg:grid-cols-6">
          {iconNames.map((name) => (
            <li key={name} className="flex flex-col items-center gap-2 border border-rule p-4">
              <Icon name={name} size="lg" decorative className="text-ink-2" />
              <code className="text-center text-xs break-all text-ink-3">{name}</code>
            </li>
          ))}
        </ul>
      </Section>

      <Section spacing="compact">
        <p className="text-sm text-ink-3">
          Dev-only route. Returns 404 in production unless ENABLE_STYLEGUIDE=1 is set at build time.
        </p>
      </Section>
    </>
  );
}

function TypeRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 border-t border-rule pt-5 lg:grid-cols-[14rem_1fr]">
      <DataLabel className="pt-1">{label}</DataLabel>
      <div>{children}</div>
    </div>
  );
}
