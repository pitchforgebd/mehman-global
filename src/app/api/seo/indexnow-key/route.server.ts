import { content, readOptions } from "@/content";

/**
 * IndexNow's key-verification file — docs/08 section A8, Phase 9b-1.
 *
 * The protocol lets the key live at any URL, passed as `keyLocation` on the
 * ping itself (`src/server/seo/indexnow.ts`), rather than only the
 * conventional `/<key>.txt` at the site root. A root route would collide
 * with the catch-all page's own `[[...slug]]` dynamic segment (Next.js
 * allows only one dynamic-segment name per directory level), so this lives
 * under `/api/seo/` instead — `/api/` is already outside the catch-all and
 * outside `proxy.ts`'s redirect/404 handling. Reads through `content`, the
 * same public-settings path every other public route uses, so it works
 * under both content sources.
 *
 * Named `route.server.ts` (D-084's own convention, e.g. `/api/health`):
 * unlike `robots.ts`/`sitemap.ts`, this is a plain Route Handler, not a
 * filename Next matches specially, so `pageExtensions` excluding it from
 * the static build works here — `output: "export"` otherwise refuses any
 * dynamic route without `export const dynamic`, which `cacheComponents`
 * forbids everywhere else in this app.
 */
export async function GET(): Promise<Response> {
  const opts = await readOptions();
  const settings = await content.getSettings(opts);
  const key = settings.integrations.indexNowKey;

  if (!key) return new Response("Not found", { status: 404 });

  return new Response(key, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
