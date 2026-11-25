import type { SectionInput } from "@/sections/section";

/** Hospitality & Facility Management — docs/03 section 3.7. */
export const hospitalityFacilitySections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "with-image",
    theme: "default",
    spacing: "default",
    data: {
      eyebrow: "Service",
      title: "Hospitality and facility management",
      intro:
        "Catering, housekeeping and facility teams for hotels, camps and contract sites, trained on the standard they will be held to.",
      media: {
        brief: "Hotel or camp catering team at work",
        ratio: "4/3",
        src: "/img/card-hospitality.jpg",
        alt: "A chef plating food in a kitchen",
      },
      ctas: [
        { kind: "popup", popup: "job-order", label: "Submit a requirement", style: "primary" },
        { kind: "page", pageId: "contact-us", label: "Talk to us", style: "secondary" },
      ],
      badges: [
        { label: "Licence", value: "RL-2337" },
        { label: "Member", value: "BAIRA" },
        { label: "Testing", value: "Dhaka centre" },
      ],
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
      title: "Service roles are judged by hour, not by CV",
      align: "start",
    },
    data: {
      media: {
        brief: "Facility team at work",
        ratio: "4/3",
        src: "/img/ind-facility.jpg",
        alt: "Facility staff at work in a building",
      },
      body: [
        "A kitchen or a housekeeping floor shows a hiring mistake within a shift. So we assess these roles practically — a cook cooks, a housekeeper makes a room — and we brief every worker on the service standard of the specific site before they travel.",
      ],
      bullets: [
        "Cooks, stewards, housekeeping and laundry",
        "Camp catering and facility maintenance teams",
        "Practical assessment before shortlist",
        "Site standards briefed before departure",
      ],
      badges: [],
      cta: { kind: "popup", popup: "job-order", label: "Send a requirement", style: "secondary" },
    },
  },

  {
    id: "features",
    type: "card-grid",
    variant: "icon",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Key features", title: "What is included", align: "start" },
    data: {
      columns: 4,
      cards: [
        {
          icon: "hospitality",
          title: "Kitchen brigade",
          text: "Chefs, cooks, kitchen helpers and stewards",
        },
        {
          icon: "cleaning",
          title: "Housekeeping",
          text: "Room attendants, laundry and public-area staff",
        },
        {
          icon: "security",
          title: "Facility support",
          text: "Maintenance, security and grounds teams",
        },
        {
          icon: "training",
          title: "Pre-departure training",
          text: "Service standards and site rules before travel",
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
      title: "Staffing a camp, a hotel or a contract?",
      ctas: [
        { kind: "popup", popup: "job-order", label: "Submit a requirement", style: "primary" },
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
    id: "why",
    type: "card-grid",
    variant: "numbered",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Why choose us", title: "Three things that decide this", align: "start" },
    data: {
      columns: 3,
      cards: [
        {
          title: "Assessed on the task",
          text: "Service roles are tested practically, not interviewed about",
        },
        {
          title: "Briefed on your standard",
          text: "Every site runs differently; the worker is told how yours runs",
        },
        {
          title: "Replaced on written terms",
          text: "If a placement does not hold, the terms for replacing it already exist",
        },
      ],
    },
  },

  {
    id: "process",
    type: "process-steps",
    variant: "horizontal",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "How it runs", title: "Four stages", align: "start" },
    data: {
      steps: [
        {
          title: "Requirement",
          text: "Roles, shifts, accommodation and service standard agreed in writing",
        },
        { title: "Assessment", text: "Practical trials for kitchen and housekeeping roles" },
        { title: "Documentation", text: "Medical, attestation and visa handled by our own desk" },
        {
          title: "Deployment",
          text: "Briefing on the site's standard, then departure and arrival report",
        },
      ],
    },
  },

  {
    id: "standards",
    type: "rich-split",
    variant: "image-left",
    theme: "muted",
    spacing: "default",
    heading: {
      eyebrow: "Service standards",
      title: "What we brief before anyone travels",
      align: "start",
    },
    data: {
      media: {
        brief: "Pre-departure briefing session",
        ratio: "4/3",
        src: "/img/video-briefing.jpg",
        alt: "A worker reading documents",
      },
      body: [
        "Most complaints about service staff overseas are not about skill. They are about an expectation nobody stated: shift patterns, grooming standards, how to escalate, what the site considers finished work.",
      ],
      bullets: [
        "Shift patterns and reporting lines",
        "Grooming, uniform and hygiene standards",
        "Escalation route when something goes wrong",
      ],
      badges: [],
    },
  },

  {
    id: "faq",
    type: "faq",
    variant: "default",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "Questions", title: "What operators ask", align: "start" },
    data: {
      items: [
        {
          question: "Can you supply a full kitchen brigade at once?",
          answer:
            "Yes. Brigades are assessed as a set where the employer wants them to work as one, because a kitchen is a team before it is a list of job titles.",
        },
        {
          question: "Do workers arrive knowing our service standard?",
          answer:
            "They arrive knowing what you have told us. Send the standard — shift patterns, grooming, escalation — and it goes into the pre-departure briefing.",
        },
        {
          question: "What about camp catering in remote locations?",
          answer:
            "That is a large part of this corridor. We brief candidates honestly about accommodation and isolation before they accept, which is what keeps people on contract.",
        },
      ],
    },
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

export const hospitalityFacilitySeo = {
  title: "Hospitality and facility management staffing",
  description:
    "Catering, housekeeping and facility teams from Bangladesh for hotels, camps and contract sites, assessed practically before travel.",
  noIndex: false,
};
