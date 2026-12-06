import type { MetadataRoute } from "next";

import { content, readOptions } from "@/content";
import { env } from "@/env";

/**
 * robots.txt — docs/08 section A5, extended by docs/08 section B6 (Phase
 * 9b-1).
 *
 * Staging disallows everything: the site is not public until Phase 11, and a
 * staging copy indexed alongside the real one is a duplicate-content problem
 * that outlives the mistake. `APP_URL` decides which. The admin's own
 * `crawl.discourageIndexing` switch forces the exact same blanket rule —
 * either one is enough on its own, which is why the two are OR'd rather than
 * one replacing the other.
 *
 * `crawl.robotsExtraRules` is appended after the default rule set, already
 * validated into real directives on the write side
 * (`src/actions/settings-crawl.ts`) — parsed here into the same `rules`
 * shape, never re-validated on the read path.
 */
type Rule = {
  readonly userAgent: string;
  readonly allow?: string[];
  readonly disallow?: string[];
  readonly crawlDelay?: number;
};

function extraRulesOf(text: string): { rules: Rule[]; sitemaps: string[] } {
  const byAgent = new Map<string, { allow: string[]; disallow: string[] }>();
  let agent = "*";
  const sitemaps: string[] = [];
  const crawlDelayByAgent = new Map<string, number>();

  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;

    const [directive, ...rest] = line.split(":");
    const value = rest.join(":").trim();
    switch (directive?.trim().toLowerCase()) {
      case "user-agent":
        agent = value;
        if (!byAgent.has(agent)) byAgent.set(agent, { allow: [], disallow: [] });
        break;
      case "allow":
        byAgent.get(agent)?.allow.push(value);
        if (!byAgent.has(agent)) byAgent.set(agent, { allow: [value], disallow: [] });
        break;
      case "disallow":
        byAgent.get(agent)?.disallow.push(value);
        if (!byAgent.has(agent)) byAgent.set(agent, { allow: [], disallow: [value] });
        break;
      case "sitemap":
        sitemaps.push(value);
        break;
      case "crawl-delay": {
        const seconds = Number(value);
        if (Number.isFinite(seconds)) crawlDelayByAgent.set(agent, seconds);
        break;
      }
      default:
        break;
    }
  }

  const rules = [...byAgent.entries()].map(([userAgent, { allow, disallow }]) => ({
    userAgent,
    ...(allow.length > 0 ? { allow } : {}),
    ...(disallow.length > 0 ? { disallow } : {}),
    ...(crawlDelayByAgent.has(userAgent) ? { crawlDelay: crawlDelayByAgent.get(userAgent)! } : {}),
  }));
  return { rules, sitemaps };
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  const isProduction = env.NODE_ENV === "production" && !env.APP_URL.includes("localhost");

  const opts = await readOptions();
  const settings = await content.getSettings(opts);
  const discourage = settings.crawl.discourageIndexing;

  if (!isProduction || discourage) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  const defaultRules: Rule[] = [
    {
      userAgent: "*",
      allow: ["/"],
      disallow: ["/admin", "/api/", "/_styleguide", "/_404", "/*?preview="],
    },
  ];
  const extra = extraRulesOf(settings.crawl.robotsExtraRules);

  return {
    rules: [...defaultRules, ...extra.rules],
    sitemap: [`${env.APP_URL}/sitemap.xml`, ...extra.sitemaps],
    host: env.APP_URL,
  };
}
