import { env } from "@/env";

/**
 * True on the real, public site. `robots.txt` and the page metadata both ask
 * here, so they cannot disagree: until D-171 robots.txt invited crawlers in
 * while every page still carried the staging "noindex".
 *
 * The owner's own switch (`crawl.discourageIndexing`) is separate, and either
 * one is enough to keep search engines out.
 */
export const isIndexableSite = env.NODE_ENV === "production" && !env.APP_URL.includes("localhost");
