import type { SectionInput } from "@/sections/section";

/** Overseas Recruitment — docs/03 section 3.7. */
export const overseasRecruitmentSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "with-image",
    theme: "default",
    spacing: "default",
    data: {
      eyebrow: "Service",
      title: "Overseas recruitment",
      intro:
        "Sourcing, testing, documentation and mobilisation to employers in the Gulf and Malaysia, handled end to end from Dhaka.",
      route: { from: "DAC", to: "RUH" },
      media: {
        brief: "Deployed crew on site overseas",
        ratio: "4/3",
        src: "/img/card-construction.jpg",
        alt: "A construction site with heavy works",
      },
      ctas: [{ kind: "popup", popup: "job-order", label: "Submit a job demand", style: "primary" }],
      badges: [{ label: "Licence", value: "RL-2337" }],
      showBreadcrumb: true,
    },
  },

  {
    id: "overview",
    type: "rich-split",
    variant: "image-right",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "What it covers",
      title: "One file, from demand letter to arrival report",
      align: "start",
    },
    data: {
      media: {
        brief: "Documentation desk at work",
        ratio: "4/3",
        src: "/img/intro-office.jpg",
        alt: "Staff working at desks in an office",
      },
      body: [
        "We take a signed demand letter and return a crew that matches it. Sourcing, trade testing, medical, attestation, visa stamping and departure are run by our own staff, so there is no handover between agents for a file to stall at.",
      ],
      bullets: [
        "Trades and grades tested against your criteria",
        "GAMCA medical and attestation in house",
        "Visa stamping tracked against an agreed window",
        "Arrival report returned to the employer",
      ],
      badges: [],
      cta: { kind: "popup", popup: "job-order", label: "Send a requirement", style: "secondary" },
    },
  },

  {
    id: "why",
    type: "card-grid",
    variant: "numbered",
    theme: "muted",
    spacing: "default",
    heading: {
      eyebrow: "Why employers choose it",
      title: "What you are actually buying",
      align: "start",
    },
    data: {
      columns: 3,
      cards: [
        {
          title: "A tested crew",
          text: "Practical trade tests against your own acceptance criteria, recorded and shared before travel",
        },
        {
          title: "A documented file",
          text: "Every stage dated and owned, so a delay has a cause and a name rather than an excuse",
        },
        {
          title: "One point of contact",
          text: "A named coordinator who holds the file from the demand letter through to arrival",
        },
      ],
    },
  },

  {
    id: "process",
    type: "process-steps",
    variant: "cards",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "How it runs", title: "Four stages, in order", align: "start" },
    data: {
      steps: [
        {
          title: "Global sourcing",
          text: "Candidates drawn from district networks and prior deployment records",
        },
        {
          title: "Documentation",
          text: "Passport, medical, attestation and contract signing handled in house",
        },
        {
          title: "Pre-departure training",
          text: "Briefing on the contract, the site and the country before anyone flies",
        },
        {
          title: "Deployment",
          text: "Ticketing, departure and an arrival report back to the employer",
        },
      ],
    },
  },

  {
    id: "reach",
    type: "card-grid",
    variant: "image",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Where we deploy", title: "Live corridors", align: "start" },
    data: {
      columns: 3,
      cards: [
        {
          media: {
            brief: "Gulf project site",
            ratio: "4/3",
            src: "/img/reach-gulf.jpg",
            alt: "An industrial plant at dusk",
          },
          tag: "Gulf",
          title: "Saudi Arabia, UAE, Qatar",
          text: "Construction, facility management, catering and MEP trades",
        },
        {
          media: {
            brief: "Malaysia placement",
            ratio: "4/3",
            src: "/img/reach-malaysia.jpg",
            alt: "Warehouse and manufacturing operations",
          },
          tag: "ASEAN",
          title: "Malaysia",
          text: "Manufacturing, plantation and construction under the current arrangement",
        },
        {
          media: {
            brief: "Kuwait and Oman placements",
            ratio: "4/3",
            src: "/img/ind-oilgas.jpg",
            alt: "Plant pipework",
          },
          tag: "Gulf",
          title: "Kuwait and Oman",
          text: "Cleaning services, general labour, oil and gas support",
        },
      ],
    },
  },

  {
    id: "faq",
    type: "faq",
    variant: "default",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "Questions", title: "What employers ask first", align: "start" },
    data: {
      items: [
        {
          question: "How long does a mobilisation take?",
          answer:
            "It depends on the corridor and the attestation queue at the time, which is why we quote a window against your signed demand letter rather than a single number. The stages that are within our control — sourcing, testing, medical, documentation — are dated when the file opens.",
        },
        {
          question: "Can we witness the trade tests?",
          answer:
            "Yes. Employers are welcome at the Dhaka assessment centre, and where that is not practical we record the test against your acceptance criteria and send it with the shortlist.",
        },
        {
          question: "What happens if a worker does not meet the standard on site?",
          answer:
            "Tell us immediately and we will take it up under the terms of the demand letter. The recorded test is the reference point: it is what the worker was approved against, and it is what we hold ourselves to.",
        },
      ],
    },
  },

  {
    id: "related",
    type: "related-services",
    variant: "default",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Also available", title: "Other services", align: "start" },
    data: { mode: "auto", serviceIds: [], count: 3 },
  },

  {
    id: "contact",
    type: "contact-panel",
    variant: "info",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "Still have questions?", title: "Talk to a coordinator", align: "start" },
    data: { form: "none", showHours: true, showOffices: false },
  },
];

export const overseasRecruitmentSeo = {
  title: "Overseas recruitment from Bangladesh",
  description:
    "Sourcing, trade testing, documentation and mobilisation of Bangladeshi workers to employers in the Gulf and Malaysia, under licence RL-2337.",
  noIndex: false,
};
