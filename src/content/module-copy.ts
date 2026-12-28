import type { Crumb } from "@/content/contract";

/**
 * The fixed words of the pages the dashboard's listings create (D-168): the two
 * list pages, a category, a solution and a client. What changes from one entry
 * to the next is in the database; what is the same on all of them is here, so
 * no component carries copy of its own.
 */
export const offeringCopy = {
  "job-categories": {
    path: "/job-categories",
    crumb: "Open categories",
    eyebrow: "For job seekers",
    title: "Open categories",
    intro: "Choose the work you do, then send your CV once. There is no fee to register.",
    metaDescription:
      "Overseas job categories open to workers from Bangladesh. Choose your trade and submit your CV. There is no fee to register.",
    empty: "No categories are listed at the moment. Send your CV and we will match it to a demand.",
    cardLabel: "View details",
    othersTitle: "Other categories",
    othersLabel: "View all categories",
    closingTitle: "Ready to apply?",
    closingText: "Send your details once. We call you when there is a test date.",
    action: { label: "Submit your CV", href: "/candidate-cv-form", popup: "cv" },
  },
  "for-employers": {
    path: "/for-employers",
    crumb: "Hiring solutions",
    eyebrow: "For employers, clients and investors",
    title: "Hiring solutions",
    intro: "Crews tested against your own criteria before they travel.",
    metaDescription:
      "Tested crews from Bangladesh for employers abroad. See what we recruit for and submit a job demand.",
    empty:
      "No solutions are listed at the moment. Send your requirement and a coordinator replies.",
    cardLabel: "View details",
    othersTitle: "Other solutions",
    othersLabel: "View all solutions",
    closingTitle: "Have a requirement?",
    closingText: "Send the trades, the headcount and your dates. A coordinator replies.",
    action: { label: "Submit a job demand", href: "/job-order-form", popup: "job-order" },
  },
} as const;

export type OfferingListKey = keyof typeof offeringCopy;

export const clientCopy = {
  crumb: "Trusted by",
  crumbHref: "/#trusted",
  website: "Visit their website",
  /** For a client with no description of its own yet. */
  description: (name: string, agency: string) => `${name}, a client of ${agency}.`,
} as const;

export const countryCopy = {
  viewAll: (count: number) => `View all ${count} countries`,
  moreTitle: "More countries",
  moreText: "Submit your CV and we match it when a demand comes in.",
} as const;

/** Home, the list, and the entry when there is one. The last is never a link. */
export function offeringCrumbs(list: OfferingListKey, title?: string): Crumb[] {
  const { crumb, path } = offeringCopy[list];
  const home = { label: "Home", href: "/" };
  return title ? [home, { label: crumb, href: path }, { label: title }] : [home, { label: crumb }];
}

export function clientCrumbs(name: string): Crumb[] {
  return [
    { label: "Home", href: "/" },
    { label: clientCopy.crumb, href: clientCopy.crumbHref },
    { label: name },
  ];
}

/** Said in place of a form that cannot be shown. */
export const formCopy = {
  noScript: "This form needs JavaScript, which is off in your browser. You can also reach us here:",
  failed: "The form did not load. Try again, or reach us here:",
  reload: "Load the page again",
} as const;
