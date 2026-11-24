import type { ServiceLink } from "@/content/contract";

/**
 * The seven service pages — docs/03 sections 1 and 3.7.
 *
 * One list, read by the header's services panel, the footer, the home page's
 * service cards, the `related-services` section and the sitemap. A service
 * added here appears in all of them; that is the point of it being data.
 *
 * `pageId` is the id of the page record, never its path, so renaming a slug
 * does not touch this file (docs/04 section 3).
 */
export const services: ServiceLink[] = [
  {
    id: "overseas-recruitment",
    pageId: "overseas-recruitment",
    title: "Overseas Recruitment",
    summary: "Sourcing, documentation and mobilisation to employers in the Gulf and Malaysia",
    icon: "deployment",
    image: "/img/card-construction.jpg",
  },
  {
    id: "local-recruitment",
    pageId: "local-recruitment",
    title: "Local Recruitment",
    summary: "Permanent and contract hiring for employers operating inside Bangladesh",
    icon: "recruitment",
    image: "/img/intro-office.jpg",
  },
  {
    id: "construction-manpower-solutions",
    pageId: "construction-manpower-solutions",
    title: "Construction Manpower Solutions",
    summary: "Trade-tested crews for civil, structural and infrastructure projects",
    icon: "construction",
    image: "/img/ind-construction.jpg",
  },
  {
    id: "hospitality-facility-management",
    pageId: "hospitality-facility-management",
    title: "Hospitality & Facility Management",
    summary: "Catering, housekeeping and facility teams for hotels, camps and contracts",
    icon: "hospitality",
    image: "/img/card-hospitality.jpg",
  },
  {
    id: "assessment-and-testing-services",
    pageId: "assessment-and-testing-services",
    title: "Assessment & Testing Services",
    summary: "Trade tests against the employer's own criteria, recorded before travel",
    icon: "assessment",
    image: "/img/card-welding.jpg",
  },
  {
    id: "executive-search",
    pageId: "executive-search",
    title: "Executive Search",
    summary: "Confidential headhunting for supervisory, engineering and leadership roles",
    icon: "corporate",
    image: "/img/card-leadership.jpg",
  },
  {
    id: "bulk-requirement",
    pageId: "bulk-requirement",
    title: "Bulk Requirement",
    summary: "Staged departures against a single demand letter, with batch tracking",
    icon: "logistics",
    image: "/img/card-bulk.jpg",
  },
];

export const serviceById = new Map(services.map((service) => [service.id, service]));
