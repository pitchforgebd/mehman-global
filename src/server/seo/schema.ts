import type { Crumb, Office, PublicPage, PublicPost, PublicSettings } from "@/content/contract";
import type { Section } from "@/sections/section";
import { youtubeEmbedUrl, youtubeThumbnail } from "@/lib/youtube";

/**
 * JSON-LD builders — docs/08 section A4.
 *
 * Typed and built here rather than written inline per page, for two reasons:
 * structured data that disagrees with the page is worse than none, and the
 * only way to keep them in step is to derive one from the other. Every builder
 * below takes the same data the page renders.
 *
 * Two rules worth stating because they are easy to get wrong:
 *
 *  - `FAQPage` carries **only the questions visible on the page**, which is
 *    why it is built from the page's own FAQ sections rather than from a list
 *    someone maintains separately.
 *  - **No `Review` markup** for self-hosted testimonials. Google's guidelines
 *    forbid marking up your own praise, and the penalty lands on the whole
 *    site, not just the snippet.
 */
export type JsonLd = Record<string, unknown>;

function absolute(base: string, path: string): string {
  return path.startsWith("http") ? path : `${base.replace(/\/$/, "")}${path}`;
}

/** The company. `EmploymentAgency` is the specific type; licence goes in `identifier`. */
export function organizationSchema(settings: PublicSettings, base: string): JsonLd {
  const head = settings.offices.find((office) => office.isHeadOffice) ?? settings.offices[0];

  return {
    "@type": "EmploymentAgency",
    "@id": `${base}#organization`,
    name: settings.legalName,
    alternateName: settings.siteName,
    url: base,
    ...(settings.seo.ogImage ? { logo: absolute(base, settings.seo.ogImage) } : {}),
    description: settings.seo.defaultDescription,
    identifier: {
      "@type": "PropertyValue",
      name: "Government of Bangladesh recruiting licence",
      value: settings.licenceNumber,
    },
    ...(settings.associations.length ? { memberOf: settings.associations } : {}),
    ...(sameAsOf(settings).length ? { sameAs: sameAsOf(settings) } : {}),
    ...(settings.seo.foundingDate ? { foundingDate: settings.seo.foundingDate } : {}),
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer service",
        telephone: settings.contact.phone,
        email: settings.contact.email,
        availableLanguage: ["en", "bn"],
      },
    ],
    ...(head ? { address: postalAddress(head) } : {}),
  };
}

/** `settings.social`'s profile icons plus the Defaults screen's own
    `seo.sameAs` list (Phase 9b-2, docs/08 B3) — two different admin screens
    feeding the one JSON-LD property schema.org defines, deduplicated so a
    URL entered in both places doesn't repeat. */
function sameAsOf(settings: PublicSettings): string[] {
  return [...new Set([...settings.social.map((link) => link.url), ...settings.seo.sameAs])];
}

function postalAddress(office: Office): JsonLd {
  return {
    "@type": "PostalAddress",
    streetAddress: office.address,
    addressLocality: office.city,
    addressCountry: office.countryCode,
  };
}

export function websiteSchema(settings: PublicSettings, base: string): JsonLd {
  return {
    "@type": "WebSite",
    "@id": `${base}#website`,
    url: base,
    name: settings.siteName,
    publisher: { "@id": `${base}#organization` },
    inLanguage: "en",
  };
}

export function breadcrumbSchema(crumbs: Crumb[], base: string): JsonLd | null {
  if (crumbs.length < 2) return null;

  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.label,
      ...(crumb.href ? { item: absolute(base, crumb.href) } : {}),
    })),
  };
}

export function serviceSchema(page: PublicPage, settings: PublicSettings, base: string): JsonLd {
  return {
    "@type": "Service",
    name: page.title,
    serviceType: page.title,
    description: page.seo.description,
    url: absolute(base, page.path),
    provider: { "@id": `${base}#organization` },
    areaServed: settings.offices.map((office) => ({
      "@type": "Country",
      name: office.country,
    })),
  };
}

/** Built from the FAQ sections actually on the page — docs/08 section A4. */
export function faqSchema(sections: Section[]): JsonLd | null {
  const items = sections
    .filter((section) => section.type === "faq" && section.isVisible)
    .flatMap((section) => (section.type === "faq" ? section.data.items : []));

  if (items.length === 0) return null;

  return {
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

/** One LocalBusiness per office, for the contact page. */
export function officeSchemas(settings: PublicSettings, base: string): JsonLd[] {
  return settings.offices.map((office) => ({
    "@type": "EmploymentAgency",
    "@id": `${base}#office-${office.id}`,
    name: `${settings.siteName} — ${office.city}`,
    parentOrganization: { "@id": `${base}#organization` },
    address: postalAddress(office),
    telephone: office.phones[0],
    ...(office.email ? { email: office.email } : {}),
  }));
}

/** VideoObject per video that has real data — docs/08 section A4. */
export function videoSchemas(sections: Section[], base: string): JsonLd[] {
  return (
    sections
      .filter((section) => section.type === "video-gallery" && section.isVisible)
      .flatMap((section) => (section.type === "video-gallery" ? section.data.videos : []))
      // A placeholder card has no footage behind it, so marking it up would
      // claim a video that does not exist.
      .filter((video) => video.available)
      .map((video) => ({
        "@type": "VideoObject",
        name: video.title,
        thumbnailUrl: video.poster
          ? absolute(base, video.poster)
          : youtubeThumbnail(video.youtubeId),
        embedUrl: youtubeEmbedUrl(video.youtubeId),
      }))
  );
}

export function blogPostingSchema(
  post: PublicPost,
  settings: PublicSettings,
  base: string,
): JsonLd {
  return {
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    url: absolute(base, `/blog/${post.slug}`),
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    ...(post.cover ? { image: absolute(base, post.cover) } : {}),
    author: { "@type": "Organization", name: post.author?.name ?? settings.legalName },
    publisher: { "@id": `${base}#organization` },
    mainEntityOfPage: absolute(base, `/blog/${post.slug}`),
  };
}

/**
 * Everything a page publishes, as one `@graph`.
 *
 * One block per page rather than several script tags: a graph lets the entries
 * reference each other by `@id`, so the organisation is described once and
 * pointed at from the rest.
 */
export function pageGraph({
  page,
  settings,
  crumbs,
  base,
}: {
  page: PublicPage;
  settings: PublicSettings;
  crumbs: Crumb[];
  base: string;
}): JsonLd {
  const entries: (JsonLd | null)[] = [
    organizationSchema(settings, base),
    websiteSchema(settings, base),
    breadcrumbSchema(crumbs, base),
    faqSchema(page.sections),
    ...videoSchemas(page.sections, base),
  ];

  if (page.template === "service") entries.push(serviceSchema(page, settings, base));
  if (page.id === "about-us") entries.push({ "@type": "AboutPage", name: page.title });
  if (page.id === "contact-us") {
    entries.push({ "@type": "ContactPage", name: page.title });
    entries.push(...officeSchemas(settings, base));
  }

  return graph(entries);
}

export function graph(entries: (JsonLd | null)[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@graph": entries.filter((entry): entry is JsonLd => entry !== null),
  };
}
