import type { SectionInput } from "@/sections/section";

/** Contact Us — docs/03 section 3.9. */
export const contactUsSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "default",
    theme: "default",
    spacing: "compact",
    data: {
      eyebrow: "Contact",
      title: "Talk to a coordinator",
      intro:
        "Send a requirement, a CV, or a question. Messages reach a named coordinator, not a shared inbox.",
      ctas: [],
      badges: [{ label: "Licence", value: "RL-2337" }],
      showBreadcrumb: true,
    },
  },

  {
    id: "form",
    type: "contact-panel",
    variant: "with-form",
    theme: "default",
    spacing: "default",
    anchor: "consultation",
    heading: {
      eyebrow: "Get in touch",
      title: "Send a message",
      subtitle: "A coordinator replies within one working day",
      align: "start",
    },
    data: { form: "contact", showHours: true, showOffices: false },
  },

  {
    id: "offices",
    type: "offices",
    variant: "cards",
    theme: "muted",
    spacing: "default",
    heading: {
      eyebrow: "Where we are",
      title: "Offices",
      subtitle: "Head office in Dhaka, with representation across the corridors we serve",
      align: "start",
    },
    data: { mode: "all", officeIds: [] },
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

export const contactUsSeo = {
  title: "Contact us",
  description:
    "Contact Mehman Global Services in Banani, Dhaka — phone, email and the offices across the corridors we deploy to.",
  noIndex: false,
};
