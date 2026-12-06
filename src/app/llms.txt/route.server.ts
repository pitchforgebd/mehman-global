import { content, readOptions } from "@/content";
import { env } from "@/env";

/**
 * /llms.txt — docs/08 section A8, Phase 9b-1.
 *
 * A plain-text summary for AI crawlers, toggle-gated
 * (`crawl.llmsTxtEnabled`) so it does not appear until someone turns it on.
 * Reads through `content` only, same rule as every other public route
 * (CLAUDE.md non-negotiable 2) — not `src/server/repositories/pages.ts`,
 * which is the admin's draft-aware view and would leak unpublished pages
 * into a file the public can fetch.
 *
 * Named `route.server.ts` (D-084's own convention): excluded from the
 * static/preview build entirely, same as `/api/health` and
 * `/api/seo/indexnow-key` — `output: "export"` refuses a dynamic Route
 * Handler outright, and a toggle-gated admin feature with no database
 * behind it has nothing to serve there anyway.
 */
export async function GET(): Promise<Response> {
  const opts = await readOptions();
  const settings = await content.getSettings(opts);

  if (!settings.crawl.llmsTxtEnabled) {
    return new Response("Not found", { status: 404 });
  }

  const [services, linkIndex] = await Promise.all([
    content.listServices(opts),
    content.getLinkIndex(opts),
  ]);

  const lines = [
    `# ${settings.siteName}`,
    "",
    settings.crawl.llmsTxtIntro || settings.tagline,
    "",
    "## Services",
    ...services
      .map((service) => {
        const path = linkIndex.pages[service.pageId];
        return path ? `- [${service.title}](${env.APP_URL}${path}): ${service.summary}` : null;
      })
      .filter((line): line is string => line !== null),
  ];

  return new Response(lines.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
