import type { MetadataRoute } from "next";

import { env } from "@/env";

/**
 * robots.txt — docs/08 section A5.
 *
 * Staging disallows everything: the site is not public until Phase 11, and a
 * staging copy indexed alongside the real one is a duplicate-content problem
 * that outlives the mistake. `APP_URL` decides which.
 */
export default function robots(): MetadataRoute.Robots {
  const isProduction = env.NODE_ENV === "production" && !env.APP_URL.includes("localhost");

  if (!isProduction) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api/", "/_styleguide", "/_404", "/*?preview="],
      },
    ],
    sitemap: `${env.APP_URL}/sitemap.xml`,
    host: env.APP_URL,
  };
}
