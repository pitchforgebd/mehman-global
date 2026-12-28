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
 *
 * The order is the approved design's (D-167). The films and the quotes stay in
 * the page, hidden, because their content is a placeholder until the client
 * supplies the real thing.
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
          title: "The crew that lands is the crew you approved",
          intro:
            "We recruit, trade-test and document workers in Dhaka, then mobilise them to employers across the Gulf and Malaysia",
          image: "/img/hero-worker.jpg",
          ctas: [jobDemand, cv],
        },
        {
          title: "Tested against your criteria, before anyone flies",
          intro:
            "Practical trade tests are run at our Dhaka centre and witnessed by the employer, so the skill level on site matches the one signed off on paper",
          image: "/img/hero-welding.jpg",
          ctas: [
            {
              kind: "page",
              pageId: "assessment-and-testing-services",
              label: "See how testing works",
              style: "primary",
            },
          ],
        },
        {
          title: "Six corridors, one team holding the file",
          intro:
            "From the signed demand letter through medical, attestation and visa stamping to the arrival report, handled by our own staff rather than sub-agents",
          image: "/img/hero-departure.jpg",
          ctas: [
            { kind: "page", pageId: "contact-us", label: "Talk to the team", style: "primary" },
          ],
        },
      ],
    },
  },

  {
    id: "manifest",
    type: "stats",
    variant: "band",
    theme: "default",
    spacing: "none",
    data: {
      credentials: [
        { label: "Government recruiting licence", value: "RL-2337" },
        { label: "Member agency", value: "BAIRA" },
      ],
      items: [
        { value: 6, display: "6 corridors", label: "The Gulf and Malaysia", unconfirmed: false },
        {
          value: 1,
          display: "1 coordinator",
          label: "Named for the whole file",
          unconfirmed: false,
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
        brief: "An interview or a signing at the Dhaka office",
        ratio: "4/3",
        src: "/img/interview-handshake.jpg",
        alt: "An employer shaking hands with a candidate",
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
          media: {
            brief: "An industrial plant",
            ratio: "4/3",
            src: "/img/reach-gulf.jpg",
            alt: "An industrial plant",
          },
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
          media: {
            brief: "A textile worker at a machine",
            ratio: "4/3",
            src: "/img/local-textile-worker.jpg",
            alt: "A textile worker at a machine",
          },
          title: "Local recruitment",
          text: "Permanent and contract hiring for employers operating inside Bangladesh",
          link: { kind: "page", pageId: "local-recruitment", label: "View service", style: "link" },
        },
        {
          icon: "construction",
          media: {
            brief: "A site engineer in a hard hat reading a tablet",
            ratio: "4/3",
            src: "/img/ind-mechanical.jpg",
            alt: "A site engineer in a hard hat reading a tablet",
          },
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
          media: {
            brief: "A chef plating food in a kitchen",
            ratio: "4/3",
            src: "/img/card-hospitality.jpg",
            alt: "A chef plating food in a kitchen",
          },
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
          media: {
            brief: "A welder at work under a face shield",
            ratio: "4/3",
            src: "/img/video-tradetest.jpg",
            alt: "A welder at work under a face shield",
          },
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
          media: {
            brief: "Three people reviewing papers at a table",
            ratio: "4/3",
            src: "/img/exec-meeting.jpg",
            alt: "Three people reviewing papers at a table",
          },
          title: "Executive search",
          text: "Confidential headhunting for supervisory, engineering and leadership roles",
          link: { kind: "page", pageId: "executive-search", label: "View service", style: "link" },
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
      source: "job-categories",
      columns: 4,
      cards: [
        {
          media: {
            brief: "Welder at work, site or test bay",
            ratio: "4/3",
            src: "/img/card-welding.jpg",
            alt: "A welder at work",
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
      actions: [
        {
          kind: "url",
          href: "/job-categories",
          label: "View more categories",
          style: "secondary",
        },
        { ...cv, style: "primary" },
      ],
    },
  },

  {
    id: "for-employers",
    type: "card-grid",
    variant: "image",
    theme: "muted",
    spacing: "default",
    anchor: "employers",
    heading: {
      eyebrow: "For employers, clients and investors",
      title: "Crews ready for your site",
      subtitle: "Every crew is tested against your own criteria before it travels",
      align: "start",
    },
    data: {
      source: "for-employers",
      columns: 4,
      cards: [
        {
          media: {
            brief: "Welding crew at work",
            ratio: "4/3",
            src: "/img/trade-test.jpg",
            alt: "Arc welding in a workshop",
          },
          title: "Welding and fabrication crews",
          text: "Certified welders, fabricators and fitters, tested on your acceptance criteria before they travel",
        },
        {
          media: {
            brief: "General labour crew on site",
            ratio: "4/3",
            src: "/img/site-crew.jpg",
            alt: "A construction crew in safety vests",
          },
          title: "Skilled and general labour",
          text: "Workers for construction, manufacturing and logistics, in small teams or large batches",
        },
        {
          media: {
            brief: "An employer meeting",
            ratio: "4/3",
            src: "/img/exec-handshake.jpg",
            alt: "Two people shaking hands by an office window",
          },
          title: "Corporate partnership",
          text: "One licensed agency and one named coordinator for all your hiring from Bangladesh",
        },
        {
          media: {
            brief: "Plant or pipeline project",
            ratio: "4/3",
            src: "/img/ind-oilgas.jpg",
            alt: "Large plant pipework",
          },
          title: "Oil and gas crews",
          text: "Pipefitters, welders and mechanical trades for plants and pipeline projects",
        },
      ],
      actions: [
        {
          kind: "url",
          href: "/for-employers",
          label: "View all solutions",
          style: "secondary",
        },
        jobDemand,
      ],
    },
  },

  {
    id: "process",
    type: "process-steps",
    variant: "cards",
    theme: "default",
    spacing: "default",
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
    theme: "muted",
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
        src: "/img/trade-test.jpg",
        alt: "Arc welding in a workshop",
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
        "Each corridor is a live employer relationship with its own documentation route, not a market we hope to enter. Choose a country to submit your CV.",
      align: "start",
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
    id: "gallery",
    type: "image-gallery",
    variant: "masonry",
    theme: "muted",
    spacing: "default",
    anchor: "gallery",
    heading: {
      eyebrow: "Gallery",
      title: "Inside the work",
      subtitle: "Assessment sessions, site work and the people who run them",
      align: "start",
    },
    data: {
      source: "dashboard",
      homeOnly: true,
      images: [
        {
          src: "/img/card-skilled.jpg",
          alt: "Reading drawings on site",
          caption: "Reading drawings on site",
        },
        {
          src: "/img/local-textile-team.jpg",
          alt: "Production team in a factory",
          caption: "Production team in a factory",
        },
        {
          src: "/img/video-briefing.jpg",
          alt: "Briefing over site drawings",
          caption: "Briefing over site drawings",
        },
        {
          src: "/img/card-bulk.jpg",
          alt: "Construction site from above",
          caption: "Construction site from above",
        },
        {
          src: "/img/ind-manufacturing.jpg",
          alt: "Metal casting at a plant",
          caption: "Metal casting at a plant",
        },
        { src: "/img/reach-malaysia.jpg", alt: "Warehouse floor", caption: "Warehouse floor" },
        { src: "/img/ind-oilgas.jpg", alt: "Plant pipework", caption: "Plant pipework" },
      ],
      cta: { kind: "page", pageId: "gallery", label: "View full gallery", style: "secondary" },
    },
  },

  {
    id: "partners",
    type: "logo-wall",
    variant: "grid",
    theme: "default",
    spacing: "default",
    anchor: "trusted",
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
    id: "consultation",
    type: "contact-panel",
    variant: "with-form",
    theme: "muted",
    spacing: "default",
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
    id: "closing",
    type: "cta-band",
    variant: "default",
    theme: "default",
    spacing: "compact",
    data: {
      title: "Have a requirement to fill?",
      text: "Send the trades and headcount and a coordinator replies within one working day.",
      ctas: [
        jobDemand,
        { kind: "page", pageId: "contact-us", label: "Contact us", style: "secondary" },
      ],
    },
  },

  {
    id: "videos",
    type: "video-gallery",
    variant: "grid",
    theme: "muted",
    spacing: "compact",
    isVisible: false,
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
    id: "testimonials",
    type: "testimonials",
    variant: "carousel",
    theme: "muted",
    spacing: "default",
    isVisible: false,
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
        {
          quote:
            "We witnessed the trade tests ourselves and signed off the shortlist before anyone booked a flight.",
          name: "Technical manager",
          role: "Placeholder quote",
          company: "Oil and gas contractor",
        },
        {
          quote:
            "The medical and attestation steps ran in parallel, so the first batch left six weeks after the demand letter.",
          name: "Mobilisation manager",
          role: "Placeholder quote",
          company: "Facility management company",
        },
        {
          quote:
            "Every worker had been briefed on the contract terms before arrival, and none of them disputed anything on site.",
          name: "Site manager",
          role: "Placeholder quote",
          company: "Building contractor",
        },
      ],
    },
  },
];

export const homeSections: Section[] = parseSections(raw);
