import type { MetadataRoute } from "next";

import { settings } from "@/content/fixtures/settings";

/**
 * Web app manifest — docs/08 section A5.
 *
 * Not a PWA: no service worker, no install prompt. It exists so a phone that
 * pins the site shows the right name and colours, which is the whole benefit
 * available to a content site.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: settings.legalName,
    short_name: settings.siteName,
    description: settings.seo.defaultDescription,
    start_url: "/",
    display: "browser",
    background_color: "#f8fbf9",
    theme_color: "#07442a",
  };
}
