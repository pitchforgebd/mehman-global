import { doc, li, p, ul } from "@/content/fixtures/richtext";
import type { SectionInput } from "@/sections/section";

/**
 * Legal Documents — docs/03 section 3.4.
 *
 * The page an employer checks before signing anything. Every scan here is a
 * labelled placeholder: the client supplies the real certificates, and the QA
 * checklist verifies none of these survive to launch.
 */
export const legalDocumentsSections: SectionInput[] = [
  {
    id: "hero",
    type: "page-hero",
    variant: "default",
    theme: "default",
    spacing: "compact",
    data: {
      eyebrow: "Verified operational transparency",
      title: "Licences and registrations",
      intro:
        "The documents that let us recruit, and the bodies we answer to. Ask for any of them in full and we will send the certified copy.",
      badges: [
        { label: "Licence", value: "RL-2337" },
        { label: "Member", value: "BAIRA" },
      ],
      ctas: [],
      showBreadcrumb: true,
    },
  },

  {
    id: "intro",
    type: "rich-split",
    variant: "image-right",
    theme: "default",
    spacing: "default",
    heading: {
      eyebrow: "Official certifications",
      title: "Licensed by the Government of Bangladesh",
      align: "start",
    },
    data: {
      media: {
        brief: "Licence certificate or office signage",
        ratio: "4/3",
        src: "/img/intro-office.jpg",
        alt: "The head office team at work",
      },
      body: [
        "Recruiting licence RL-2337 is issued by the Bureau of Manpower, Employment and Training. It is the document that makes everything else on this site lawful, and its number appears on every demand letter, contract and receipt we issue.",
      ],
      bullets: [
        "Recruiting licence, renewed on schedule",
        "BAIRA member agency",
        "Trade and travel registrations held in the group",
      ],
      badges: [],
    },
  },

  {
    id: "commitment",
    type: "rich-text",
    variant: "narrow",
    theme: "muted",
    spacing: "default",
    heading: {
      eyebrow: "Why we publish them",
      title: "Our commitment to transparency",
      align: "start",
    },
    data: {
      blocks: [
        {
          body: doc(
            p(
              "An employer taking on a recruitment agency is taking on that agency's compliance record. So we publish ours rather than describing it.",
            ),
            ul(
              li("Every certificate here can be verified with its issuing body"),
              li("Reference numbers are printed, not redacted"),
              li("Expired documents are removed, not left to imply currency"),
            ),
            p(
              "If a document you need is not on this page, ask the compliance desk and we will send it.",
            ),
          ),
        },
      ],
    },
  },

  {
    id: "documents",
    type: "document-gallery",
    variant: "grid",
    theme: "default",
    spacing: "default",
    heading: { eyebrow: "The documents", title: "Certificates and registrations", align: "start" },
    data: {
      groups: [
        {
          title: "Company licence registration",
          items: [
            {
              title: "Recruiting licence RL-2337",
              issuer: "Bureau of Manpower, Employment and Training",
              number: "RL-2337",
              pages: [
                { src: "/img/docs/licence.svg", alt: "Placeholder scan of the recruiting licence" },
              ],
              note: "Placeholder scan. The client supplies the certified copy.",
            },
            {
              title: "Trade licence",
              issuer: "Dhaka North City Corporation",
              pages: [
                { src: "/img/docs/registration.svg", alt: "Placeholder scan of the trade licence" },
              ],
              note: "Placeholder scan.",
            },
          ],
        },
        {
          title: "Association membership",
          items: [
            {
              title: "BAIRA membership",
              issuer: "Bangladesh Association of International Recruiting Agencies",
              pages: [
                {
                  src: "/img/docs/association.svg",
                  alt: "Placeholder scan of the BAIRA membership certificate",
                },
              ],
              note: "Placeholder scan.",
            },
            {
              title: "ATAB membership",
              issuer: "Association of Travel Agents of Bangladesh",
              pages: [
                {
                  src: "/img/docs/association.svg",
                  alt: "Placeholder scan of the ATAB membership certificate",
                },
              ],
              note: "Placeholder scan.",
            },
          ],
        },
        {
          title: "Standards",
          items: [
            {
              title: "ISO 9001:2015",
              issuer: "Certification body to be confirmed",
              year: "2026",
              pages: [
                { src: "/img/docs/iso.svg", alt: "Placeholder scan of the ISO 9001 certificate" },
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
    variant: "default",
    theme: "inverse",
    spacing: "default",
    data: {
      title: "Need additional verification?",
      text: "We will send certified copies and put you in touch with the issuing body.",
      ctas: [
        {
          kind: "page",
          pageId: "contact-us",
          label: "Contact the compliance desk",
          style: "primary",
        },
      ],
    },
  },
];

export const legalDocumentsSeo = {
  title: "Legal documents and licences",
  description:
    "Recruiting licence RL-2337, BAIRA membership and the registrations Mehman Global Services holds, published for verification.",
  noIndex: false,
};
