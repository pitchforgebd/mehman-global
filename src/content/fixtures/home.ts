import { parseSections, type Section, type SectionInput } from "@/sections/section";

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
 *
 * Links are stored by intent, not as hrefs: `popup` for the two conversion
 * actions, `page` for an internal destination resolved by id at render time
 * (docs/04 section 3).
 */
const cv = { kind: "popup", popup: "cv", label: "Submit your CV", style: "secondary" } as const;
const jobDemand = {
  kind: "popup",
  popup: "job-order",
  label: "Submit a job demand",
  style: "primary",
} as const;

/**
 * Written in the schema's *input* shape, then parsed. Parsing applies every
 * zod default (so an omitted `badges` really becomes `[]`) and fails loudly at
 * module load if a fixture is malformed, rather than rendering a blank band.
 */
const raw: SectionInput[] = [
  {
    id: "hero",
    type: "hero-slider",
    variant: "default",
    theme: "inverse",
    spacing: "none",
    data: {
      autoplaySeconds: 8,
      slides: [
        {
          routeFrom: "DAC",
          routeTo: "RUH",
          title: "The crew that lands is the crew you approved",
          intro:
            "We recruit, trade-test and document workers in Dhaka, then mobilise them to employers across the Gulf and Malaysia",
          image: "/img/hero-construction.jpg",
          ctas: [jobDemand, cv],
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
          image: "/img/hero-trade-test.jpg",
          ctas: [
            {
              kind: "page",
              pageId: "assessment-and-testing-services",
              label: "See how testing works",
              style: "primary",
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
            { kind: "page", pageId: "contact-us", label: "Talk to the team", style: "primary" },
          ],
          badges: [],
        },
      ],
    },
  },

  {
    id: "manifest",
    type: "stats",
    variant: "band",
    theme: "inverse",
    spacing: "none",
    data: {
      items: [
        { value: 12400, display: "12,400", label: "Workers deployed", unconfirmed: true },
        { value: 18, display: "18", label: "Years licensed", unconfirmed: true },
        { value: 6, display: "6", label: "Active corridors", unconfirmed: false },
        { value: 340, display: "340", label: "Employer partners", unconfirmed: true },
      ],
      credentials: [
        { label: "Licence", value: "RL-2337" },
        { label: "Member", value: "BAIRA" },
      ],
      footnote: "Figures marked to confirm are placeholders pending the client's own records.",
    },
  },

  {
    id: "services",
    type: "card-grid",
    variant: "icon",
    theme: "muted",
    spacing: "default",
    anchor: "services",
    heading: {
      eyebrow: "What we do",
      title: "Recruitment, testing and deployment",
      subtitle:
        "Six services, each run end to end from the Dhaka office so one team is answerable for the whole file",
      align: "start",
    },
    data: {
      columns: 3,
      cards: [
        {
          icon: "deployment",
          title: "Overseas recruitment",
          text: "Sourcing, documentation and mobilisation to employers in the Gulf and Malaysia",
          link: {
            kind: "page",
            pageId: "overseas-recruitment",
            label: "View service",
            style: "link",
          },
        },
        {
          icon: "recruitment",
          title: "Local recruitment",
          text: "Permanent and contract hiring for employers operating inside Bangladesh",
          link: { kind: "page", pageId: "local-recruitment", label: "View service", style: "link" },
        },
        {
          icon: "construction",
          title: "Construction manpower",
          text: "Trade-tested crews for civil, structural and infrastructure projects",
          link: {
            kind: "page",
            pageId: "construction-manpower-solutions",
            label: "View service",
            style: "link",
          },
        },
        {
          icon: "hospitality",
          title: "Hospitality and facility",
          text: "Catering, housekeeping and facility teams for hotels, camps and contracts",
          link: {
            kind: "page",
            pageId: "hospitality-facility-management",
            label: "View service",
            style: "link",
          },
        },
        {
          icon: "assessment",
          title: "Assessment and testing",
          text: "Trade tests against the employer's own criteria, recorded before travel",
          link: {
            kind: "page",
            pageId: "assessment-and-testing-services",
            label: "View service",
            style: "link",
          },
        },
        {
          icon: "corporate",
          title: "Executive search",
          text: "Confidential headhunting for supervisory, engineering and leadership roles",
          link: { kind: "page", pageId: "executive-search", label: "View service", style: "link" },
        },
      ],
    },
  },

  {
    id: "intro",
    type: "rich-split",
    variant: "image-right",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "Who we are",
      title: "A licensed recruiting agency, run from Dhaka",
      align: "start",
    },
    data: {
      media: {
        brief: "Office exterior or reception, Banani Dhaka",
        ratio: "4/3",
        src: "/img/intro-office.jpg",
        alt: "The Banani head office team in a meeting",
      },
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
      cta: { kind: "page", pageId: "about-us", label: "About the company", style: "secondary" },
    },
  },

  {
    id: "process",
    type: "process-steps",
    variant: "cards",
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
    id: "capability",
    type: "rich-split",
    variant: "image-left",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "How we work",
      title: "Testing before travel, not paperwork after arrival",
      align: "start",
    },
    data: {
      media: {
        brief: "Trade test in progress, welding bay",
        ratio: "4/3",
        src: "/img/card-welding.jpg",
        alt: "A welder at work, sparks flying",
        caption: "Trade test record TT-2026-0418 — verified",
      },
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
        kind: "page",
        pageId: "overseas-recruitment",
        label: "See the deployment process",
        style: "secondary",
      },
    },
  },

  {
    id: "corridors",
    type: "route-network",
    variant: "cards",
    theme: "inverse",
    spacing: "default",
    anchor: "corridors",
    heading: {
      eyebrow: "Where we deploy",
      title: "Active corridors",
      subtitle:
        "Each corridor is a live employer relationship with its own documentation route, not a market we hope to enter",
      align: "start",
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
    variant: "with-image",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "Why employers stay",
      title: "The file is handled once, by one team",
      subtitle:
        "Most delays in overseas recruitment come from handovers between agents, sub-agents and medical centres. We removed the handovers.",
      align: "start",
    },
    data: {
      media: {
        brief: "Coordinator with an employer, Dhaka office",
        ratio: "4/3",
        src: "/img/card-leadership.jpg",
        alt: "A meeting around a boardroom table",
      },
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
    id: "for-candidates",
    type: "card-grid",
    variant: "image",
    theme: "default",
    spacing: "default",
    anchor: "categories",
    heading: {
      eyebrow: "For job seekers",
      title: "Open categories",
      subtitle: "Submit a CV once and we match it against live demands as they come in",
      align: "start",
    },
    data: {
      columns: 4,
      cards: [
        {
          media: {
            brief: "Welder at work, site or test bay",
            ratio: "4/3",
            src: "/img/hero-trade-test.jpg",
            alt: "Arc welding in a workshop",
          },
          title: "Welding and fabrication",
          text: "6G and 3G certified welders, fabricators and fitters",
          link: { ...cv, style: "link" },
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
          link: { ...cv, style: "link" },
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
          link: { ...cv, style: "link" },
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
          link: { ...cv, style: "link" },
        },
      ],
    },
  },

  {
    id: "industries",
    type: "card-grid",
    variant: "compact",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Sectors", title: "Industries we serve", align: "start" },
    data: {
      columns: 4,
      cards: [
        {
          icon: "construction",
          title: "Construction",
          media: {
            brief: "Construction sector tile",
            ratio: "4/3",
            src: "/img/ind-construction.jpg",
            alt: "",
          },
          text: "Civil, structural, finishing",
        },
        {
          icon: "oilAndGas",
          title: "Oil and gas",
          media: {
            brief: "Oil and gas sector tile",
            ratio: "4/3",
            src: "/img/ind-oilgas.jpg",
            alt: "",
          },
          text: "Shutdown and plant support",
        },
        {
          icon: "engineering",
          title: "Mechanical and civil",
          media: {
            brief: "Mechanical sector tile",
            ratio: "4/3",
            src: "/img/ind-mechanical.jpg",
            alt: "",
          },
          text: "Fitters, fabricators, QC",
        },
        {
          icon: "hospitality",
          title: "Hospitality",
          media: {
            brief: "Hospitality sector tile",
            ratio: "4/3",
            src: "/img/ind-hospitality.jpg",
            alt: "",
          },
          text: "Hotels, camps, catering",
        },
        {
          icon: "cleaning",
          title: "Facility management",
          media: {
            brief: "Facility sector tile",
            ratio: "4/3",
            src: "/img/ind-facility.jpg",
            alt: "",
          },
          text: "Cleaning and maintenance",
        },
        {
          icon: "logistics",
          title: "Logistics",
          media: {
            brief: "Logistics sector tile",
            ratio: "4/3",
            src: "/img/ind-logistics.jpg",
            alt: "",
          },
          text: "Drivers, warehouse, yard",
        },
        {
          icon: "healthcare",
          title: "Healthcare support",
          media: {
            brief: "Healthcare sector tile",
            ratio: "4/3",
            src: "/img/ind-healthcare.jpg",
            alt: "",
          },
          text: "Attendants and auxiliaries",
        },
        {
          icon: "manufacturing",
          title: "Manufacturing",
          media: {
            brief: "Manufacturing sector tile",
            ratio: "4/3",
            src: "/img/ind-manufacturing.jpg",
            alt: "",
          },
          text: "Production and assembly",
        },
      ],
    },
  },

  {
    id: "videos",
    type: "video-gallery",
    variant: "grid",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "See the process",
      title: "Trade tests and departures on film",
      subtitle: "Videos load only when you press play, so the page stays light",
      align: "start",
    },
    data: {
      videos: [
        {
          youtubeId: "ysz5S6PUM-U",
          title: "Welding trade test, assessment centre",
          poster: "/img/video-tradetest.jpg",
          duration: "2:14",
          available: false,
        },
        {
          youtubeId: "ysz5S6PUM-U",
          title: "Pre-departure briefing, batch for Riyadh",
          poster: "/img/video-briefing.jpg",
          duration: "3:40",
          available: false,
        },
        {
          youtubeId: "ysz5S6PUM-U",
          title: "Arrival and onboarding on site",
          poster: "/img/video-arrival.jpg",
          duration: "1:52",
          available: false,
        },
      ],
    },
  },

  {
    id: "partners",
    type: "logo-wall",
    variant: "marquee",
    theme: "default",
    spacing: "compact",
    heading: { eyebrow: "Trusted by", title: "Employers we deploy to", align: "start" },
    data: {
      logos: [
        { name: "Al Noor Contracting", src: "/img/logos/al-noor.svg" },
        { name: "Gulf Marine Works", src: "/img/logos/gulf-marine.svg" },
        { name: "Desert Rock Civil", src: "/img/logos/desert-rock.svg" },
        { name: "Pearl Facility Services", src: "/img/logos/pearl-facility.svg" },
        { name: "Nakheel Catering", src: "/img/logos/nakheel-catering.svg" },
        { name: "Arabian Steel Fabrication", src: "/img/logos/arabian-steel.svg" },
        { name: "Delta MEP", src: "/img/logos/delta-mep.svg" },
        { name: "Seaboard Logistics", src: "/img/logos/seaboard-logistics.svg" },
        { name: "Orchid Hospitality Group", src: "/img/logos/orchid-hospitality.svg" },
        { name: "Pioneer Plant Services", src: "/img/logos/pioneer-plant.svg" },
      ],
      note: "Placeholder marks, drawn for layout. Replaced with the client's real partner logos before launch.",
    },
  },

  {
    id: "testimonials",
    type: "testimonials",
    variant: "carousel",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "Client feedback",
      title: "What employers say",
      subtitle: "Placeholder quotes. Replaced with attributed client statements before launch.",
      align: "start",
    },
    data: {
      autoplaySeconds: 7,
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
    id: "sister-concerns",
    type: "logo-wall",
    variant: "grid",
    theme: "muted",
    spacing: "compact",
    heading: { eyebrow: "Group", title: "Sister concerns", align: "start" },
    data: {
      logos: [
        { name: "Mehman Travels", src: "/img/logos/mehman-travels.svg" },
        { name: "Mehman Training Institute", src: "/img/logos/mehman-training.svg" },
        { name: "Mehman Trade Testing", src: "/img/logos/mehman-testing.svg" },
        { name: "Mehman Logistics", src: "/img/logos/mehman-logistics.svg" },
      ],
      note: "Placeholder marks, drawn for layout, pending the client's group structure.",
    },
  },

  {
    id: "consultation",
    type: "contact-panel",
    variant: "with-form",
    theme: "inverse",
    spacing: "default",
    backgroundImage: "/img/parallax-contact.jpg",
    anchor: "consultation",
    heading: {
      eyebrow: "Get started",
      title: "Request a consultation",
      subtitle: "Send the trades and headcount and a coordinator replies within one working day",
      align: "start",
    },
    data: { form: "consultation", showHours: true, showOffices: false },
  },

  {
    id: "map",
    type: "map-embed",
    variant: "default",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "Find us", title: "Head office", align: "start" },
    data: { officeId: "dhaka", height: 420 },
  },
];

export const homeSections: Section[] = parseSections(raw);
