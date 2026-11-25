import type { SectionInput } from "@/sections/section";

/** Letter of Appreciation — docs/03 section 3.6. */
export const letterOfAppreciationSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "default",
    theme: "default",
    spacing: "compact",
    data: {
      eyebrow: "Recognition",
      title: "Letters of appreciation",
      intro:
        "Letters sent to us by employers and partner bodies after a mobilisation. Published with their permission.",
      ctas: [{ kind: "anchor", anchor: "documents", label: "View documents", style: "primary" }],
      badges: [],
      showBreadcrumb: true,
    },
  },

  {
    id: "figures",
    type: "stats",
    variant: "cards",
    theme: "muted",
    spacing: "compact",
    data: {
      items: [
        { value: 6, display: "6", label: "Letters published", unconfirmed: true },
        { value: 2026, display: "2026", label: "Most recent", unconfirmed: true },
        { value: 4, display: "4", label: "Partner recognitions", unconfirmed: true },
        { value: 5, display: "5", label: "Countries covered", unconfirmed: true },
      ],
      credentials: [],
      footnote: "Placeholder figures pending the client's own records.",
    },
  },

  {
    id: "documents",
    type: "document-gallery",
    variant: "stacked",
    theme: "default",
    spacing: "default",
    anchor: "documents",
    heading: { eyebrow: "The letters", title: "What employers wrote", align: "start" },
    data: {
      groups: [
        {
          title: "Employer letters",
          items: [
            {
              title: "Letter of appreciation, Gulf contractor",
              issuer: "Employer name withheld",
              year: "2026",
              pages: [
                {
                  src: "/img/docs/appreciation.svg",
                  alt: "Placeholder scan of a letter of appreciation",
                },
              ],
              note: "Placeholder scan.",
            },
            {
              title: "Letter of appreciation, facility services group",
              issuer: "Employer name withheld",
              year: "2025",
              pages: [
                {
                  src: "/img/docs/appreciation.svg",
                  alt: "Placeholder scan of a letter of appreciation",
                },
              ],
              note: "Placeholder scan.",
            },
            {
              title: "Recognition, association body",
              issuer: "Issuer to be confirmed",
              year: "2025",
              pages: [
                {
                  src: "/img/docs/appreciation.svg",
                  alt: "Placeholder scan of a recognition certificate",
                },
              ],
              note: "Placeholder scan.",
            },
          ],
        },
      ],
    },
  },

  {
    id: "cta",
    type: "cta-band",
    variant: "statement",
    theme: "inverse",
    spacing: "default",
    data: {
      title: "The work these letters describe is the work on offer",
      ctas: [{ kind: "popup", popup: "job-order", label: "Submit a job demand", style: "primary" }],
    },
  },
];

export const letterOfAppreciationSeo = {
  title: "Letters of appreciation",
  description:
    "Letters sent to Mehman Global Services by employers and partner bodies after completed mobilisations.",
  noIndex: false,
};
