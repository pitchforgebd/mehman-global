import { describe, expect, it } from "vitest";

import { pages } from "@/content/fixtures/pages";
import { posts } from "@/content/fixtures/posts";
import { settings } from "@/content/fixtures/settings";
import {
  blogPostingSchema,
  breadcrumbSchema,
  faqSchema,
  officeSchemas,
  organizationSchema,
  pageGraph,
  serviceSchema,
  videoSchemas,
  websiteSchema,
  type JsonLd,
} from "@/server/seo/schema";

/**
 * Structured data — docs/08 section A4.
 *
 * Tested rather than eyeballed because wrong structured data is worse than
 * none: it is a claim made to a search engine in a format no reviewer reads,
 * and the penalties land on the whole site.
 */
const BASE = "https://example.com";

function typesIn(graph: JsonLd): string[] {
  const entries = graph["@graph"] as JsonLd[];
  return entries.map((entry) => String(entry["@type"]));
}

const pageById = (id: string) => {
  const page = pages.find((p) => p.id === id);
  if (!page) throw new Error(`fixture page "${id}" is missing`);
  return page;
};

describe("organization", () => {
  const org = organizationSchema(settings, BASE);

  it("is an EmploymentAgency, the specific type for this business", () => {
    expect(org["@type"]).toBe("EmploymentAgency");
  });

  it("carries the recruiting licence as an identifier", () => {
    const identifier = org["identifier"] as JsonLd;
    expect(identifier["value"]).toBe(settings.licenceNumber);
    expect(String(identifier["name"])).toMatch(/licence/i);
  });

  it("has a contact point and the head office address", () => {
    expect((org["contactPoint"] as unknown[]).length).toBeGreaterThan(0);
    const address = org["address"] as JsonLd;
    expect(address["addressCountry"]).toBe("BD");
  });
});

describe("website", () => {
  it("points its publisher at the organization node", () => {
    const site = websiteSchema(settings, BASE);
    expect(site["publisher"]).toEqual({ "@id": `${BASE}#organization` });
  });
});

describe("breadcrumbs", () => {
  it("is omitted for a trail of fewer than two steps", () => {
    expect(breadcrumbSchema([], BASE)).toBeNull();
    expect(breadcrumbSchema([{ label: "Home" }], BASE)).toBeNull();
  });

  it("numbers positions from one and leaves the current page without a url", () => {
    const crumbs = breadcrumbSchema(
      [
        { label: "Home", href: "/" },
        { label: "About Us", href: "/about-us" },
        { label: "Gallery" },
      ],
      BASE,
    );
    const items = crumbs?.["itemListElement"] as JsonLd[];
    expect(items.map((item) => item["position"])).toEqual([1, 2, 3]);
    expect(items[0]?.["item"]).toBe(`${BASE}/`);
    expect(items[2]?.["item"]).toBeUndefined();
  });
});

describe("faq", () => {
  it("is built only from the questions on the page", () => {
    const page = pageById("overseas-recruitment");
    const faq = faqSchema(page.sections);
    const questions = (faq?.["mainEntity"] as JsonLd[]).map((entry) => entry["name"]);

    const onThePage = page.sections
      .filter((section) => section.type === "faq")
      .flatMap((section) =>
        section.type === "faq" ? section.data.items.map((i) => i.question) : [],
      );

    expect(questions).toEqual(onThePage);
  });

  it("is omitted on a page with no FAQ section", () => {
    expect(faqSchema(pageById("privacy-policy").sections)).toBeNull();
  });
});

describe("video", () => {
  it("claims no video that has no footage behind it", () => {
    // Every fixture video is a placeholder with `available: false`, so nothing
    // should be marked up: a VideoObject for a card that cannot play is a lie
    // told to a search engine.
    const home = pageById("home");
    expect(videoSchemas(home.sections, BASE)).toEqual([]);
  });
});

describe("service pages", () => {
  it("describe themselves as a Service provided by the organization", () => {
    const page = pageById("overseas-recruitment");
    const service = serviceSchema(page, settings, BASE);
    expect(service["@type"]).toBe("Service");
    expect(service["provider"]).toEqual({ "@id": `${BASE}#organization` });
    expect(service["url"]).toBe(`${BASE}/overseas-recruitment`);
  });
});

describe("offices", () => {
  it("emits one per office, each linked to the parent organization", () => {
    const offices = officeSchemas(settings, BASE);
    expect(offices).toHaveLength(settings.offices.length);
    expect(offices[0]?.["parentOrganization"]).toEqual({ "@id": `${BASE}#organization` });
  });
});

describe("blog posting", () => {
  it("carries the fields Google requires", () => {
    const post = posts[0]!;
    const schema = blogPostingSchema(post, settings, BASE);
    expect(schema["@type"]).toBe("BlogPosting");
    expect(schema["headline"]).toBe(post.title);
    expect(schema["datePublished"]).toBe(post.publishedAt);
    expect(schema["publisher"]).toEqual({ "@id": `${BASE}#organization` });
  });
});

describe("the page graph", () => {
  it("puts the organization and website on every page", () => {
    for (const page of pages) {
      const types = typesIn(pageGraph({ page, settings, crumbs: [], base: BASE }));
      expect(types, page.path).toContain("EmploymentAgency");
      expect(types, page.path).toContain("WebSite");
    }
  });

  it("adds Service only on service pages", () => {
    const service = typesIn(
      pageGraph({ page: pageById("executive-search"), settings, crumbs: [], base: BASE }),
    );
    const standard = typesIn(
      pageGraph({ page: pageById("gallery"), settings, crumbs: [], base: BASE }),
    );
    expect(service).toContain("Service");
    expect(standard).not.toContain("Service");
  });

  it("adds ContactPage and the offices on the contact page only", () => {
    const contact = typesIn(
      pageGraph({ page: pageById("contact-us"), settings, crumbs: [], base: BASE }),
    );
    expect(contact).toContain("ContactPage");
    expect(contact.filter((type) => type === "EmploymentAgency").length).toBe(
      settings.offices.length + 1,
    );
  });

  it("never emits Review markup for self-hosted testimonials", () => {
    // docs/08 section A4: marking up your own praise breaks Google's
    // guidelines, and the home page is full of placeholder testimonials.
    for (const page of pages) {
      const json = JSON.stringify(pageGraph({ page, settings, crumbs: [], base: BASE }));
      expect(json, page.path).not.toContain('"Review"');
      expect(json, page.path).not.toContain('"AggregateRating"');
    }
  });

  it("serialises without an unescaped script-closing sequence", () => {
    const json = JSON.stringify(
      pageGraph({ page: pageById("home"), settings, crumbs: [], base: BASE }),
    ).replace(/</g, "\\u003c");
    expect(json).not.toContain("</");
  });
});
