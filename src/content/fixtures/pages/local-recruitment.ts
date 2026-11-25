import type { SectionInput } from "@/sections/section";

/** Local Recruitment — docs/03 section 3.7. */
export const localRecruitmentSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "default",
    theme: "default",
    spacing: "default",
    data: {
      eyebrow: "Service",
      title: "Local recruitment",
      intro:
        "Permanent and contract hiring for employers operating inside Bangladesh, from the same sourcing network that fills overseas demands.",
      ctas: [
        { kind: "popup", popup: "job-order", label: "Submit a requirement", style: "primary" },
        { kind: "page", pageId: "contact-us", label: "Talk to us", style: "secondary" },
      ],
      badges: [{ label: "Licence", value: "RL-2337" }],
      showBreadcrumb: true,
    },
  },

  {
    id: "figures",
    type: "stats",
    variant: "strip",
    theme: "muted",
    spacing: "compact",
    data: {
      items: [
        { value: 64, display: "64", label: "Districts sourced from", unconfirmed: true },
        { value: 7, display: "7", label: "Days to first shortlist", unconfirmed: true },
        { value: 12, display: "12", label: "Sectors served", unconfirmed: true },
        { value: 340, display: "340", label: "Employer partners", unconfirmed: true },
      ],
      credentials: [],
      footnote: "Placeholder figures pending the client's own records.",
    },
  },

  {
    id: "overview",
    type: "rich-split",
    variant: "image-left",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "What it covers", title: "Hiring without the churn", align: "start" },
    data: {
      media: {
        brief: "Interview in progress, Dhaka office",
        ratio: "4/3",
        src: "/img/card-leadership.jpg",
        alt: "An interview panel seated together",
      },
      body: [
        "Local hiring fails in the same places overseas hiring does: a role described loosely, candidates screened on paper, and nobody accountable after the start date. We run it the same way we run a deployment — written terms first, practical assessment second, one coordinator throughout.",
      ],
      bullets: [
        "Permanent, contract and project-based hiring",
        "Practical assessment for trade roles",
        "Document and reference verification",
        "Replacement terms agreed in writing",
      ],
      badges: [
        { label: "Licensed", value: "Govt. of Bangladesh" },
        { label: "Licence", value: "RL-2337" },
      ],
      cta: { kind: "popup", popup: "job-order", label: "Send a requirement", style: "secondary" },
    },
  },

  {
    id: "why",
    type: "card-grid",
    variant: "icon",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Why us", title: "What makes it work", align: "start" },
    data: {
      columns: 3,
      cards: [
        {
          icon: "recruitment",
          title: "A real sourcing network",
          text: "District-level reach rather than a job board and a wait",
        },
        {
          icon: "assessment",
          title: "Assessment before shortlist",
          text: "Trade roles are tested, not taken on trust",
        },
        {
          icon: "partnership",
          title: "Accountable after the start date",
          text: "Replacement terms written into the agreement",
        },
      ],
    },
  },

  {
    id: "sectors",
    type: "card-grid",
    variant: "compact",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "Sectors", title: "Where we hire", align: "start" },
    data: {
      columns: 4,
      cards: [
        { icon: "construction", title: "Construction", text: "Civil, structural, finishing" },
        { icon: "manufacturing", title: "Manufacturing", text: "Production and assembly" },
        { icon: "logistics", title: "Logistics", text: "Drivers, warehouse, yard" },
        { icon: "hospitality", title: "Hospitality", text: "Hotels, catering, facilities" },
      ],
    },
  },

  {
    id: "process",
    type: "process-steps",
    variant: "horizontal",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "How it runs", title: "Four stages", align: "start" },
    data: {
      steps: [
        {
          title: "Role definition",
          text: "Scope, grade, salary band and start date agreed in writing",
        },
        { title: "Sourcing", text: "District networks, prior applicants and targeted outreach" },
        {
          title: "Assessment",
          text: "Practical testing for trades, structured interviews for the rest",
        },
        { title: "Onboarding", text: "Documents verified, offer issued, start date confirmed" },
      ],
    },
  },

  {
    id: "contact",
    type: "contact-panel",
    variant: "with-form",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "Get started",
      title: "Send a local requirement",
      subtitle: "Tell us the role and the start date",
      align: "start",
    },
    data: { form: "job-demand-quick", showHours: true, showOffices: false },
  },

  {
    id: "cta",
    type: "cta-band",
    variant: "default",
    theme: "inverse",
    spacing: "default",
    data: {
      title: "Need this service?",
      ctas: [{ kind: "popup", popup: "job-order", label: "Submit a job demand", style: "primary" }],
    },
  },
];

export const localRecruitmentSeo = {
  title: "Local recruitment in Bangladesh",
  description:
    "Permanent and contract hiring for employers operating inside Bangladesh, with practical assessment and written replacement terms.",
  noIndex: false,
};
