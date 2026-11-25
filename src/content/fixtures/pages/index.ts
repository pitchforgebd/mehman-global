import { aboutUsSections, aboutUsSeo } from "@/content/fixtures/pages/about-us";
import {
  assessmentTestingSections,
  assessmentTestingSeo,
} from "@/content/fixtures/pages/assessment-and-testing-services";
import {
  bulkRequirementSections,
  bulkRequirementSeo,
} from "@/content/fixtures/pages/bulk-requirement";
import {
  candidateCvFormSections,
  candidateCvFormSeo,
  jobOrderFormSections,
  jobOrderFormSeo,
} from "@/content/fixtures/pages/forms";
import {
  constructionManpowerSections,
  constructionManpowerSeo,
} from "@/content/fixtures/pages/construction-manpower-solutions";
import { contactUsSections, contactUsSeo } from "@/content/fixtures/pages/contact-us";
import {
  executiveSearchSections,
  executiveSearchSeo,
} from "@/content/fixtures/pages/executive-search";
import { gallerySections, gallerySeo } from "@/content/fixtures/pages/gallery";
import { homeSections } from "@/content/fixtures/home";
import {
  hospitalityFacilitySections,
  hospitalityFacilitySeo,
} from "@/content/fixtures/pages/hospitality-facility-management";
import {
  legalDocumentsSections,
  legalDocumentsSeo,
} from "@/content/fixtures/pages/legal-documents";
import {
  letterOfAppreciationSections,
  letterOfAppreciationSeo,
} from "@/content/fixtures/pages/letter-of-appreciation";
import {
  localRecruitmentSections,
  localRecruitmentSeo,
} from "@/content/fixtures/pages/local-recruitment";
import {
  overseasRecruitmentSections,
  overseasRecruitmentSeo,
} from "@/content/fixtures/pages/overseas-recruitment";
import {
  privacyPolicySections,
  privacyPolicySeo,
  termsSections,
  termsSeo,
} from "@/content/fixtures/pages/policies";
import { routes } from "@/content/fixtures/routes";
import {
  successRecordsSections,
  successRecordsSeo,
} from "@/content/fixtures/pages/success-records";
import { parseSections, type Section, type SectionInput } from "@/sections/section";
import type { PublicPage, Seo } from "@/content/contract";

/**
 * The page records — docs/03 section 3.
 *
 * A page is its route entry plus an ordered list of sections and its SEO.
 * Nothing else: the template only decides chrome, the body is always sections,
 * which is what makes every page editable in Phase 7 without a bespoke screen.
 *
 * Sections are parsed here rather than in each page file, so one malformed
 * fixture names itself and fails the build instead of rendering a blank band.
 */
type PageContent = {
  sections: SectionInput[];
  seo: Seo;
  updatedAt: string;
};

const UPDATED = "2026-11-25";

const content: Record<string, PageContent> = {
  "about-us": { sections: aboutUsSections, seo: aboutUsSeo, updatedAt: UPDATED },
  "assessment-and-testing-services": {
    sections: assessmentTestingSections,
    seo: assessmentTestingSeo,
    updatedAt: UPDATED,
  },
  "bulk-requirement": {
    sections: bulkRequirementSections,
    seo: bulkRequirementSeo,
    updatedAt: UPDATED,
  },
  "candidate-cv-form": {
    sections: candidateCvFormSections,
    seo: candidateCvFormSeo,
    updatedAt: UPDATED,
  },
  "construction-manpower-solutions": {
    sections: constructionManpowerSections,
    seo: constructionManpowerSeo,
    updatedAt: UPDATED,
  },
  "contact-us": { sections: contactUsSections, seo: contactUsSeo, updatedAt: UPDATED },
  "executive-search": {
    sections: executiveSearchSections,
    seo: executiveSearchSeo,
    updatedAt: UPDATED,
  },
  gallery: { sections: gallerySections, seo: gallerySeo, updatedAt: UPDATED },
  "hospitality-facility-management": {
    sections: hospitalityFacilitySections,
    seo: hospitalityFacilitySeo,
    updatedAt: UPDATED,
  },
  "job-order-form": { sections: jobOrderFormSections, seo: jobOrderFormSeo, updatedAt: UPDATED },
  "legal-documents": {
    sections: legalDocumentsSections,
    seo: legalDocumentsSeo,
    updatedAt: UPDATED,
  },
  "letter-of-appreciation": {
    sections: letterOfAppreciationSections,
    seo: letterOfAppreciationSeo,
    updatedAt: UPDATED,
  },
  "local-recruitment": {
    sections: localRecruitmentSections,
    seo: localRecruitmentSeo,
    updatedAt: UPDATED,
  },
  "overseas-recruitment": {
    sections: overseasRecruitmentSections,
    seo: overseasRecruitmentSeo,
    updatedAt: UPDATED,
  },
  "privacy-policy": { sections: privacyPolicySections, seo: privacyPolicySeo, updatedAt: UPDATED },
  "success-records": {
    sections: successRecordsSections,
    seo: successRecordsSeo,
    updatedAt: UPDATED,
  },
  "terms-and-conditions": { sections: termsSections, seo: termsSeo, updatedAt: UPDATED },
};

/** Home is already parsed, because the home route imports it directly. */
const parsed: Record<string, Section[]> = Object.fromEntries(
  Object.entries(content).map(([id, page]) => [id, parseSections(page.sections)]),
);

export const pages: PublicPage[] = routes
  .filter((route) => route.isPage)
  .flatMap((route) => {
    const sections = route.id === "home" ? homeSections : parsed[route.id];
    const page = content[route.id];
    if (!sections || (route.id !== "home" && !page)) return [];

    return [
      {
        id: route.id,
        path: route.path,
        title: route.title,
        template: route.template,
        ...(route.parentId ? { parentId: route.parentId } : {}),
        sections,
        seo: page?.seo ?? {
          title: "Overseas and local recruitment from Bangladesh",
          description:
            "Mehman Global Services recruits, trade-tests and documents workers in Dhaka and mobilises them to employers across the Gulf and Malaysia. Government licence RL-2337.",
          noIndex: false,
        },
        updatedAt: page?.updatedAt ?? UPDATED,
        showInSitemap: route.showInSitemap,
      },
    ];
  });

export const pageByPath = new Map(pages.map((page) => [page.path, page]));
export const pageById = new Map(pages.map((page) => [page.id, page]));
