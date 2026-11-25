import { doc, li, p, ul } from "@/content/fixtures/richtext";
import type { SectionInput } from "@/sections/section";

/** Assessment & Testing Services — docs/03 section 3.7. */
export const assessmentTestingSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "with-image",
    theme: "default",
    spacing: "default",
    data: {
      eyebrow: "Service",
      title: "Assessment and testing",
      intro:
        "Practical trade tests against your own acceptance criteria, witnessed or recorded, before anybody books a ticket.",
      media: {
        brief: "Trade test in progress, welding bay",
        ratio: "4/3",
        src: "/img/card-welding.jpg",
        alt: "A welder at work with sparks flying",
        caption: "Trade test record TT-2026-0418 — verified",
      },
      ctas: [{ kind: "page", pageId: "contact-us", label: "Arrange a test", style: "primary" }],
      badges: [{ label: "Centre", value: "Dhaka" }],
      showBreadcrumb: true,
    },
  },

  {
    id: "intro",
    type: "rich-text",
    variant: "narrow",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Why it exists", title: "A certificate is a claim", align: "start" },
    data: {
      blocks: [
        {
          body: doc(
            p(
              "Most disputes on site trace back to a skill gap nobody checked. The paperwork was complete; the test was not.",
            ),
            p("A recorded practical test closes that gap, and it contains four things:"),
            ul(
              li("Your acceptance criteria, written down before the test"),
              li("Who witnessed it, and where"),
              li("The result per check, not a single pass or fail"),
              li("A reference you can quote back to us afterwards"),
            ),
            p("It costs a day. Replacing a worker who cannot do the job costs a mobilisation."),
          ),
        },
      ],
    },
  },

  {
    id: "edge",
    type: "card-grid",
    variant: "icon",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "The edge", title: "What the service gives you", align: "start" },
    data: {
      columns: 4,
      cards: [
        {
          icon: "assessment",
          title: "Your criteria",
          text: "Tested against your standard, not a generic one",
        },
        {
          icon: "interview",
          title: "Witnessed or recorded",
          text: "Attend in person, or receive the recording",
        },
        {
          icon: "demandLetter",
          title: "A written record",
          text: "Per-check results with a reference number",
        },
        {
          icon: "partnership",
          title: "Open to third parties",
          text: "Available to employers we are not recruiting for",
        },
      ],
    },
  },

  {
    id: "sectors",
    type: "card-grid",
    variant: "image",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "What we test", title: "Assessment sectors", align: "start" },
    data: {
      columns: 3,
      cards: [
        {
          media: {
            brief: "Welding test bay",
            ratio: "4/3",
            src: "/img/hero-trade-test.jpg",
            alt: "Arc welding in a workshop",
          },
          title: "Welding and fabrication",
          text: "6G, 3G and plate, with visual and bend checks",
        },
        {
          media: {
            brief: "Mechanical fitting test",
            ratio: "4/3",
            src: "/img/ind-mechanical.jpg",
            alt: "A worker in a hard hat at a machine",
          },
          title: "Mechanical",
          text: "Fitters, machinists and maintenance technicians",
        },
        {
          media: {
            brief: "Civil trades test",
            ratio: "4/3",
            src: "/img/ind-construction.jpg",
            alt: "Urban construction in progress",
          },
          title: "Civil construction",
          text: "Masonry, steel fixing and shuttering",
        },
        {
          media: {
            brief: "Electrical test bench",
            ratio: "4/3",
            src: "/img/ind-oilgas.jpg",
            alt: "Plant pipework",
          },
          title: "Electrical",
          text: "Industrial and building wiring, panel work",
        },
        {
          media: {
            brief: "Cleaning and facility assessment",
            ratio: "4/3",
            src: "/img/ind-facility.jpg",
            alt: "Facility staff at work in a building",
          },
          title: "Cleaning services",
          text: "Method, chemical handling and room standards",
        },
        {
          media: {
            brief: "Catering assessment",
            ratio: "4/3",
            src: "/img/card-hospitality.jpg",
            alt: "A chef plating food in a kitchen",
          },
          title: "Catering",
          text: "Practical cooking trials against a set menu",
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
    heading: { eyebrow: "How it runs", title: "Five stages", align: "start" },
    data: {
      steps: [
        {
          title: "Speak to us",
          text: "Tell us the trade, the grade and what the job actually demands",
        },
        {
          title: "We source",
          text: "Candidates drawn from our district networks and prior records",
        },
        { title: "Analyse", text: "Practical testing against the criteria you signed off" },
        {
          title: "Introductions",
          text: "Shortlist with the test record attached to each candidate",
        },
        { title: "Support", text: "Documentation and deployment, if you want us to carry it on" },
      ],
    },
  },
];

export const assessmentTestingSeo = {
  title: "Trade assessment and testing services",
  description:
    "Practical trade tests at our Dhaka centre, run against the employer's own acceptance criteria and recorded before travel.",
  noIndex: false,
};
