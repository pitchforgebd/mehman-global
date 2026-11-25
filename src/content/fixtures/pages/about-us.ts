import { doc, li, p, ul } from "@/content/fixtures/richtext";
import type { SectionInput } from "@/sections/section";

/**
 * About Us — docs/03 section 3.2.
 *
 * Original copy written for this project. The identity is real (licence
 * RL-2337, BAIRA membership); the figures, the leadership name and the group
 * structure are placeholders the client confirms before launch.
 */
export const aboutUsSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "with-image",
    theme: "default",
    spacing: "default",
    data: {
      eyebrow: "About us",
      title: "A licensed recruiting agency, run from Dhaka",
      intro:
        "Mehman Global Services recruits, trade-tests and documents workers in Bangladesh and mobilises them to employers across the Gulf and Malaysia, under Government recruiting licence RL-2337.",
      media: {
        brief: "Office exterior or reception, Banani Dhaka",
        ratio: "4/3",
        src: "/img/intro-office.jpg",
        alt: "The Banani head office team in a meeting",
      },
      badges: [
        { label: "Licence", value: "RL-2337" },
        { label: "Member", value: "BAIRA" },
      ],
      ctas: [],
      showBreadcrumb: true,
    },
  },

  {
    id: "story",
    type: "rich-split",
    variant: "image-right",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "Who we are", title: "One team holds the file", align: "start" },
    data: {
      media: {
        brief: "Coordinator with an employer, Dhaka office",
        ratio: "4/3",
        src: "/img/card-leadership.jpg",
        alt: "A meeting around a boardroom table",
      },
      body: [
        "We work directly with employers rather than through a chain of intermediaries. A demand letter is read by the same team that sources against it, tests the candidates, runs the documentation and reports the arrival.",
        "That is the whole proposition, and it is also why we can say how long a file will take. Most of the delay in overseas recruitment is not work — it is a file waiting on a handover.",
      ],
      bullets: [
        "Government recruiting licence RL-2337",
        "BAIRA member agency",
        "Six active deployment corridors",
        "Trade testing at our own Dhaka centre",
      ],
      badges: [],
      cta: {
        kind: "page",
        pageId: "legal-documents",
        label: "See our licences",
        style: "secondary",
      },
    },
  },

  {
    id: "approach",
    type: "rich-text",
    variant: "two-column",
    theme: "muted",
    spacing: "default",
    heading: {
      eyebrow: "How we think about it",
      title: "Recruitment is a documentation business",
      align: "start",
    },
    data: {
      blocks: [
        {
          title: "Strategic recruitment",
          body: doc(
            p(
              "An employer does not need more CVs. They need the right trade, at the grade they tested for, on the date they planned the work around.",
            ),
            p(
              "So we start at the demand letter and work backwards: what has to be true on the day the crew lands, and what has to happen, in order, for that to be true.",
            ),
          ),
        },
        {
          title: "Quality, training and client satisfaction",
          body: doc(
            p(
              "Every candidate is tested against the employer's own criteria before travel, and briefed on the contract, the site and the country before they fly.",
            ),
            ul(
              li("Practical trade tests, recorded and shared"),
              li("GAMCA medical and attestation handled in house"),
              li("Pre-departure briefing on contract terms"),
              li("An arrival report back to the employer"),
            ),
          ),
        },
      ],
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
      subtitle: "Six stages, each with a named owner and a date",
      align: "start",
    },
    data: {
      steps: [
        {
          title: "Requirement analysis",
          text: "Trades, headcount, salary and contract terms agreed in writing before sourcing starts",
        },
        {
          title: "Sourcing and talent acquisition",
          text: "Candidates drawn from our own district networks and prior deployment records",
        },
        {
          title: "Screening and shortlisting",
          text: "Documents, experience and medical history checked before anyone is put forward",
        },
        {
          title: "Interview and skill testing",
          text: "Practical testing at the assessment centre, in person or recorded for the employer",
        },
        {
          title: "Documentation and medical",
          text: "Passport, GAMCA medical, attestation and contract signing handled in house",
        },
        {
          title: "Visa processing and deployment",
          text: "Visa stamping, pre-departure briefing and ticketing against an agreed departure window",
        },
      ],
    },
  },

  {
    id: "figures",
    type: "stats",
    variant: "strip",
    theme: "default",
    spacing: "compact",
    data: {
      items: [
        { value: 12400, display: "12,400", label: "Workers deployed", unconfirmed: true },
        { value: 18, display: "18", label: "Years licensed", unconfirmed: true },
        { value: 6, display: "6", label: "Active corridors", unconfirmed: false },
        { value: 340, display: "340", label: "Employer partners", unconfirmed: true },
      ],
      credentials: [],
      footnote: "Figures marked to confirm are placeholders pending the client's own records.",
    },
  },

  {
    id: "mission",
    type: "mission-vision",
    variant: "default",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "What we are for", title: "Mission and vision", align: "start" },
    data: {
      mission: {
        title: "Our mission",
        body: "To place Bangladeshi workers in jobs that match the skills they actually have, on terms that were agreed in writing before anyone travelled — and to be the single party answerable for that from the demand letter to the arrival report.",
      },
      vision: {
        title: "Our vision",
        body: "A recruitment process an employer does not have to supervise, and a worker does not have to gamble on: tested, documented, briefed, and accountable at every stage.",
      },
      values: [
        {
          icon: "licence",
          title: "Licensed and accountable",
          text: "The licence number is on every document we issue",
        },
        {
          icon: "assessment",
          title: "Tested, not claimed",
          text: "A certificate is a claim; a recorded practical test is evidence",
        },
        {
          icon: "partnership",
          title: "One point of contact",
          text: "A named coordinator for the whole file",
        },
      ],
    },
  },

  {
    id: "leader",
    type: "leader-message",
    variant: "default",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "From the management",
      title: "A note from the managing director",
      align: "start",
    },
    data: {
      media: {
        brief: "Portrait of the managing director",
        ratio: "3/4",
      },
      name: "Name to be confirmed",
      title: "Managing Director",
      message: doc(
        p(
          "When we started this agency, the complaint we heard from employers was always the same: the paperwork arrived, the people arrived, and the two did not describe each other.",
        ),
        p(
          "We built the business around closing that gap. Our own assessment centre, our own documentation desk, and one coordinator who stays with a file from the first demand letter to the arrival report.",
        ),
        p(
          "If you are an employer reading this, ask us for a trade test record before you ask us for a price. That is the part that decides whether the mobilisation works.",
        ),
      ),
      signoff: "Managing Director, Mehman Global Services",
    },
  },

  {
    id: "group",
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
    id: "map",
    type: "map-embed",
    variant: "default",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "Find us", title: "Head office", align: "start" },
    data: { officeId: "dhaka", height: 420 },
  },

  {
    id: "cta",
    type: "cta-band",
    variant: "default",
    theme: "inverse",
    spacing: "default",
    data: {
      title: "We're here to help",
      text: "Send the trades and headcount, and a coordinator replies within one working day.",
      ctas: [
        { kind: "page", pageId: "contact-us", label: "Contact the team", style: "primary" },
        {
          kind: "popup",
          popup: "job-order",
          label: "Submit a job demand",
          style: "secondary",
        },
      ],
    },
  },
];

export const aboutUsSeo = {
  title: "About Mehman Global Services",
  description:
    "A Government-licensed Bangladeshi recruiting agency (RL-2337) that sources, trade-tests and documents workers in Dhaka for employers across the Gulf and Malaysia.",
  noIndex: false,
};
