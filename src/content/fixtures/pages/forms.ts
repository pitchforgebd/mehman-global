import type { SectionInput } from "@/sections/section";

/**
 * The two full form pages — docs/03 section 3.10.
 *
 * The forms themselves are built in Phase 3 and start accepting submissions in
 * Phase 8. Until then the section says so plainly rather than showing inputs
 * that would silently discard what someone types.
 */
export const jobOrderFormSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "compact",
    theme: "default",
    spacing: "compact",
    data: {
      eyebrow: "For employers",
      title: "Submit a job demand",
      intro:
        "Tell us the trades, the headcount and the dates. A coordinator replies within one working day with availability and test dates.",
      ctas: [],
      badges: [],
      showBreadcrumb: true,
    },
  },
  {
    id: "form",
    type: "form-embed",
    variant: "default",
    theme: "default",
    spacing: "default",
    data: {
      form: "job-order",
      intro:
        "Everything on this form becomes part of the demand letter, so the more precise the trades and terms, the faster the first shortlist.",
    },
  },
  {
    id: "cta",
    type: "cta-band",
    variant: "default",
    theme: "inverse",
    spacing: "default",
    data: {
      title: "Would rather talk it through first?",
      ctas: [{ kind: "page", pageId: "contact-us", label: "Contact the team", style: "primary" }],
    },
  },
];

export const jobOrderFormSeo = {
  title: "Submit a job demand",
  description:
    "Send your trades, headcount and dates to Mehman Global Services and receive availability and test dates within one working day.",
  noIndex: false,
};

export const candidateCvFormSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "compact",
    theme: "default",
    spacing: "compact",
    data: {
      eyebrow: "For job seekers",
      title: "Submit your CV",
      intro:
        "Send your details once. We match them against live demands as they come in, and call you when there is a test date.",
      ctas: [],
      badges: [],
      showBreadcrumb: true,
    },
  },
  {
    id: "form",
    type: "form-embed",
    variant: "default",
    theme: "default",
    spacing: "default",
    data: {
      form: "candidate-cv",
      intro:
        "There is no fee to register, and no agent in between. If anyone asks you to pay to submit this form, tell us.",
    },
  },
  {
    id: "categories",
    type: "card-grid",
    variant: "compact",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Open categories", title: "Trades we are testing for now", align: "start" },
    data: {
      columns: 4,
      cards: [
        { icon: "welding", title: "Welding and fabrication", text: "6G and 3G certified" },
        {
          icon: "construction",
          title: "Civil and construction",
          text: "Masons, steel fixers, carpenters",
        },
        {
          icon: "logistics",
          title: "Logistics and warehousing",
          text: "Drivers, storekeepers, operators",
        },
        {
          icon: "hospitality",
          title: "Hospitality and catering",
          text: "Cooks, stewards, housekeeping",
        },
      ],
    },
  },
];

export const candidateCvFormSeo = {
  title: "Submit your CV",
  description:
    "Register once with Mehman Global Services and be matched against live overseas demands. No fee to register.",
  noIndex: false,
};
