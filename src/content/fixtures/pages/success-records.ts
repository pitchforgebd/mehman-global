import { doc, li, p, ul } from "@/content/fixtures/richtext";
import type { SectionInput } from "@/sections/section";

/**
 * Success Records — docs/03 section 3.5.
 *
 * Demand letters are evidence of capability, and they are also full of
 * personal data. The editor note on the upload field says so; every sample
 * here is a placeholder.
 */
export const successRecordsSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "default",
    theme: "default",
    spacing: "compact",
    data: {
      eyebrow: "Official recruitment archives",
      title: "Demand letters and deployment records",
      intro:
        "What employers asked for, and what we delivered against it. Personal data is redacted before anything is published.",
      ctas: [],
      badges: [],
      showBreadcrumb: true,
    },
  },

  {
    id: "intro",
    type: "rich-text",
    variant: "two-column",
    theme: "muted",
    spacing: "default",
    data: {
      blocks: [
        {
          title: "Sample demand letters",
          body: doc(
            p(
              "A demand letter is the contract between an employer's plan and our work. These are samples from completed mobilisations, published with names, salaries and passport numbers removed.",
            ),
          ),
        },
        {
          title: "Proof of operational capability",
          body: doc(
            p("Each record shows the part that is hard to claim without evidence:"),
            ul(
              li("The trades and headcount requested"),
              li("The corridor and the documentation route used"),
              li("The window between signing and departure"),
            ),
          ),
        },
      ],
    },
  },

  {
    id: "records",
    type: "document-gallery",
    variant: "grid",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "The archive", title: "Demand letters", align: "start" },
    data: {
      groups: [
        {
          title: "Gulf corridors",
          items: [
            {
              title: "Welders and fabricators, Riyadh",
              issuer: "Employer name withheld",
              year: "2026",
              pages: [
                { src: "/img/docs/demand-letter.svg", alt: "Placeholder scan of a demand letter" },
              ],
              note: "Placeholder. Redact personal data before publishing a real letter.",
            },
            {
              title: "Facility management crew, Doha",
              issuer: "Employer name withheld",
              year: "2025",
              pages: [
                { src: "/img/docs/demand-letter.svg", alt: "Placeholder scan of a demand letter" },
              ],
              note: "Placeholder.",
            },
            {
              title: "MEP technicians, Dubai",
              issuer: "Employer name withheld",
              year: "2025",
              pages: [
                { src: "/img/docs/demand-letter.svg", alt: "Placeholder scan of a demand letter" },
              ],
              note: "Placeholder.",
            },
          ],
        },
        {
          title: "Malaysia corridor",
          items: [
            {
              title: "Production operators, Johor",
              issuer: "Employer name withheld",
              year: "2026",
              pages: [
                { src: "/img/docs/demand-letter.svg", alt: "Placeholder scan of a demand letter" },
              ],
              note: "Placeholder.",
            },
          ],
        },
      ],
    },
  },

  {
    id: "process",
    type: "process-steps",
    variant: "vertical",
    theme: "muted",
    spacing: "default",
    heading: {
      eyebrow: "What happens to a demand",
      title: "From received to deployed",
      align: "start",
    },
    data: {
      steps: [
        {
          title: "Demand received",
          text: "Terms read, questions raised and settled in writing before sourcing",
        },
        {
          title: "Sourcing and screening",
          text: "Candidates drawn from district networks and prior deployments",
        },
        {
          title: "Processing and visas",
          text: "Medical, attestation and stamping run by our own documentation desk",
        },
        {
          title: "Deployment",
          text: "Briefing, ticketing, departure and an arrival report back to the employer",
        },
      ],
    },
  },

  {
    id: "cta",
    type: "cta-band",
    variant: "default",
    theme: "inverse",
    spacing: "default",
    data: {
      title: "Need official record verification?",
      text: "We will share the unredacted record with the employer it belongs to, on request.",
      ctas: [
        { kind: "popup", popup: "job-order", label: "Submit a job demand", style: "primary" },
        { kind: "page", pageId: "contact-us", label: "Contact us", style: "secondary" },
      ],
    },
  },
];

export const successRecordsSeo = {
  title: "Success records",
  description:
    "Sample demand letters and deployment records from completed mobilisations, with personal data redacted.",
  noIndex: false,
};
