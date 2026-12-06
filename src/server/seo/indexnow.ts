import "server-only";

import { env } from "@/env";
import { readIntegrationsSettings } from "@/server/settings/integrations";

/**
 * IndexNow — docs/08 section A8, Phase 9b-1.
 *
 * Fire-and-forget, the same shape `proxy.ts` uses for its own
 * database-touching exceptions (`recordRedirectHit`/`recordNotFound`): never
 * awaited by the caller, console-logged on failure only, and a no-op
 * whenever `integrations.indexNowKey` is unconfigured — a publish must never
 * wait on, or fail because of, a ping nobody is listening for yet.
 *
 * The plain GET form (`https://www.indexnow.org/documentation`) rather than
 * the POST+body form: one URL per call is all a page/post publish ever
 * needs, and GET needs no body to construct or content-type to set.
 *
 * `keyLocation` points at `/api/seo/indexnow-key` rather than the
 * protocol's default `/<key>.txt` convention — see that route's own comment
 * for why a root-level file would collide with the catch-all page route.
 */
export function pingIndexNow(path: string): void {
  readIntegrationsSettings()
    .then((settings) => {
      if (!settings.indexNowKey) return undefined;

      const host = new URL(env.APP_URL).host;
      const url = `${env.APP_URL}${path}`;
      const keyLocation = `${env.APP_URL}/api/seo/indexnow-key`;
      const endpoint =
        `https://api.indexnow.org/indexnow?url=${encodeURIComponent(url)}` +
        `&key=${encodeURIComponent(settings.indexNowKey)}&host=${encodeURIComponent(host)}` +
        `&keyLocation=${encodeURIComponent(keyLocation)}`;

      return fetch(endpoint, { method: "GET" });
    })
    .catch((error: unknown) => {
      console.error("[indexnow] ping failed", error);
    });
}
