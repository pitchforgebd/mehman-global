import type { Section } from "@/sections/schemas";

/**
 * Home page content — docs/03 section 3.1.
 *
 * Fixture data read through the content layer, so Phase 4 can swap the source
 * for the database without touching a single section component.
 *
 * Copy rules in force here (docs/09 section 2 and the unslop copy pass):
 * concrete facts over adjectives, no hype vocabulary, sentence case, and no
 * trailing period on a heading, label, button or single-sentence subhead.
 *
 * Every figure the client has not confirmed carries `unconfirmed: true` and is
 * marked on screen. These are material claims for a licensed agency.
 */
export const homeSections: Section[] = [
  {
    id: "hero",
    type: "hero",
    envelope: { theme: "default", spacing: "none" },
    data: {
      eyebrowFrom: "DAC",
      eyebrowTo: "RUH",
      title: "The crew that lands is the crew you approved",
      intro:
        "Mehman Global Services recruits, trade-tests and documents workers in Dhaka, then mobilises them to employers across the Gulf and Malaysia",
      ctas: [
        { label: "Submit a job demand", href: "/job-order-form", style: "primary", newTab: false },
        { label: "Submit your CV", href: "/candidate-cv-form", style: "secondary", newTab: false },
      ],
      badges: [
        { label: "Licence", value: "RL-2337" },
        { label: "Member", value: "BAIRA" },
      ],
    },
  },

  {
    id: "manifest",
    type: "stats",
    envelope: { theme: "default", spacing: "none" },
    data: {
      items: [
        {
          value: 12400,
          display: "12,400",
          label: "Workers deployed",
          unconfirmed: true,
        },
        { value: 18, display: "18", label: "Years licensed", unconfirmed: true },
        { value: 6, display: "6", label: "Active corridors", unconfirmed: false },
        { value: 340, display: "340", label: "Employer partners", unconfirmed: true },
      ],
      footnote:
        "Figures marked to confirm are placeholders pending the client's own records, and are removed before launch.",
    },
  },

  {
    id: "services",
    type: "card-grid",
    envelope: {
      theme: "muted",
      spacing: "default",
      heading: {
        eyebrow: "What we do",
        title: "Recruitment, testing and deployment",
        subtitle:
          "Six services, each run end to end from the Dhaka office so one team is answerable for the whole file",
        align: "start",
      },
    },
    data: {
      columns: 3,
      cards: [
        {
          icon: "deployment",
          title: "Overseas recruitment",
          text: "Sourcing, documentation and mobilisation to employers in the Gulf and Malaysia",
          href: "/overseas-recruitment",
        },
        {
          icon: "recruitment",
          title: "Local recruitment",
          text: "Permanent and contract hiring for employers operating inside Bangladesh",
          href: "/local-recruitment",
        },
        {
          icon: "construction",
          title: "Construction manpower",
          text: "Trade-tested crews for civil, structural and infrastructure projects",
          href: "/construction-manpower-solutions",
        },
        {
          icon: "hospitality",
          title: "Hospitality and facility",
          text: "Catering, housekeeping and facility teams for hotels, camps and contracts",
          href: "/hospitality-facility-management",
        },
        {
          icon: "assessment",
          title: "Assessment and testing",
          text: "Trade tests against the employer's own criteria, recorded before travel",
          href: "/assessment-and-testing-services",
        },
        {
          icon: "corporate",
          title: "Executive search",
          text: "Confidential headhunting for supervisory, engineering and leadership roles",
          href: "/executive-search",
        },
      ],
    },
  },

  {
    id: "process",
    type: "process-steps",
    envelope: {
      theme: "default",
      spacing: "default",
      heading: {
        eyebrow: "How a demand is filled",
        title: "From demand letter to departure",
        subtitle:
          "Six stages, each with a named owner and a date, tracked against the signed demand letter",
        align: "start",
      },
    },
    data: {
      steps: [
        {
          title: "Requirement analysis",
          text: "Trades, headcount, salary and contract terms agreed in writing before sourcing starts",
        },
        {
          title: "Sourcing",
          text: "Candidates drawn from our own district networks and prior deployment records",
        },
        {
          title: "Screening and shortlist",
          text: "Documents, experience and medical history checked before anyone is put forward",
        },
        {
          title: "Trade test and interview",
          text: "Practical testing at the assessment centre, in person or recorded for the employer",
        },
        {
          title: "Documentation and medical",
          text: "Passport, GAMCA medical, attestation and contract signing handled in house",
        },
        {
          title: "Visa and deployment",
          text: "Visa stamping, pre-departure briefing and ticketing against an agreed departure window",
        },
      ],
    },
  },

  {
    id: "corridors",
    type: "route-network",
    envelope: {
      theme: "muted",
      spacing: "default",
      heading: {
        eyebrow: "Where we deploy",
        title: "Active corridors",
        subtitle:
          "Each corridor is a live employer relationship with its own documentation route, not a market we hope to enter",
        align: "start",
      },
    },
    data: {
      origin: { code: "DAC", city: "Dhaka" },
      corridors: [
        {
          country: "Saudi Arabia",
          code: "RUH",
          cities: ["Riyadh", "Dammam", "Jeddah"],
          trades: "Construction, facility management, catering",
          since: "2011",
        },
        {
          country: "Qatar",
          code: "DOH",
          cities: ["Doha"],
          trades: "Civil works, hospitality, security",
          since: "2013",
        },
        {
          country: "United Arab Emirates",
          code: "DXB",
          cities: ["Dubai", "Abu Dhabi"],
          trades: "Welding and fabrication, MEP, logistics",
          since: "2012",
        },
        {
          country: "Kuwait",
          code: "KWI",
          cities: ["Kuwait City"],
          trades: "Cleaning services, general labour",
          since: "2016",
        },
        {
          country: "Oman",
          code: "MCT",
          cities: ["Muscat", "Sohar"],
          trades: "Oil and gas support, mechanical",
          since: "2018",
        },
        {
          country: "Malaysia",
          code: "KUL",
          cities: ["Kuala Lumpur", "Johor"],
          trades: "Manufacturing, plantation, construction",
          since: "2022",
        },
      ],
    },
  },

  {
    id: "why-us",
    type: "feature-list",
    envelope: {
      theme: "default",
      spacing: "default",
      heading: {
        eyebrow: "Why employers stay",
        title: "The file is handled once, by one team",
        subtitle:
          "Most delays in overseas recruitment come from handovers between agents, sub-agents and medical centres. We removed the handovers.",
        align: "start",
      },
    },
    data: {
      items: [
        {
          icon: "licence",
          title: "Licensed by the Government of Bangladesh",
          text: "Recruiting licence RL-2337, and a member of BAIRA. The licence number is on every document we issue",
        },
        {
          icon: "assessment",
          title: "Trade tested before travel",
          text: "Practical testing against the employer's criteria, so the skill level on site matches the one approved on paper",
        },
        {
          icon: "demandLetter",
          title: "Terms agreed in writing first",
          text: "Salary, hours, accommodation, insurance and ticketing settled in the demand letter before sourcing begins",
        },
        {
          icon: "certificate",
          title: "Documentation in house",
          text: "Passport, medical, attestation and visa stamping run by our own staff rather than passed to sub-agents",
        },
        {
          icon: "training",
          title: "Pre-departure briefing",
          text: "Every worker is briefed on the contract, the site and the country before they fly",
        },
        {
          icon: "phone",
          title: "One point of contact",
          text: "A named coordinator for the whole file, from the demand letter to the arrival report",
        },
      ],
    },
  },

  {
    id: "closing",
    type: "cta-band",
    envelope: { theme: "inverse", spacing: "default" },
    data: {
      title: "Tell us the trades and the headcount",
      text: "Send a demand and we respond within one working day with availability, test dates and an indicative departure window.",
      ctas: [
        { label: "Submit a job demand", href: "/job-order-form", style: "primary", newTab: false },
        { label: "Talk to the team", href: "/contact-us", style: "secondary", newTab: false },
      ],
    },
  },
];
