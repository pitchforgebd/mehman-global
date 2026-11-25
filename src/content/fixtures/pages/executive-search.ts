import type { SectionInput } from "@/sections/section";

/** Executive Search — docs/03 section 3.7. */
export const executiveSearchSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "default",
    theme: "default",
    spacing: "default",
    data: {
      eyebrow: "Service",
      title: "Executive search",
      intro:
        "Confidential headhunting for supervisory, engineering and leadership roles, researched rather than advertised.",
      ctas: [
        {
          kind: "page",
          pageId: "contact-us",
          label: "Start a confidential search",
          style: "primary",
        },
      ],
      badges: [{ label: "Confidential", value: "By default" }],
      showBreadcrumb: true,
    },
  },

  {
    id: "overview",
    type: "rich-split",
    variant: "image-right",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "How it differs", title: "Research-led, not response-led", align: "start" },
    data: {
      media: {
        brief: "Confidential interview or boardroom meeting",
        ratio: "4/3",
        src: "/img/card-leadership.jpg",
        alt: "A meeting around a boardroom table",
      },
      body: [
        "The people worth hiring into a supervisory or engineering role are usually not applying for one. So this service starts with mapping the market — who holds the equivalent position, where, and on what terms — and approaches them directly and discreetly.",
        "Nothing is advertised, and your name is not disclosed until a candidate has agreed to a confidential conversation.",
      ],
      bullets: [
        "Market mapping before any approach",
        "Your identity withheld until the candidate is engaged",
        "Structured assessment, not a CV screen",
        "Negotiation handled on your behalf",
      ],
      badges: [],
    },
  },

  {
    id: "hubs",
    type: "route-network",
    variant: "list",
    theme: "muted",
    spacing: "default",
    heading: {
      eyebrow: "Where we look",
      title: "Talent hubs",
      subtitle: "The cities these roles are usually filled from",
      align: "start",
    },
    data: {
      origin: { code: "DAC", city: "Dhaka" },
      corridors: [
        {
          country: "United Arab Emirates",
          code: "DXB",
          cities: ["Dubai", "Abu Dhabi"],
          trades: "Project and construction management",
        },
        {
          country: "Saudi Arabia",
          code: "RUH",
          cities: ["Riyadh", "Jubail"],
          trades: "Engineering and plant leadership",
        },
        {
          country: "Qatar",
          code: "DOH",
          cities: ["Doha"],
          trades: "Facilities and operations management",
        },
        { country: "Oman", code: "MCT", cities: ["Muscat"], trades: "Oil and gas supervision" },
        {
          country: "Malaysia",
          code: "KUL",
          cities: ["Kuala Lumpur"],
          trades: "Manufacturing management",
        },
        {
          country: "Bangladesh",
          code: "CGP",
          cities: ["Chattogram"],
          trades: "Industrial and port operations",
        },
      ],
    },
  },

  {
    id: "roles",
    type: "card-grid",
    variant: "image",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "Roles", title: "What we are asked to fill", align: "start" },
    data: {
      columns: 3,
      cards: [
        {
          media: {
            brief: "Leadership meeting",
            ratio: "4/3",
            src: "/img/card-leadership.jpg",
            alt: "A meeting around a boardroom table",
          },
          title: "Leadership and C-suite",
          text: "Country managers, directors and functional heads",
        },
        {
          media: {
            brief: "Engineering management on site",
            ratio: "4/3",
            src: "/img/card-skilled.jpg",
            alt: "Two engineers reviewing drawings on site",
          },
          title: "Engineering management",
          text: "Project managers, QA/QC leads, planning engineers",
        },
        {
          media: {
            brief: "Operations supervision",
            ratio: "4/3",
            src: "/img/ind-manufacturing.jpg",
            alt: "A manufacturing floor in operation",
          },
          title: "Project operations",
          text: "Site managers, superintendents and operations leads",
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
    heading: { eyebrow: "How it runs", title: "Four stages", align: "start" },
    data: {
      steps: [
        {
          title: "Market research",
          text: "Mapping who holds the equivalent role, where, and on what terms",
        },
        {
          title: "Psychometric evaluation",
          text: "Structured assessment against the competencies the role actually needs",
        },
        {
          title: "Confidential shortlist",
          text: "Three to five candidates, with the reasoning for each",
        },
        {
          title: "Strategic negotiation",
          text: "Offer, counter-offer and notice period handled on your behalf",
        },
      ],
    },
  },

  {
    id: "figures",
    type: "stats",
    variant: "cards",
    theme: "default",
    spacing: "compact",
    data: {
      items: [
        { value: 5, display: "5", label: "Candidates per shortlist", unconfirmed: true },
        { value: 21, display: "21", label: "Days to shortlist", unconfirmed: true },
        { value: 6, display: "6", label: "Talent hubs covered", unconfirmed: false },
      ],
      credentials: [],
      footnote: "Placeholder figures pending the client's own records.",
    },
  },
];

export const executiveSearchSeo = {
  title: "Executive search and headhunting",
  description:
    "Confidential, research-led search for supervisory, engineering and leadership roles across the Gulf, Malaysia and Bangladesh.",
  noIndex: false,
};
