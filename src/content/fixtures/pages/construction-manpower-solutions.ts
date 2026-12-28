import type { SectionInput } from "@/sections/section";
import { OFFICE_PHONE_HREF } from "@/sections/link";

/** Construction Manpower Solutions — docs/03 section 3.7. */
export const constructionManpowerSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "with-image",
    theme: "default",
    spacing: "default",
    data: {
      eyebrow: "Service",
      title: "Construction manpower solutions",
      intro:
        "Trade-tested crews for civil, structural and infrastructure projects, mobilised against your programme rather than ours.",
      media: {
        brief: "Construction crew at work on site",
        ratio: "4/3",
        src: "/img/ind-construction.jpg",
        alt: "Urban construction in progress",
      },
      ctas: [
        { kind: "popup", popup: "job-order", label: "Request a quote", style: "primary" },
        { kind: "page", pageId: "contact-us", label: "Talk to us", style: "secondary" },
      ],
      badges: [
        { label: "Licence", value: "RL-2337" },
        { label: "Testing", value: "Dhaka centre" },
      ],
      showBreadcrumb: true,
    },
  },

  {
    id: "sectors",
    type: "feature-list",
    variant: "two-column",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Scopes we crew", title: "Where these crews work", align: "start" },
    data: {
      items: [
        {
          icon: "construction",
          title: "Civil and structural",
          text: "Masons, steel fixers, shuttering carpenters, general labour",
        },
        {
          icon: "welding",
          title: "Welding and fabrication",
          text: "6G and 3G certified welders, fabricators, fitters",
        },
        {
          icon: "electrical",
          title: "MEP",
          text: "Electricians, plumbers, HVAC technicians and helpers",
        },
        {
          icon: "scaffolding",
          title: "Access and finishing",
          text: "Scaffolders, painters, tilers and finishing trades",
        },
      ],
    },
  },

  {
    id: "why",
    type: "card-grid",
    variant: "numbered",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "Why us",
      title: "What you get that you would not otherwise",
      align: "start",
    },
    data: {
      columns: 3,
      cards: [
        {
          title: "Tested to your criteria",
          text: "Not to a generic standard — to the acceptance criteria your QC team writes",
        },
        {
          title: "Staged against your programme",
          text: "Departures phased so the crew arrives when the work does",
        },
        {
          title: "Documented safety induction",
          text: "Site rules and PPE covered before departure, not on the first morning",
        },
      ],
    },
  },

  {
    id: "process",
    type: "process-steps",
    variant: "cards",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "How it runs", title: "Four stages", align: "start" },
    data: {
      steps: [
        {
          title: "Skill assessment",
          text: "Practical testing against your acceptance criteria, recorded",
        },
        {
          title: "Safety induction",
          text: "Site rules, PPE and reporting covered before departure",
        },
        { title: "Mobilization", text: "Staged departures tracked against the programme dates" },
        {
          title: "Performance monitoring",
          text: "Arrival report, then a check-in at the end of the first month",
        },
      ],
    },
  },

  {
    id: "safety",
    type: "feature-list",
    variant: "checklist",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "Compliance", title: "Safety and documentation", align: "start" },
    data: {
      items: [
        { icon: "security", title: "PPE and site induction briefed before travel", text: "" },
        { icon: "certificate", title: "Trade certificates verified, not just collected", text: "" },
        { icon: "licence", title: "Contracts attested before departure", text: "" },
        { icon: "healthcare", title: "GAMCA medical completed and recorded", text: "" },
        { icon: "demandLetter", title: "Terms re-read to the worker at the briefing", text: "" },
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
      title: "Need this service?",
      text: "Send the trades, the headcount and the programme dates.",
      ctas: [
        { kind: "popup", popup: "job-order", label: "Request a quote", style: "primary" },
        { kind: "url", href: OFFICE_PHONE_HREF, label: "Call the desk", style: "secondary" },
      ],
    },
  },

  {
    id: "related",
    type: "related-services",
    variant: "default",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "Also available", title: "Other services", align: "start" },
    data: { mode: "auto", serviceIds: [], count: 3 },
  },

  {
    id: "contact",
    type: "contact-panel",
    variant: "with-form",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Get started", title: "Send your requirement", align: "start" },
    data: { form: "job-demand-quick", showHours: true, showOffices: false },
  },

  {
    id: "faq",
    type: "faq",
    variant: "default",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "Questions", title: "What project teams ask", align: "start" },
    data: {
      items: [
        {
          question: "Can you phase departures across a programme?",
          answer:
            "Yes, and we prefer to. A single large departure usually means some of the crew sits idle on site; staged batches against your programme dates avoid that and spread the documentation load.",
        },
        {
          question: "Who writes the acceptance criteria for the trade test?",
          answer:
            "You do, and if you would rather not we will propose a set and ask you to sign it off. Either way the criteria exist in writing before anyone is tested against them.",
        },
        {
          question: "Do you supply supervisors as well as trades?",
          answer:
            "Yes. Supervisory and engineering roles are usually run through our executive search service, because the sourcing and assessment are different work.",
        },
      ],
    },
  },
];

export const constructionManpowerSeo = {
  title: "Construction manpower solutions",
  description:
    "Trade-tested civil, structural, welding and MEP crews from Bangladesh, staged against your project programme.",
  noIndex: false,
};
