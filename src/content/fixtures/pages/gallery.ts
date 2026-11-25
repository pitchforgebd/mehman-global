import type { SectionInput } from "@/sections/section";

/**
 * Gallery — docs/03 section 3.3.
 *
 * Every image carries alt text, and the demo photographs stand in for the
 * client's own: the captions say what each group will show so the page can be
 * judged before the real pictures exist.
 */
export const gallerySections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "default",
    theme: "default",
    spacing: "compact",
    data: {
      eyebrow: "Visual journey",
      title: "Inside the work",
      intro:
        "Assessment sessions, departures and the people who run them. Replaced with the client's own photographs before launch.",
      ctas: [],
      badges: [],
      showBreadcrumb: true,
    },
  },

  {
    id: "jump",
    type: "anchor-nav",
    variant: "default",
    theme: "muted",
    spacing: "none",
    data: {
      links: [
        { label: "Client visits", anchor: "client-visits" },
        { label: "Our team", anchor: "our-team" },
        { label: "Departures", anchor: "departures" },
        { label: "Assessment sessions", anchor: "assessments" },
      ],
    },
  },

  {
    id: "visits",
    type: "image-gallery",
    variant: "grid",
    theme: "default",
    spacing: "default",
    anchor: "client-visits",
    heading: {
      eyebrow: "Client visits",
      title: "Hosting employers and delegates",
      subtitle: "Employers who came to witness testing before signing a demand letter",
      align: "start",
    },
    data: {
      lightbox: true,
      images: [
        {
          src: "/img/card-leadership.jpg",
          alt: "A meeting around a boardroom table",
          caption: "Employer briefing, Dhaka office",
        },
        {
          src: "/img/intro-office.jpg",
          alt: "A team meeting in an office",
          caption: "Operations review",
        },
        {
          src: "/img/card-skilled.jpg",
          alt: "Two engineers reviewing drawings on site",
          caption: "Technical walkthrough",
        },
      ],
    },
  },

  {
    id: "team",
    type: "image-gallery",
    variant: "masonry",
    theme: "muted",
    spacing: "default",
    anchor: "our-team",
    heading: { eyebrow: "Our team", title: "Planning a mobilisation", align: "start" },
    data: {
      lightbox: true,
      images: [
        {
          src: "/img/intro-office.jpg",
          alt: "Staff working at desks",
          caption: "Documentation desk",
        },
        {
          src: "/img/card-leadership.jpg",
          alt: "A planning meeting",
          caption: "Weekly corridor review",
        },
      ],
    },
  },

  {
    id: "departures",
    type: "card-grid",
    variant: "image",
    theme: "default",
    spacing: "default",
    anchor: "departures",
    heading: {
      eyebrow: "Departures",
      title: "Batches by destination",
      subtitle: "Placeholder batches pending the client's deployment records",
      align: "start",
    },
    data: {
      columns: 3,
      cards: [
        {
          media: {
            brief: "Batch departure, Saudi Arabia",
            ratio: "4/3",
            src: "/img/reach-gulf.jpg",
            alt: "An industrial plant at dusk",
          },
          tag: "Saudi Arabia",
          title: "Riyadh and Dammam",
          text: "Construction and facility management crews",
        },
        {
          media: {
            brief: "Batch departure, UAE",
            ratio: "4/3",
            src: "/img/card-construction.jpg",
            alt: "A construction site with heavy works",
          },
          tag: "UAE",
          title: "Dubai and Abu Dhabi",
          text: "Welding, fabrication and MEP trades",
        },
        {
          media: {
            brief: "Batch departure, Malaysia",
            ratio: "4/3",
            src: "/img/reach-malaysia.jpg",
            alt: "Warehouse and manufacturing operations",
          },
          tag: "Malaysia",
          title: "Kuala Lumpur and Johor",
          text: "Manufacturing and plantation placements",
        },
      ],
    },
  },

  {
    id: "assessments",
    type: "image-gallery",
    variant: "grid",
    theme: "muted",
    spacing: "default",
    anchor: "assessments",
    heading: {
      eyebrow: "Assessment",
      title: "Client-led testing sessions",
      subtitle: "Trade tests run against the employer's own criteria, witnessed and recorded",
      align: "start",
    },
    data: {
      lightbox: true,
      images: [
        {
          src: "/img/card-welding.jpg",
          alt: "A welder at work with sparks flying",
          caption: "Welding test, 6G position",
        },
        {
          src: "/img/hero-trade-test.jpg",
          alt: "Arc welding in a workshop",
          caption: "Assessment centre, Dhaka",
        },
        {
          src: "/img/ind-mechanical.jpg",
          alt: "A worker in a hard hat at a machine",
          caption: "Mechanical fitting test",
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
      title: "Send a requirement, or send a CV",
      ctas: [
        {
          kind: "popup",
          popup: "job-order",
          label: "Clients requirement submit",
          style: "primary",
        },
        { kind: "popup", popup: "cv", label: "Candidate CV submission", style: "secondary" },
      ],
    },
  },
];

export const gallerySeo = {
  title: "Gallery",
  description:
    "Assessment sessions, employer visits and batch departures at Mehman Global Services, Dhaka.",
  noIndex: false,
};
