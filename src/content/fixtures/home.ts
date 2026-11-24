import { type z } from "zod";

import { sectionSchema, type Section } from "@/sections/schemas";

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
/**
 * Written in the schema's *input* shape, then parsed. Parsing applies every
 * zod default (so an omitted `badges` really becomes `[]`) and fails loudly at
 * module load if a fixture is malformed, rather than rendering a blank band.
 */
const raw: z.input<typeof sectionSchema>[] = [
  {
    id: "hero",
    type: "hero-slider",
    envelope: { theme: "inverse", spacing: "none" },
    data: {
      autoplaySeconds: 8,
      slides: [
        {
          routeFrom: "DAC",
          routeTo: "RUH",
          title: "The crew that lands is the crew you approved",
          intro:
            "We recruit, trade-test and document workers in Dhaka, then mobilise them to employers across the Gulf and Malaysia",
          image: "/img/hero-trade-test.jpg",
          ctas: [
            {
              label: "Submit a job demand",
              href: "/job-order-form",
              style: "primary",
              newTab: false,
            },
            {
              label: "Submit your CV",
              href: "/candidate-cv-form",
              style: "secondary",
              newTab: false,
            },
          ],
          badges: [
            { label: "Licence", value: "RL-2337" },
            { label: "Member", value: "BAIRA" },
          ],
        },
        {
          routeFrom: "DAC",
          routeTo: "DXB",
          title: "Tested against your criteria, before anyone flies",
          intro:
            "Practical trade tests are run at our Dhaka centre and witnessed by the employer, so the skill level on site matches the one signed off on paper",
          image: "/img/hero-construction.jpg",
          ctas: [
            {
              label: "See how testing works",
              href: "/assessment-and-testing-services",
              style: "primary",
              newTab: false,
            },
          ],
          badges: [{ label: "Centre", value: "Dhaka" }],
        },
        {
          routeFrom: "DAC",
          routeTo: "DOH",
          title: "Six corridors, one team holding the file",
          intro:
            "From the signed demand letter through medical, attestation and visa stamping to the arrival report, handled by our own staff rather than sub-agents",
          image: "/img/hero-departure.jpg",
          ctas: [
            { label: "Talk to the team", href: "/contact-us", style: "primary", newTab: false },
          ],
          badges: [],
        },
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
    id: "intro",
    type: "rich-split",
    envelope: {
      theme: "default",
      spacing: "default",
      heading: {
        eyebrow: "Who we are",
        title: "A licensed recruiting agency, run from Dhaka",
        align: "start",
      },
    },
    data: {
      media: {
        brief: "Office exterior or reception, Banani Dhaka",
        ratio: "4/3",
        src: "/img/intro-office.jpg",
        alt: "The Banani head office team in a meeting",
      },
      mediaSide: "right",
      body: [
        "Mehman Global Services holds recruiting licence RL-2337 from the Government of Bangladesh and is a member of BAIRA. Every worker we place is sourced, tested and documented by our own staff.",
        "We work directly with employers rather than through intermediaries, which is what lets us hold one file from the demand letter through to the arrival report.",
      ],
      bullets: [
        "Government recruiting licence RL-2337",
        "BAIRA member agency",
        "Six active deployment corridors",
      ],
      badges: [{ label: "Licence", value: "RL-2337" }],
      cta: { label: "About the company", href: "/about-us", style: "secondary", newTab: false },
    },
  },

  {
    id: "capability",
    type: "rich-split",
    envelope: {
      theme: "default",
      spacing: "default",
      heading: {
        eyebrow: "How we work",
        title: "Testing before travel, not paperwork after arrival",
        align: "start",
      },
    },
    data: {
      media: { brief: "Trade test in progress, welding bay", ratio: "4/3" },
      visual: "record",
      mediaSide: "left",
      body: [
        "Most disputes on site trace back to a skill gap nobody checked. We run practical trade tests against the employer's own criteria and record them, so the crew that boards is the crew that was approved.",
      ],
      bullets: [
        "Practical testing recorded for the employer",
        "GAMCA medical and attestation handled in house",
        "Pre-departure briefing on contract and site",
        "Named coordinator for the whole file",
      ],
      cta: {
        label: "See the deployment process",
        href: "/overseas-recruitment",
        style: "secondary",
        newTab: false,
      },
    },
  },

  {
    id: "for-candidates",
    type: "image-card-grid",
    envelope: {
      theme: "default",
      spacing: "default",
      heading: {
        eyebrow: "For job seekers",
        title: "Open categories",
        subtitle: "Submit a CV once and we match it against live demands as they come in",
        align: "start",
      },
    },
    data: {
      columns: 4,
      cards: [
        {
          media: {
            brief: "Welder at work, site or test bay",
            ratio: "4/3",
            src: "/img/card-welding.jpg",
            alt: "A welder working with sparks flying",
          },
          title: "Welding and fabrication",
          text: "6G and 3G certified welders, fabricators and fitters",
          href: "/candidate-cv-form",
        },
        {
          media: {
            brief: "Civil construction crew on site",
            ratio: "4/3",
            src: "/img/card-construction.jpg",
            alt: "A construction worker in hi-vis and a hard hat",
          },
          title: "Civil and construction",
          text: "Masons, steel fixers, carpenters, scaffolders",
          href: "/candidate-cv-form",
        },
        {
          media: {
            brief: "Warehouse or logistics yard",
            ratio: "4/3",
            src: "/img/card-logistics.jpg",
            alt: "Workers in a warehouse aisle",
          },
          title: "Logistics and warehousing",
          text: "Drivers, storekeepers, forklift operators",
          href: "/candidate-cv-form",
        },
        {
          media: {
            brief: "Hotel or camp catering team",
            ratio: "4/3",
            src: "/img/card-hospitality.jpg",
            alt: "A chef plating food in a kitchen",
          },
          title: "Hospitality and catering",
          text: "Cooks, stewards, housekeeping and camp staff",
          href: "/candidate-cv-form",
        },
      ],
    },
  },

  {
    id: "for-employers",
    type: "image-card-grid",
    envelope: {
      theme: "muted",
      spacing: "default",
      heading: {
        eyebrow: "For employers and clients",
        title: "What we mobilise",
        subtitle:
          "Tell us the trades and headcount and we come back with availability and test dates",
        align: "start",
      },
    },
    data: {
      columns: 3,
      cards: [
        {
          media: {
            brief: "Large site crew at shift change",
            ratio: "4/3",
            src: "/img/card-bulk.jpg",
            alt: "A large construction site with heavy works",
          },
          tag: "Bulk",
          title: "Bulk mobilisation",
          text: "Staged departures against a single demand letter, with batch tracking",
          href: "/bulk-requirement",
        },
        {
          media: {
            brief: "Supervisor reviewing drawings on site",
            ratio: "4/3",
            src: "/img/card-skilled.jpg",
            alt: "Two engineers reviewing drawings on site",
          },
          title: "Skilled trades",
          text: "Trade-tested crews for civil, mechanical, electrical and MEP scopes",
          href: "/construction-manpower-solutions",
        },
        {
          media: {
            brief: "Interview or boardroom meeting",
            ratio: "4/3",
            src: "/img/card-leadership.jpg",
            alt: "A meeting around a boardroom table",
          },
          tag: "Confidential",
          title: "Supervisory and leadership",
          text: "Headhunting for site management, engineering and operations roles",
          href: "/executive-search",
        },
      ],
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
      theme: "inverse",
      spacing: "default",
      backgroundImage: "/img/parallax-process.jpg",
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
      theme: "inverse",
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
          image: "/img/reach-gulf.jpg",
          cities: ["Riyadh", "Dammam", "Jeddah"],
          trades: "Construction, facility management, catering",
          since: "2011",
        },
        {
          country: "Qatar",
          code: "DOH",
          image: "/img/card-bulk.jpg",
          cities: ["Doha"],
          trades: "Civil works, hospitality, security",
          since: "2013",
        },
        {
          country: "United Arab Emirates",
          code: "DXB",
          image: "/img/card-construction.jpg",
          cities: ["Dubai", "Abu Dhabi"],
          trades: "Welding and fabrication, MEP, logistics",
          since: "2012",
        },
        {
          country: "Kuwait",
          code: "KWI",
          image: "/img/ind-logistics.jpg",
          cities: ["Kuwait City"],
          trades: "Cleaning services, general labour",
          since: "2016",
        },
        {
          country: "Oman",
          code: "MCT",
          image: "/img/ind-oilgas.jpg",
          cities: ["Muscat", "Sohar"],
          trades: "Oil and gas support, mechanical",
          since: "2018",
        },
        {
          country: "Malaysia",
          code: "KUL",
          image: "/img/reach-malaysia.jpg",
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
    id: "global-potential",
    type: "image-card-grid",
    envelope: {
      theme: "muted",
      spacing: "default",
      heading: {
        eyebrow: "Reach",
        title: "Where our placements land",
        align: "start",
      },
    },
    data: {
      columns: 3,
      cards: [
        {
          media: {
            brief: "Gulf construction skyline or site panorama",
            ratio: "4/3",
            src: "/img/reach-gulf.jpg",
            alt: "An industrial plant at dusk",
          },
          tag: "Gulf",
          title: "Middle East presence",
          text: "Saudi Arabia, UAE, Qatar, Kuwait and Oman, with documentation routes for each",
          href: "/overseas-recruitment",
        },
        {
          media: {
            brief: "Manufacturing floor, South East Asia",
            ratio: "4/3",
            src: "/img/reach-malaysia.jpg",
            alt: "Warehouse and manufacturing operations",
          },
          tag: "ASEAN",
          title: "Malaysia corridor",
          text: "Manufacturing, plantation and construction under the current arrangement",
          href: "/overseas-recruitment",
        },
        {
          media: {
            brief: "Dhaka office team at work",
            ratio: "4/3",
            src: "/img/reach-local.jpg",
            alt: "An interview panel seated together",
          },
          tag: "Local",
          title: "Inside Bangladesh",
          text: "Permanent and contract hiring for employers operating locally",
          href: "/local-recruitment",
        },
      ],
    },
  },

  {
    id: "industries",
    type: "industry-grid",
    envelope: {
      theme: "muted",
      spacing: "default",
      heading: {
        eyebrow: "Sectors",
        title: "Industries we serve",
        align: "start",
      },
    },
    data: {
      items: [
        {
          icon: "construction",
          name: "Construction",
          image: "/img/ind-construction.jpg",
          text: "Civil, structural, finishing",
        },
        {
          icon: "oilAndGas",
          name: "Oil and gas",
          image: "/img/ind-oilgas.jpg",
          text: "Shutdown and plant support",
        },
        {
          icon: "engineering",
          name: "Mechanical and civil",
          image: "/img/ind-mechanical.jpg",
          text: "Fitters, fabricators, QC",
        },
        {
          icon: "hospitality",
          name: "Hospitality",
          image: "/img/ind-hospitality.jpg",
          text: "Hotels, camps, catering",
        },
        {
          icon: "cleaning",
          name: "Facility management",
          image: "/img/ind-facility.jpg",
          text: "Cleaning and maintenance",
        },
        {
          icon: "logistics",
          name: "Logistics",
          image: "/img/ind-logistics.jpg",
          text: "Drivers, warehouse, yard",
        },
        {
          icon: "healthcare",
          name: "Healthcare support",
          image: "/img/ind-healthcare.jpg",
          text: "Attendants and auxiliaries",
        },
        {
          icon: "manufacturing",
          name: "Manufacturing",
          image: "/img/ind-manufacturing.jpg",
          text: "Production and assembly",
        },
      ],
    },
  },

  {
    id: "videos",
    type: "video-gallery",
    envelope: {
      theme: "default",
      spacing: "default",
      heading: {
        eyebrow: "See the process",
        title: "Trade tests and departures on film",
        subtitle: "Videos load only when you press play, so the page stays light",
        align: "start",
      },
    },
    data: {
      videos: [
        {
          youtubeId: "ysz5S6PUM-U",
          title: "Welding trade test, assessment centre",
          poster: "/img/video-tradetest.jpg",
          duration: "2:14",
        },
        {
          youtubeId: "ysz5S6PUM-U",
          title: "Pre-departure briefing, batch for Riyadh",
          poster: "/img/video-briefing.jpg",
          duration: "3:40",
        },
        {
          youtubeId: "ysz5S6PUM-U",
          title: "Arrival and onboarding on site",
          poster: "/img/video-arrival.jpg",
          duration: "1:52",
        },
      ],
    },
  },

  {
    id: "partners",
    type: "logo-wall",
    envelope: {
      theme: "default",
      spacing: "default",
      heading: {
        eyebrow: "Trusted by",
        title: "Employers we deploy to",
        align: "start",
      },
    },
    data: {
      variant: "marquee",
      logos: [
        { name: "Al Noor Contracting" },
        { name: "Gulf Marine Works" },
        { name: "Desert Rock Civil" },
        { name: "Pearl Facility Services" },
        { name: "Nakheel Catering" },
        { name: "Arabian Steel Fabrication" },
        { name: "Delta MEP" },
        { name: "Seaboard Logistics" },
        { name: "Orchid Hospitality Group" },
        { name: "Pioneer Plant Services" },
      ],
      note: "Placeholder names. Replaced with the client's real partner logos before launch.",
    },
  },

  {
    id: "sister-concerns",
    type: "logo-wall",
    envelope: {
      theme: "muted",
      spacing: "compact",
      heading: { eyebrow: "Group", title: "Sister concerns", align: "start" },
    },
    data: {
      variant: "grid",
      logos: [
        { name: "Mehman Travels" },
        { name: "Mehman Training Institute" },
        { name: "Mehman Trade Testing" },
        { name: "Mehman Logistics" },
      ],
      note: "Placeholder names pending the client's group structure.",
    },
  },

  {
    id: "testimonials",
    type: "testimonials",
    envelope: {
      theme: "default",
      spacing: "default",
      heading: {
        eyebrow: "Client feedback",
        title: "What employers say",
        subtitle: "Placeholder quotes. Replaced with attributed client statements before launch.",
        align: "start",
      },
    },
    data: {
      items: [
        {
          quote:
            "The welders arrived at the certification level we tested for, which is not something we had been able to rely on before.",
          name: "Project manager",
          role: "Placeholder quote",
          company: "Gulf contractor",
        },
        {
          quote:
            "Documentation came back complete the first time, so the mobilisation did not slip.",
          name: "HR manager",
          role: "Placeholder quote",
          company: "Facility services group",
        },
        {
          quote: "One coordinator handled the whole batch, so we always knew who to call.",
          name: "Operations lead",
          role: "Placeholder quote",
          company: "Construction group",
        },
      ],
    },
  },

  {
    id: "consultation",
    type: "contact-panel",
    envelope: {
      theme: "inverse",
      spacing: "default",
      backgroundImage: "/img/parallax-contact.jpg",
      heading: {
        eyebrow: "Get started",
        title: "Request a consultation",
        subtitle: "Send the trades and headcount and a coordinator replies within one working day",
        align: "start",
      },
    },
    data: {
      form: "consultation",
      phone: "+880 1700 000000",
      email: "info@mehmanglobal.com",
      hours: "Sun to Thu, 9:00 to 18:00",
    },
  },

  {
    id: "map",
    type: "map-embed",
    envelope: {
      theme: "default",
      spacing: "default",
      heading: { eyebrow: "Find us", title: "Head office", align: "start" },
    },
    data: {
      query: "Banani, Dhaka, Bangladesh",
      address: "House 42, Road 11, Banani, Dhaka 1213, Bangladesh",
      height: 420,
    },
  },
];

export const homeSections: Section[] = raw.map((section) => sectionSchema.parse(section));
