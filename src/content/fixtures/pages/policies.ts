import { doc, li, p, ul } from "@/content/fixtures/richtext";
import type { SectionInput } from "@/sections/section";

/**
 * Privacy Policy and Terms — docs/03 section 1.
 *
 * Required for form consent and for SEO trust. This is **placeholder policy
 * text written for layout**: it describes the practices the build actually
 * implements, but it has not been reviewed by a lawyer, and the client's
 * counsel must approve both pages before launch.
 */
const DISCLAIMER =
  "Placeholder text pending legal review. The client's counsel approves this page before launch.";

export const privacyPolicySections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "compact",
    theme: "default",
    spacing: "compact",
    data: {
      eyebrow: "Legal",
      title: "Privacy policy",
      intro: DISCLAIMER,
      ctas: [],
      badges: [],
      showBreadcrumb: true,
    },
  },
  {
    id: "body",
    type: "rich-text",
    variant: "narrow",
    theme: "default",
    spacing: "default",
    data: {
      blocks: [
        {
          title: "What we collect",
          body: doc(
            p(
              "When you submit a job demand, a CV or a message, we collect what you put in the form: your name, how to reach you, and the details of the role or the work you are looking for.",
            ),
            ul(
              li("Contact details you give us"),
              li("The contents of your enquiry or application"),
              li("Documents you choose to upload, such as a CV"),
            ),
          ),
        },
        {
          title: "What we do with it",
          body: doc(
            p(
              "We use it to answer you, and — for candidates — to match you against live demands. Candidate details are shared with an employer only for a specific role, and only once you have agreed to be put forward.",
            ),
            p("We do not sell personal data, and we do not use it for advertising."),
          ),
        },
        {
          title: "How long we keep it",
          body: doc(
            p(
              "Enquiries are kept while they are live and for a reasonable period afterwards. Candidate records are kept so we can match you against future demands; ask us and we will remove yours.",
            ),
          ),
        },
        {
          title: "Cookies and third parties",
          body: doc(
            p(
              "The site itself sets no tracking cookies. Two embedded services may: the Google Map on the contact pages, and YouTube if you press play on a video. Neither loads until the part of the page that uses it does.",
            ),
          ),
        },
        {
          title: "Your rights and who to ask",
          body: doc(
            p(
              "You can ask us what we hold about you, ask for it to be corrected, or ask for it to be deleted. Write to the address on the contact page and the request reaches a named person rather than an inbox.",
            ),
          ),
        },
      ],
    },
  },
];

export const privacyPolicySeo = {
  title: "Privacy policy",
  description:
    "What Mehman Global Services collects when you submit a demand, a CV or a message, what it is used for, and how to have it removed.",
  noIndex: false,
};

export const termsSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "compact",
    theme: "default",
    spacing: "compact",
    data: {
      eyebrow: "Legal",
      title: "Terms and conditions",
      intro: DISCLAIMER,
      ctas: [],
      badges: [],
      showBreadcrumb: true,
    },
  },
  {
    id: "body",
    type: "rich-text",
    variant: "narrow",
    theme: "default",
    spacing: "default",
    data: {
      blocks: [
        {
          title: "Using this site",
          body: doc(
            p(
              "The content here describes services offered by Mehman Global Services, holder of Government of Bangladesh recruiting licence RL-2337. Figures and documents marked as placeholders are exactly that, and are replaced before launch.",
            ),
          ),
        },
        {
          title: "Recruitment terms",
          body: doc(
            p(
              "Any recruitment engagement is governed by the signed demand letter and agreement between the employer and the agency, not by this website.",
            ),
            ul(
              li("Candidates are never charged a fee to register or be submitted"),
              li("Terms of employment are those in the attested contract"),
              li("Replacement terms, where offered, are set out in the agreement"),
            ),
          ),
        },
        {
          title: "Accuracy",
          body: doc(
            p(
              "We keep this site current, but availability, corridors and processing times change. Nothing here is an offer of employment or a guarantee of a timeline.",
            ),
          ),
        },
        {
          title: "Contact",
          body: doc(p("Questions about these terms go to the address on the contact page.")),
        },
      ],
    },
  },
];

export const termsSeo = {
  title: "Terms and conditions",
  description:
    "The terms covering use of this site and the recruitment services offered by Mehman Global Services under licence RL-2337.",
  noIndex: false,
};
