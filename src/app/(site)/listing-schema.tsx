import { JsonLd } from "@/components/site/JsonLd";
import type { Crumb, PublicSettings } from "@/content/contract";
import { env } from "@/env";
import { breadcrumbSchema, graph, organizationSchema, websiteSchema } from "@/server/seo/schema";

/** Structured data for the listing pages. Here because only routes may read the SEO module. */
export function ListingSchema({ settings, crumbs }: { settings: PublicSettings; crumbs: Crumb[] }) {
  return (
    <JsonLd
      data={graph([
        organizationSchema(settings, env.APP_URL),
        websiteSchema(settings, env.APP_URL),
        breadcrumbSchema(crumbs, env.APP_URL),
      ])}
    />
  );
}
