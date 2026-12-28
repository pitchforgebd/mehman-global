import { doc, li, p, ul } from "@/content/fixtures/richtext";
import type { SectionInput } from "@/sections/section";
import { OFFICE_PHONE_HREF } from "@/sections/link";

/** Bulk Requirement — docs/03 section 3.7. */
export const bulkRequirementSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "with-image",
    theme: "default",
    spacing: "default",
    data: {
      eyebrow: "Service",
      title: "Bulk requirement",
      intro:
        "Large headcounts against a single demand letter, staged into batches so the documentation load and the site's capacity both hold.",
      media: {
        brief: "Large site works with a sizeable crew",
        ratio: "4/3",
        src: "/img/card-bulk.jpg",
        alt: "A large construction site with heavy works",
      },
      ctas: [
        { kind: "popup", popup: "job-order", label: "Submit a bulk demand", style: "primary" },
      ],
      badges: [{ label: "Licence", value: "RL-2337" }],
      showBreadcrumb: true,
    },
  },

  {
    id: "figures",
    type: "stats",
    variant: "strip",
    theme: "muted",
    spacing: "compact",
    data: {
      items: [
        { value: 400, display: "400+", label: "Largest single demand", unconfirmed: true },
        { value: 6, display: "6", label: "Batches per mobilisation", unconfirmed: true },
        { value: 64, display: "64", label: "Districts sourced from", unconfirmed: true },
        { value: 3, display: "3", label: "Assessment lines", unconfirmed: true },
      ],
      credentials: [],
      footnote: "Placeholder figures pending the client's own records.",
    },
  },

  {
    id: "infrastructure",
    type: "feature-list",
    variant: "checklist",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "What makes volume possible",
      title: "The infrastructure behind a batch",
      align: "start",
    },
    data: {
      items: [
        {
          icon: "recruitment",
          title: "District sourcing network",
          text: "Recruiters in the districts the trades actually come from",
        },
        {
          icon: "assessment",
          title: "Parallel assessment lines",
          text: "More than one trade tested at a time, without queueing the whole batch",
        },
        {
          icon: "certificate",
          title: "In-house documentation desk",
          text: "Medical, attestation and stamping run as a pipeline, not one file at a time",
        },
        {
          icon: "training",
          title: "Group pre-departure briefings",
          text: "Batches briefed together, so nobody flies on hearsay",
        },
      ],
    },
  },

  {
    id: "logistics",
    type: "rich-text",
    variant: "narrow",
    theme: "muted",
    spacing: "default",
    heading: { eyebrow: "Logistics", title: "Why batches beat one big departure", align: "start" },
    data: {
      blocks: [
        {
          body: doc(
            p(
              "A single 400-person departure sounds efficient and rarely is. Accommodation fills faster than the site can absorb the crew, the attestation queue becomes one bottleneck, and a delay at any stage moves everybody.",
            ),
            p("Staging the same headcount into batches does three things:"),
            ul(
              li("Work starts earlier, because the first batch does not wait for the last"),
              li("A documentation delay affects one batch rather than the whole demand"),
              li("The site absorbs people at the rate it can actually induct them"),
            ),
          ),
        },
      ],
    },
  },

  {
    id: "edge",
    type: "rich-split",
    variant: "image-right",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "The difference", title: "Volume without losing the file", align: "start" },
    data: {
      media: {
        brief: "Documentation desk handling a batch",
        ratio: "4/3",
        src: "/img/intro-office.jpg",
        alt: "Staff working at desks in an office",
      },
      body: [
        "The risk in bulk recruitment is that individuals stop being individuals. A batch is still four hundred separate medicals, attestations and contracts, and the moment one is treated as a number it is the one that goes wrong at the airport.",
        "Every worker in a batch has their own tracked file, and the batch is simply a view across them.",
      ],
      bullets: [],
      badges: [],
    },
  },

  {
    id: "quote",
    type: "pull-quote",
    variant: "default",
    theme: "muted",
    spacing: "compact",
    data: {
      quote:
        "A batch is not four hundred workers. It is four hundred files that happen to be travelling together.",
    },
  },

  {
    id: "spectrum",
    type: "card-grid",
    variant: "icon",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "What we mobilise in volume",
      title: "Trades we fill at scale",
      align: "start",
    },
    data: {
      columns: 4,
      cards: [
        { icon: "welding", title: "Welders and fabricators", text: "6G, 3G and plate" },
        { icon: "construction", title: "Civil trades", text: "Masons, steel fixers, carpenters" },
        { icon: "electrical", title: "Electricians", text: "Industrial and building" },
        { icon: "plumbing", title: "Plumbers and pipefitters", text: "Site and plant" },
        { icon: "cleaning", title: "Cleaning services", text: "Facility and camp" },
        { icon: "hospitality", title: "Catering staff", text: "Cooks, helpers, stewards" },
        { icon: "logistics", title: "Drivers and operators", text: "Heavy and light licence" },
        { icon: "manufacturing", title: "Production operators", text: "Assembly and packing" },
      ],
    },
  },

  {
    id: "cta",
    type: "cta-band",
    variant: "split",
    theme: "inverse",
    spacing: "default",
    data: {
      title: "Talk through a bulk requirement",
      text: "Send the trades, the headcount and the dates, and we will come back with batch sizes and a window.",
      media: {
        brief: "Departure terminal at dusk",
        ratio: "4/3",
        src: "/img/hero-departure.jpg",
        alt: "An airport terminal at dusk",
      },
      ctas: [
        { kind: "url", href: OFFICE_PHONE_HREF, label: "Call the desk", style: "primary" },
        { kind: "popup", popup: "job-order", label: "Submit a demand", style: "secondary" },
      ],
    },
  },
];

export const bulkRequirementSeo = {
  title: "Bulk recruitment and staged mobilisation",
  description:
    "Large headcounts against a single demand letter, staged into batches so documentation and site capacity both hold.",
  noIndex: false,
};
